/**
 * ENERGY ADJUSTMENT — metered billing record, one per booking.
 *
 * Escrow holds an upfront ESTIMATE (charger kW × booked hours). When the
 * charging session ends, the kWh the charger actually delivered are priced
 * against the BERC slabs and the difference is reconciled with the driver's
 * wallet. This document is the frozen record of that reconciliation.
 *
 * The unique index on bookingId is the idempotency guard: a second finalize
 * (double click, retried worker, checkout racing a remote stop) collides with
 * it inside the transaction and returns the first result instead of moving
 * money twice.
 */
const mongoose = require('mongoose');

const breakdownSchema = new mongoose.Schema(
  {
    basePoisha: { type: Number, default: 0, min: 0 },
    energyPoisha: { type: Number, default: 0, min: 0 },
    discountPoisha: { type: Number, default: 0, min: 0 },
    vatPoisha: { type: Number, default: 0, min: 0 },
    processingFeePoisha: { type: Number, default: 0, min: 0 },
    totalPoisha: { type: Number, default: 0, min: 0 },
  },
  { _id: false }
);

const energyAdjustmentSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, unique: true },
    sessionId: { type: mongoose.Schema.Types.ObjectId, ref: 'Session', default: null },
    driverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    hostId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    estimatedKwh: { type: Number, default: 0, min: 0 },
    actualKwh: { type: Number, default: 0, min: 0 },

    heldPoisha: { type: Number, required: true, min: 0 },        // escrow before reconciliation
    estimated: { type: breakdownSchema, default: () => ({}) },   // the upfront price
    final: { type: breakdownSchema, default: () => ({}) },       // priced on metered kWh
    finalTotalPoisha: { type: Number, required: true, min: 0 },

    // Signed difference final − held. Positive = driver owes more.
    deltaPoisha: { type: Number, required: true },
    refundedPoisha: { type: Number, default: 0, min: 0 },      // escrow → driver wallet
    extraChargedPoisha: { type: Number, default: 0, min: 0 },  // driver wallet → escrow
    outstandingPoisha: { type: Number, default: 0, min: 0 },   // wallet could not cover it

    status: {
      type: String,
      enum: ['SETTLED', 'OUTSTANDING', 'PAID'],
      default: 'SETTLED',
      index: true,
    },
    outstandingPaidAt: { type: Date, default: null },

    rateVersion: { type: String, default: null },
    periods: { type: mongoose.Schema.Types.Mixed, default: [] }, // metered kWh per BERC slab
    trigger: { type: String, default: null },                    // STOP | CHECKOUT | SETTLEMENT | MANUAL
  },
  { timestamps: true, collection: 'energy_adjustments' }
);

module.exports =
  mongoose.models.EnergyAdjustment || mongoose.model('EnergyAdjustment', energyAdjustmentSchema);
