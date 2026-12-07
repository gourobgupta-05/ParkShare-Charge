/**
 * ============================================================================
 * GRID OUTAGE (LOAD-SHEDDING) SIMULATION
 * ============================================================================
 * Dhaka feeders are switched off on a rota during shortages. This models it:
 *
 *   triggerOutage  → no backup:   meter stops, session PAUSED (GRID_OUTAGE),
 *                                 charging cannot be resumed by hand.
 *                  → IPS/generator: charging continues on backup power and
 *                                 readings are tagged powerSource: BACKUP.
 *   restorePower   → the ticker restarts at tick 0, so power ramps up again
 *                    from the kWh already delivered (nothing is billed for
 *                    the outage: metered billing only sees delivered kWh).
 *
 * Driver, host or admin can trigger either from the live charging panel;
 * IOT_OUTAGE_PROBABILITY can also inject random outages (off by default).
 * ============================================================================
 */
const mongoose = require('mongoose');
const { Session, Booking, Property, User } = require('../../models');
const ApiError = require('../../utils/ApiError');
const logger = require('../../utils/logger');
const { SESSION_STATUS, SOCKET_EVENTS, ROLES, NOTIFICATION_TYPE } = require('../../shared/constants');
const simulator = require('./powerSimulator.worker');
const { notify } = require('../penalty/notify.service');

const MAX_OUTAGE_HISTORY = 50;

async function loadContext({ sessionId, userId, role }) {
  if (!mongoose.isValidObjectId(sessionId)) throw ApiError.badRequest('That is not a valid session id');
  const session = await Session.findById(sessionId);
  if (!session) throw ApiError.notFound('That charging session no longer exists');
  const booking = await Booking.findById(session.bookingId).select('driverId hostId propertyId').lean();
  if (!booking) throw ApiError.notFound('The booking for this session no longer exists');
  if (userId) {
    const isParty = String(booking.driverId) === String(userId) || String(booking.hostId) === String(userId);
    if (!isParty && role !== ROLES.ADMIN) throw ApiError.forbidden('You are not a party to this charging session');
  }
  const property = await Property.findById(booking.propertyId)
    .select('title backupPower backupType chargerSpec')
    .lean();
  return { session, booking, property };
}

function sourceOf(userId, role, booking) {
  if (!userId) return 'RANDOM';
  if (role === ROLES.ADMIN) return 'ADMIN';
  return String(booking.hostId) === String(userId) ? 'HOST' : 'DRIVER';
}

function tell(booking, title, body, i18n = null) {
  for (const userId of [booking.driverId, booking.hostId]) {
    notify({
      userId,
      type: NOTIFICATION_TYPE.SYSTEM,
      title,
      body,
      deepLink: `/bookings/${booking._id}`,
      meta: { bookingId: String(booking._id), kind: 'GRID', i18n },
    }).catch(() => {});
  }
}

