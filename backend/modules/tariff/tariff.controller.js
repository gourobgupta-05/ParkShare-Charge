/**
 * TARIFF CONTROLLER — OWNER: Gourob Gupta [GG]
 */
const asyncHandler = require('../../utils/asyncHandler');
const { ok, created } = require('../../utils/apiResponse');
const service = require('./tariff.service');
const metering = require('./meteredBilling.service');
const v = require('./tariff.validator');

/** GET /api/tariff/rates — the slabs currently in force */
const rates = asyncHandler(async (_req, res) => {
  const data = await service.getActiveRates();
  return ok(res, data, `BERC rate set ${data.version}`);
});

/** POST /api/tariff/estimate  { propertyId, startAt, endAt, kwh?, promoDiscountPoisha? } */
const estimate = asyncHandler(async (req, res) => {
  const body = v.parseEstimateBody(req.body);
  return ok(res, await service.estimate(body), 'Estimate ready');
});

/** POST /api/tariff/price/:bookingId  { kwh? } — writes booking.pricing */
const priceBooking = asyncHandler(async (req, res) => {
  const kwh = req.body?.kwh === undefined ? undefined : Number(req.body.kwh);
  const data = await service.priceBooking({
    bookingId: req.params.bookingId,
    actorId: req.userId,
    role: req.user.role,
    kwh,
  });
  return ok(res, data, 'Price locked in for this booking');
});

/** POST /api/tariff/finalize/:bookingId — bill the session on metered kWh (idempotent) */
const finalize = asyncHandler(async (req, res) =>
  ok(
    res,
    await metering.finalizeMeteredBilling({
      bookingId: req.params.bookingId,
      trigger: 'MANUAL',
      userId: req.userId,
      role: req.user.role,
    }),
    'Charging billed on actual use'
  )
);

/** GET /api/tariff/metering/:bookingId — estimate vs metered reconciliation */
const getMetering = asyncHandler(async (req, res) =>
  ok(res, await metering.getMetering({ bookingId: req.params.bookingId, userId: req.userId, role: req.user.role }))
);

/** POST /api/tariff/metering/:bookingId/pay-outstanding — driver pays what the wallet could not cover */
const payOutstanding = asyncHandler(async (req, res) =>
  ok(
    res,
    await metering.payOutstanding({ bookingId: req.params.bookingId, userId: req.userId, role: req.user.role }),
    'Charging balance paid'
  )
);

/* --------------------------------------------------------------- admin -- */

/** GET /api/tariff/admin/rates */
const listRateSets = asyncHandler(async (_req, res) => ok(res, await service.listRateSets()));

/** POST /api/tariff/admin/rates  { version, slabs, note? } */
const publishRateSet = asyncHandler(async (req, res) => {
  const body = v.parseSlabsBody(req.body);
  const data = await service.publishRateSet({ ...body, adminId: req.userId });
  return created(res, data, `Rate set ${data.version} is now active`);
});

/** PATCH /api/tariff/admin/multiplier  { tariffMultiplier } */
const setMultiplier = asyncHandler(async (req, res) =>
  ok(
    res,
    await service.setMultiplier({ multiplier: req.body?.tariffMultiplier, adminId: req.userId }),
    'Tariff multiplier saved'
  )
);

module.exports = {
  rates, estimate, priceBooking, finalize, getMetering, payOutstanding, listRateSets, publishRateSet, setMultiplier,
};
