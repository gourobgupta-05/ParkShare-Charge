/**
 * ============================================================================
 * METERED ENERGY BILLING — MongoDB ACID TRANSACTION
 * ============================================================================
 * Escrow holds an ESTIMATE at payment time (charger kW × booked hours, priced
 * on the BERC slabs). When the charging session ends this service bills the
 * kWh the charger ACTUALLY delivered and reconciles the difference:
 *
 *   final < held  →  refund the difference: escrow → driver wallet
 *   final > held  →  charge the extra:      driver wallet → escrow
 *                    (whatever the wallet cannot cover is recorded as
 *                     outstanding and blocks new bookings until paid)
 *
 * In one transaction: escrow_holds, wallets, payments, bookings, sessions,
 * ledger_entries (one immutable line per movement), users (outstanding), and
 * the energy_adjustments record whose unique bookingId makes the whole
 * operation idempotent.
 *
 * Settlement runs AFTER this, so the 12% split is taken from the final amount.
 * The parking fee is frozen at what was agreed; only energy (and the VAT/fee
 * on it) moves.
 * ============================================================================
 */
const mongoose = require('mongoose');
const {
  Booking, Property, Session, Wallet, LedgerEntry, Payment, PlatformConfig, User, Driver,
} = require('../../models');
const EscrowHold = require('../escrow/escrowHold.model');
const PowerReading = require('../iot-grid/powerReading.model');
const PayoutBatch = require('../payout/payoutBatch.model');
const EnergyAdjustment = require('./energyAdjustment.model');
const { getActiveRates, calculate, meterKwhBySlab } = require('./tariff.service');
const ApiError = require('../../utils/ApiError');
const logger = require('../../utils/logger');
const { splitCommission, formatPoisha } = require('../../utils/money');
const {
  ESCROW_STATUS, LEDGER_TYPE, SESSION_STATUS, TARIFF_PERIOD, NOTIFICATION_TYPE,
  ERROR_CODES, PLATFORM, ROLES,
} = require('../../shared/constants');
const { notify } = require('../penalty/notify.service');

const PLATFORM_ESCROW_ACCOUNT = 'escrow:platform';
const PLATFORM_REVENUE_ACCOUNT = 'revenue:platform';
const walletAccount = (userId) => `wallet:${userId}`;
const TXN_OPTIONS = { readConcern: { level: 'snapshot' }, writeConcern: { w: 'majority' }, maxCommitTimeMS: 10000 };

const LIVE_SESSION = [SESSION_STATUS.CHARGING, SESSION_STATUS.PAUSED];

function pick(b = {}) {
  return {
    basePoisha: b.basePoisha || 0,
    energyPoisha: b.energyPoisha || 0,
    discountPoisha: b.discountPoisha || 0,
    vatPoisha: b.vatPoisha || 0,
    processingFeePoisha: b.processingFeePoisha || 0,
    totalPoisha: b.totalPoisha || 0,
  };
}

function assertParty(booking, userId, role) {
  if (!userId) return; // internal callers (simulator, settlement)
  const isParty =
    String(booking.driverId) === String(userId) || String(booking.hostId) === String(userId);
  if (!isParty && role !== ROLES.ADMIN) throw ApiError.forbidden('You are not a party to this booking');
}

/* ------------------------------------------------------------------------ */
/* Finalize                                                                 */
/* ------------------------------------------------------------------------ */

/**
 * Bills the session on metered kWh. Safe to call any number of times.
 *
 * @param {object} p
 * @param {string} p.bookingId
 * @param {string} [p.trigger]  - STOP | CHECKOUT | SETTLEMENT | MANUAL
 * @param {string} [p.userId]   - when called from an HTTP route
 * @param {string} [p.role]
 */
