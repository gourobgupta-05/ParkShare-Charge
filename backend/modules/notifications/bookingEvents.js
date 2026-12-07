/**
 * BOOKING STATUS EVENTS
 *
 * Called by the Booking model's post-save hook whenever booking.status moved.
 * Two jobs:
 *   1. booking:status_changed to the driver's and host's user rooms, so open
 *      booking pages refresh without a reload.
 *   2. In-app notifications for transitions no other module already announces.
 *      ACTIVE (geofence check-in), OVERSTAY (penalty worker) and COMPLETED
 *      (checkout) already notify from their own services, so they are skipped
 *      here to avoid duplicates.
 *
 * Never throws: a notification problem must not fail a booking write.
 */
const logger = require('../../utils/logger');
const { BOOKING_STATUS, NOTIFICATION_TYPE, SOCKET_EVENTS } = require('../../shared/constants');
const { emitToUser } = require('./userChannel');

const S = BOOKING_STATUS;

/** to-status -> [{ who: 'driver'|'host', type, title, body }] */
const MESSAGES = {
  [S.CONFIRMED]: [
    { who: 'driver', type: NOTIFICATION_TYPE.PAYMENT, title: 'Booking confirmed', body: 'Your payment is held safely in escrow until the session ends.' },
    { who: 'host', type: NOTIFICATION_TYPE.BOOKING, title: 'New booking', body: 'A driver booked your space. The payment is held in escrow.' },
  ],
  [S.EN_ROUTE]: [
    { who: 'host', type: NOTIFICATION_TYPE.BOOKING, title: 'Driver is on the way', body: 'The driver started navigation to your space.' },
  ],
  [S.CANCELLED]: [
    { who: 'driver', type: NOTIFICATION_TYPE.BOOKING, title: 'Booking cancelled', body: 'This booking was cancelled. Any refund goes back to your wallet.' },
    { who: 'host', type: NOTIFICATION_TYPE.BOOKING, title: 'Booking cancelled', body: 'A booking for your space was cancelled. The slot is free again.' },
  ],
  [S.EXPIRED]: [
    { who: 'driver', type: NOTIFICATION_TYPE.BOOKING, title: 'Booking expired', body: 'The slot was released because payment was not completed in time.' },
  ],
  [S.DISPUTED]: [
    { who: 'driver', type: NOTIFICATION_TYPE.PAYMENT, title: 'Dispute opened', body: 'The payment stays in escrow while an admin reviews this booking.' },
    { who: 'host', type: NOTIFICATION_TYPE.PAYMENT, title: 'Dispute opened', body: 'The payment stays in escrow while an admin reviews this booking.' },
  ],
};

function onBookingStatusChanged(booking, from, to) {
  try {
    const bookingId = String(booking._id);
    const parties = { driver: booking.driverId && String(booking.driverId), host: booking.hostId && String(booking.hostId) };
    const payload = { bookingId, from: from || null, to, at: new Date().toISOString() };

    for (const userId of new Set(Object.values(parties).filter(Boolean))) {
      emitToUser(userId, SOCKET_EVENTS.BOOKING_STATUS_CHANGED, payload);
    }

    const messages = MESSAGES[to];
    if (!messages) return;
    // Lazy: notify.service pulls in the models index, which requires this model.
    const { notify } = require('../penalty/notify.service');
    for (const m of messages) {
      const userId = parties[m.who];
      if (!userId) continue;
      notify({
        userId,
        type: m.type,
        title: m.title,
        body: m.body,
        deepLink: `/bookings/${bookingId}`,
        meta: { bookingId, from: from || null, to, i18n: { key: `booking.${to}.${m.who}` } },
      }).catch((err) => logger.warn(`[booking-events] notify failed: ${err.message}`));
    }
  } catch (err) {
    logger.warn(`[booking-events] ${err.message}`);
  }
}

module.exports = { onBookingStatusChanged, MESSAGES };