/** Load-shedding starts on this session's feeder. */
async function triggerOutage({ sessionId, userId = null, role = null, source }) {
  const { session, booking, property } = await loadContext({ sessionId, userId, role });

  if (session.outage?.active) {
    return { sessionId: session._id, alreadyOut: true, outage: session.outage, status: session.status };
  }
  if (![SESSION_STATUS.CHARGING, SESSION_STATUS.PAUSED].includes(session.status)) {
    throw ApiError.conflict('There is no live charging session to cut power to');
  }

  const onBackup = Boolean(property?.backupPower);
  const startedAt = new Date();
  const who = source || sourceOf(userId, role, booking);
  const wasCharging = session.status === SESSION_STATUS.CHARGING;

  if (!onBackup && wasCharging) {
    // Stops the ticker and flushes delivered kWh. PAUSED never bills.
    await simulator.stop(session._id, { reason: 'GRID_OUTAGE', status: SESSION_STATUS.PAUSED });
  } else if (onBackup) {
    simulator.setBackup(session._id, true);
  }

  await Session.updateOne(
    { _id: session._id },
    {
      $set: {
        outage: { active: true, onBackup, startedAt, source: who },
        ...(!onBackup && wasCharging ? { pauseReason: 'GRID_OUTAGE' } : {}),
      },
      $push: { outages: { $each: [{ startedAt, onBackup, source: who }], $slice: -MAX_OUTAGE_HISTORY } },
    }
  );

  const payload = {
    sessionId: String(session._id),
    state: 'OUTAGE',
    onBackup,
    backupType: property?.backupType || null,
    charging: onBackup ? wasCharging : false,
    source: who,
    at: startedAt,
  };
  simulator.emit(SOCKET_EVENTS.IOT_GRID, session._id, payload);

  logger.warn(`[iot] grid outage on session ${session._id} (${who}) — ${onBackup ? 'on backup power' : 'charging paused'}`);
  tell(
    booking,
    onBackup ? 'Load-shedding: running on backup power' : 'Load-shedding: charging paused',
    onBackup
      ? `The grid is down at ${property?.title || 'the space'}, but its ${property?.backupType === 'GENERATOR' ? 'generator' : 'IPS'} keeps the charger running.`
      : `The grid is down at ${property?.title || 'the space'}. Charging resumes automatically when power returns; you are only billed for energy delivered.`,
    {
      key: onBackup ? (property?.backupType === 'GENERATOR' ? 'grid.backupGenerator' : 'grid.backupIps') : 'grid.outage',
      vars: { space: property?.title || '' },
    }
  );

  return { sessionId: session._id, ...payload };
}

/** Power is back on the feeder. */
async function restorePower({ sessionId, userId = null, role = null }) {
  const { session, booking, property } = await loadContext({ sessionId, userId, role });
  if (!session.outage?.active) {
    return { sessionId: session._id, alreadyOn: true, status: session.status };
  }

  const onBackup = Boolean(session.outage.onBackup);
  const resume = !onBackup && session.status === SESSION_STATUS.PAUSED && session.pauseReason === 'GRID_OUTAGE';
  const endedAt = new Date();

  // Close the open history entry (the last one).
  const outages = (session.outages || []).map((o) => (o.toObject ? o.toObject() : o));
  if (outages.length && !outages[outages.length - 1].endedAt) outages[outages.length - 1].endedAt = endedAt;

  await Session.updateOne(
    { _id: session._id },
    {
      $set: {
        outage: { active: false, onBackup: false, startedAt: null, source: null },
        outages,
        ...(resume ? { status: SESSION_STATUS.CHARGING, pauseReason: null } : {}),
      },
    }
  );

  if (onBackup) {
    simulator.setBackup(session._id, false);
  } else if (resume) {
    const driver = await User.findById(booking.driverId).select('ev').lean();
    // A fresh ticker starts at tick 0 → the 30 s ramp-up repeats, from the
    // kWh already delivered (start() reads totalKwh back from the session).
    await simulator.start({
      sessionId: session._id,
      bookingId: booking._id,
      maxKw: property?.chargerSpec?.kw,
      batteryKwh: driver?.ev?.batteryKwh,
    });
  }

  const payload = {
    sessionId: String(session._id),
    state: 'RESTORED',
    onBackup: false,
    charging: resume || (onBackup && simulator.isRunning(session._id)),
    at: endedAt,
  };
  simulator.emit(SOCKET_EVENTS.IOT_GRID, session._id, payload);

  logger.info(`[iot] grid restored on session ${session._id}${resume ? ' — charging resumed' : ''}`);
  tell(
    booking,
    'Power restored',
    resume
      ? `Grid power is back at ${property?.title || 'the space'}. Charging has resumed.`
      : `Grid power is back at ${property?.title || 'the space'}.`,
    { key: resume ? 'grid.restoredResumed' : 'grid.restored', vars: { space: property?.title || '' } }
  );

  return { sessionId: session._id, ...payload };
}

module.exports = { triggerOutage, restorePower };