async function finalizeMeteredBilling({ bookingId, trigger = 'MANUAL', userId = null, role = null }) {
  if (!mongoose.isValidObjectId(bookingId)) throw ApiError.badRequest('That is not a valid booking id');

  const booking = await Booking.findById(bookingId).lean();
  if (!booking) throw ApiError.notFound('That booking no longer exists');
  assertParty(booking, userId, role);

  const existing = await EnergyAdjustment.findOne({ bookingId }).lean();
  if (existing) return { alreadyFinalized: true, adjustment: existing };

  if (booking.escrow?.status !== ESCROW_STATUS.HELD) {
    // Nothing held (unpaid, refunded, or settled before metering existed).
    return { skipped: true, reason: 'NO_FUNDS_HELD', escrowStatus: booking.escrow?.status || null };
  }

  /* -------------------------------------- make sure the meter has stopped */
  let session = await Session.findOne({ bookingId }).lean();
  if (session && LIVE_SESSION.includes(session.status)) {
    // Lazy: the simulator calls back into this module when a session stops.
    const simulator = require('../iot-grid/powerSimulator.worker');
    await simulator.stop(session._id, { reason: 'BILLING', status: SESSION_STATUS.STOPPED, skipBilling: true });
    session = await Session.findById(session._id).lean();
  }

  const property = await Property.findById(booking.propertyId)
    .select('title pricePerHourPoisha hasCharger chargerSpec')
    .lean();
  if (!property) throw ApiError.notFound('That space no longer exists');

  const readings = session
    ? await PowerReading.find({ sessionId: session._id }).select('ts cumulativeKwh').lean()
    : [];

  const [rates, config] = await Promise.all([getActiveRates(), PlatformConfig.current()]);

  const actualKwh = property.hasCharger && session ? Number((session.totalKwh || 0).toFixed(3)) : 0;
  const meteredBuckets =
    actualKwh > 0
      ? meterKwhBySlab({
          readings,
          totalKwh: actualKwh,
          slabs: rates.slabs,
          startedAt: session.startedAt,
          endedAt: session.endedAt || new Date(),
        })
      : [];

  const estimated = pick(booking.pricing?.totalPoisha > 0 ? booking.pricing : booking.escrow);
  const breakdown = calculate({
    property,
    startAt: booking.startAt,
    endAt: booking.endAt,
    promoDiscountPoisha: booking.promo?.discountPoisha || 0,
    rates,
    config,
    meteredBuckets,
    fixedBasePoisha: booking.pricing?.basePoisha > 0 ? booking.pricing.basePoisha : null,
  });
  const final = pick(breakdown);

  const kwhByPeriod = { [TARIFF_PERIOD.OFF_PEAK]: 0, [TARIFF_PERIOD.STANDARD]: 0, [TARIFF_PERIOD.PEAK]: 0 };
  breakdown.periods.forEach((p) => {
    kwhByPeriod[p.period] = Number((kwhByPeriod[p.period] + p.kwh).toFixed(3));
  });

  /* ------------------------------------------------------- transaction */
  const dbSession = await mongoose.startSession();
  let result;
  try {
    await dbSession.withTransaction(async () => {
      const raced = await EnergyAdjustment.findOne({ bookingId }).session(dbSession).lean();
      if (raced) {
        result = { alreadyFinalized: true, adjustment: raced };
        return;
      }

      const hold = await EscrowHold.findOne({ bookingId }).session(dbSession);
      if (!hold || hold.status !== ESCROW_STATUS.HELD) {
        result = { skipped: true, reason: 'NO_FUNDS_HELD', escrowStatus: hold?.status || null };
        return;
      }

      const wallet = await Wallet.findOne({ ownerId: booking.driverId }).session(dbSession);
      if (!wallet) throw ApiError.badRequest('The driver wallet has not been set up');

      const heldPoisha = hold.amountPoisha;
      const finalTotalPoisha = final.totalPoisha;
      const deltaPoisha = finalTotalPoisha - heldPoisha;
      let refundedPoisha = 0;
      let extraChargedPoisha = 0;
      let outstandingPoisha = 0;
      const ledger = [];

      if (deltaPoisha < 0) {
        /* ---------------------------------------------- refund the rest */
        refundedPoisha = -deltaPoisha;
        await Wallet.updateOne(
          { _id: wallet._id },
          {
            $inc: { balancePoisha: refundedPoisha, escrowPoisha: -Math.min(refundedPoisha, wallet.escrowPoisha) },
            $set: { lastMovementAt: new Date() },
          },
          { session: dbSession }
        );
        ledger.push({
          type: LEDGER_TYPE.REFUND,
          refType: 'BOOKING',
          refId: booking._id,
          debitAccount: PLATFORM_ESCROW_ACCOUNT,
          creditAccount: walletAccount(booking.driverId),
          amountPoisha: refundedPoisha,
          balanceAfterPoisha: wallet.balancePoisha + refundedPoisha,
          userId: booking.driverId,
          note: `Metered charging refund: ${actualKwh} kWh used, estimate assumed more`,
        });
      } else if (deltaPoisha > 0) {
        /* ------------------------------------ charge the extra, if able */
        extraChargedPoisha = Math.min(wallet.balancePoisha, deltaPoisha);
        outstandingPoisha = deltaPoisha - extraChargedPoisha;

        if (extraChargedPoisha > 0) {
          const debited = await Wallet.updateOne(
            { _id: wallet._id, balancePoisha: { $gte: extraChargedPoisha } },
            {
              $inc: { balancePoisha: -extraChargedPoisha, escrowPoisha: extraChargedPoisha },
              $set: { lastMovementAt: new Date() },
            },
            { session: dbSession }
          );
          if (debited.modifiedCount !== 1) {
            throw ApiError.conflict('The wallet balance changed during billing. Try again.');
          }
          ledger.push({
            type: LEDGER_TYPE.ESCROW_HOLD,
            refType: 'BOOKING',
            refId: booking._id,
            debitAccount: walletAccount(booking.driverId),
            creditAccount: PLATFORM_ESCROW_ACCOUNT,
            amountPoisha: extraChargedPoisha,
            balanceAfterPoisha: wallet.balancePoisha - extraChargedPoisha,
            userId: booking.driverId,
            note: `Metered charging top-up: ${actualKwh} kWh used, more than estimated`,
          });
        }
        if (outstandingPoisha > 0) {
          await Driver.updateOne(
            { _id: booking.driverId },
            { $inc: { outstandingEnergyPoisha: outstandingPoisha } },
            { session: dbSession }
          );
        }
      }

      if (ledger.length) await LedgerEntry.create(ledger, { session: dbSession, ordered: true });

      const nowHeld = heldPoisha - refundedPoisha + extraChargedPoisha;
      hold.amountPoisha = nowHeld;
      hold.refundedPoisha = (hold.refundedPoisha || 0) + refundedPoisha;
      hold.breakdown = {
        basePoisha: final.basePoisha,
        energyPoisha: final.energyPoisha,
        discountPoisha: final.discountPoisha,
        vatPoisha: final.vatPoisha,
        processingFeePoisha: final.processingFeePoisha,
      };
      await hold.save({ session: dbSession });

      await Payment.updateOne(
        { _id: hold.paymentId },
        {
          $set: { amountPoisha: nowHeld, breakdown: hold.breakdown },
          $inc: { refundedPoisha },
        },
        { session: dbSession }
      );

      const [adjustment] = await EnergyAdjustment.create(
        [
          {
            bookingId: booking._id,
            sessionId: session?._id || null,
            driverId: booking.driverId,
            hostId: booking.hostId,
            estimatedKwh: booking.pricing?.estimatedKwh || 0,
            actualKwh,
            heldPoisha,
            estimated,
            final,
            finalTotalPoisha,
            deltaPoisha,
            refundedPoisha,
            extraChargedPoisha,
            outstandingPoisha,
            status: outstandingPoisha > 0 ? 'OUTSTANDING' : 'SETTLED',
            rateVersion: breakdown.rateVersion,
            periods: breakdown.periods,
            trigger,
          },
        ],
        { session: dbSession }
      );

      await Booking.updateOne(
        { _id: booking._id },
        {
          $set: {
            'escrow.heldPoisha': nowHeld,
            metering: {
              status: 'FINALIZED',
              adjustmentId: adjustment._id,
              estimatedKwh: adjustment.estimatedKwh,
              actualKwh,
              estimatedTotalPoisha: heldPoisha,
              finalTotalPoisha,
              final: hold.breakdown,
              refundedPoisha,
              extraChargedPoisha,
              outstandingPoisha,
              finalizedAt: new Date(),
            },
          },
        },
        { session: dbSession }
      );

      if (session) {
        await Session.updateOne(
          { _id: session._id },
          {
            $set: {
              kwhByPeriod,
              energyCostPoisha: final.energyPoisha,
              tariffBreakdown: { rateVersion: breakdown.rateVersion, periods: breakdown.periods, metered: true },
            },
          },
          { session: dbSession }
        );
      }

      result = { alreadyFinalized: false, adjustment: adjustment.toObject() };
    }, TXN_OPTIONS);
  } catch (err) {
    if (err.code === 11000) {
      const raced = await EnergyAdjustment.findOne({ bookingId }).lean();
      if (raced) return { alreadyFinalized: true, adjustment: raced };
    }
    throw err;
  } finally {
    await dbSession.endSession();
  }

  if (result.adjustment && !result.alreadyFinalized) {
    const a = result.adjustment;
    logger.info(
      `[metering] booking ${bookingId}: held ${formatPoisha(a.heldPoisha)}, billed ${formatPoisha(a.finalTotalPoisha)} ` +
        `for ${a.actualKwh} kWh (refund ${a.refundedPoisha}, extra ${a.extraChargedPoisha}, owed ${a.outstandingPoisha})`
    );
    let body;
    let variant;
    if (a.refundedPoisha > 0) { variant = 'refund'; body = `${formatPoisha(a.refundedPoisha)} returned to your wallet — you used ${a.actualKwh} kWh.`; }
    else if (a.outstandingPoisha > 0) { variant = 'owed'; body = `You used ${a.actualKwh} kWh. ${formatPoisha(a.outstandingPoisha)} is still owed — pay it from the booking page.`; }
    else if (a.extraChargedPoisha > 0) { variant = 'extra'; body = `You used ${a.actualKwh} kWh. ${formatPoisha(a.extraChargedPoisha)} extra was taken from your wallet.`; }
    else { variant = 'exact'; body = `You used ${a.actualKwh} kWh — the estimate was exact.`; }
    const amount = formatPoisha(a.refundedPoisha || a.outstandingPoisha || a.extraChargedPoisha || 0);
    notify({
      userId: booking.driverId,
      type: NOTIFICATION_TYPE.PAYMENT,
      title: 'Charging billed by actual use',
      body,
      deepLink: `/bookings/${bookingId}`,
      meta: {
        bookingId: String(bookingId),
        adjustmentId: String(a._id),
        i18n: { key: `metered.${variant}`, vars: { kwh: a.actualKwh, amount } },
      },
    }).catch(() => {});
  }

  return result;
}

/* ------------------------------------------------------------------------ */
/* Reading                                                                  */
/* ------------------------------------------------------------------------ */

async function getMetering({ bookingId, userId, role }) {
  if (!mongoose.isValidObjectId(bookingId)) throw ApiError.badRequest('That is not a valid booking id');
  const booking = await Booking.findById(bookingId).select('driverId hostId metering pricing').lean();
  if (!booking) throw ApiError.notFound('That booking no longer exists');
  assertParty(booking, userId, role);
  const adjustment = await EnergyAdjustment.findOne({ bookingId }).lean();
  return { adjustment, metering: booking.metering || null, estimate: booking.pricing || null };
}

/* ------------------------------------------------------------------------ */
/* Paying what the wallet could not cover                                   */
/* ------------------------------------------------------------------------ */

async function payOutstanding({ bookingId, userId, role }) {
  if (!mongoose.isValidObjectId(bookingId)) throw ApiError.badRequest('That is not a valid booking id');

  const adjustment = await EnergyAdjustment.findOne({ bookingId }).lean();
  if (!adjustment) throw ApiError.notFound('This booking has not been billed for charging yet');
  if (String(adjustment.driverId) !== String(userId) && role !== ROLES.ADMIN) {
    throw ApiError.forbidden('Only the driver can pay for this charging session');
  }
  if (adjustment.status !== 'OUTSTANDING' || adjustment.outstandingPoisha <= 0) {
    return { alreadyPaid: true, adjustment };
  }

  const amount = adjustment.outstandingPoisha;
  const wallet = await Wallet.findOne({ ownerId: adjustment.driverId }).lean();
  if (!wallet) throw ApiError.badRequest('Your wallet has not been set up yet');
  if (wallet.balancePoisha < amount) {
    throw ApiError.badRequest(
      `Add ${formatPoisha(amount - wallet.balancePoisha)} to your wallet to pay for this charge`,
      ERROR_CODES.INSUFFICIENT_WALLET_BALANCE,
      { requiredPoisha: amount, balancePoisha: wallet.balancePoisha, shortfallPoisha: amount - wallet.balancePoisha }
    );
  }

  const config = await PlatformConfig.current();
  const commissionRate = config?.commissionRate ?? PLATFORM.COMMISSION_RATE;

  const dbSession = await mongoose.startSession();
  let result;
  try {
    await dbSession.withTransaction(async () => {
      // Guarded flip: only one payment can move an OUTSTANDING record.
      const claimed = await EnergyAdjustment.updateOne(
        { _id: adjustment._id, status: 'OUTSTANDING', outstandingPoisha: amount },
        {
          $set: { status: 'PAID', outstandingPoisha: 0, outstandingPaidAt: new Date() },
          $inc: { extraChargedPoisha: amount },
        },
        { session: dbSession }
      );
      if (claimed.modifiedCount !== 1) throw ApiError.conflict('This charge was already paid');

      const settled = await PayoutBatch.findOne({ bookingId, kind: 'SETTLEMENT' }).session(dbSession).lean();
      const hold = await EscrowHold.findOne({ bookingId }).session(dbSession);

      if (!settled && hold?.status === ESCROW_STATUS.HELD) {
        /* -------------- not settled yet: top up escrow, settlement splits */
        const debited = await Wallet.updateOne(
          { _id: wallet._id, balancePoisha: { $gte: amount } },
          { $inc: { balancePoisha: -amount, escrowPoisha: amount }, $set: { lastMovementAt: new Date() } },
          { session: dbSession }
        );
        if (debited.modifiedCount !== 1) throw ApiError.conflict('Your balance changed mid-payment. Try again.');

        hold.amountPoisha += amount;
        await hold.save({ session: dbSession });
        await Payment.updateOne({ _id: hold.paymentId }, { $inc: { amountPoisha: amount } }, { session: dbSession });
        await Booking.updateOne({ _id: bookingId }, { $inc: { 'escrow.heldPoisha': amount } }, { session: dbSession });

        await LedgerEntry.create(
          [
            {
              type: LEDGER_TYPE.ESCROW_HOLD,
              refType: 'BOOKING',
              refId: adjustment.bookingId,
              debitAccount: walletAccount(adjustment.driverId),
              creditAccount: PLATFORM_ESCROW_ACCOUNT,
              amountPoisha: amount,
              balanceAfterPoisha: wallet.balancePoisha - amount,
              userId: adjustment.driverId,
              note: 'Outstanding metered charging paid into escrow',
            },
          ],
          { session: dbSession }
        );
        result = { route: 'ESCROW', amountPoisha: amount };
      } else if (settled) {
        /* ---------- already settled: split this payment 12 / 88 right now */
        const { commissionPoisha, hostCreditPoisha } = splitCommission(amount, commissionRate);
        if (commissionPoisha + hostCreditPoisha !== amount) {
          throw new Error(`Split invariant broken on adjustment ${adjustment._id}`);
        }

        const debited = await Wallet.updateOne(
          { _id: wallet._id, balancePoisha: { $gte: amount } },
          { $inc: { balancePoisha: -amount }, $set: { lastMovementAt: new Date() } },
          { session: dbSession }
        );
        if (debited.modifiedCount !== 1) throw ApiError.conflict('Your balance changed mid-payment. Try again.');

        let hostWallet = await Wallet.findOne({ ownerId: adjustment.hostId }).session(dbSession);
        if (!hostWallet) {
          [hostWallet] = await Wallet.create(
            [{ ownerId: adjustment.hostId, ownerRole: ROLES.HOST, balancePoisha: 0 }],
            { session: dbSession }
          );
        }
        await Wallet.updateOne(
          { _id: hostWallet._id },
          { $inc: { balancePoisha: hostCreditPoisha }, $set: { lastMovementAt: new Date() } },
          { session: dbSession }
        );
        await User.updateOne({ _id: adjustment.hostId }, { $inc: { balancePoisha: hostCreditPoisha } }, { session: dbSession });

        await LedgerEntry.create(
          [
            {
              type: LEDGER_TYPE.HOST_CREDIT,
              refType: 'BOOKING',
              refId: adjustment.bookingId,
              debitAccount: walletAccount(adjustment.driverId),
              creditAccount: walletAccount(adjustment.hostId),
              amountPoisha: hostCreditPoisha,
              balanceAfterPoisha: hostWallet.balancePoisha + hostCreditPoisha,
              userId: adjustment.hostId,
              note: `Late metered charging payment, host share at ${((1 - commissionRate) * 100).toFixed(0)}%`,
            },
            {
              type: LEDGER_TYPE.PLATFORM_COMMISSION,
              refType: 'BOOKING',
              refId: adjustment.bookingId,
              debitAccount: walletAccount(adjustment.driverId),
              creditAccount: PLATFORM_REVENUE_ACCOUNT,
              amountPoisha: commissionPoisha,
              userId: null,
              note: `Platform commission at ${(commissionRate * 100).toFixed(0)}% on late metered charging`,
            },
          ],
          { session: dbSession, ordered: true }
        );

        await PayoutBatch.create(
          [
            {
              kind: 'ADJUSTMENT',
              hostId: adjustment.hostId,
              bookingId: adjustment.bookingId,
              paymentId: hold?.paymentId || null,
              grossPoisha: amount,
              commissionRate,
              commissionPoisha,
              hostCreditPoisha,
              status: 'SETTLED',
              settledAt: new Date(),
              note: 'METERED_ENERGY_OUTSTANDING',
            },
          ],
          { session: dbSession }
        );
        await Booking.updateOne(
          { _id: bookingId },
          { $inc: { 'settlement.hostCreditPoisha': hostCreditPoisha, 'settlement.commissionPoisha': commissionPoisha } },
          { session: dbSession }
        );
        if (hold?.paymentId) {
          await Payment.updateOne(
            { _id: hold.paymentId },
            { $inc: { amountPoisha: amount, commissionPoisha, hostCreditPoisha } },
            { session: dbSession }
          );
        }
        result = { route: 'SPLIT', amountPoisha: amount, commissionPoisha, hostCreditPoisha };
      } else {
        throw ApiError.conflict('The funds for this booking were refunded, so there is nothing to pay');
      }

      await Driver.updateOne(
        { _id: adjustment.driverId },
        { $inc: { outstandingEnergyPoisha: -amount } },
        { session: dbSession }
      );
      await Booking.updateOne(
        { _id: bookingId },
        { $set: { 'metering.outstandingPoisha': 0 }, $inc: { 'metering.extraChargedPoisha': amount } },
        { session: dbSession }
      );
    }, TXN_OPTIONS);
  } finally {
    await dbSession.endSession();
  }

  logger.info(`[metering] outstanding ${formatPoisha(amount)} paid for booking ${bookingId} (${result.route})`);
  const updated = await EnergyAdjustment.findById(adjustment._id).lean();
  return { alreadyPaid: false, ...result, adjustment: updated };
}

module.exports = { finalizeMeteredBilling, getMetering, payOutstanding };
