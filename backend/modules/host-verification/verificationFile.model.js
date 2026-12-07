/**
 * VERIFICATION FILE — OWNER: S. Moontaha Rahman [SMR]
 *
 * A durable copy of each uploaded verification document, one file per Mongo
 * document (never inside HostVerification, which would hit the 16 MB BSON
 * limit once a few scans are attached).
 *
 * Why: without Cloudinary, uploads land on local disk, and Render's disk is
 * wiped on every deploy or restart. The /uploads/verification fallback in
 * verificationFile.middleware.js serves this copy when the disk file is gone,
 * so the document URL stored on the verification keeps working.
 */
const mongoose = require('mongoose');

const verificationFileSchema = new mongoose.Schema(
  {
    /** The public path the document is served at, e.g. /uploads/verification/<host>/<file>. */
    path: { type: String, required: true, unique: true },
    hostId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    kind: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    data: { type: Buffer, required: true },
  },
  { timestamps: true, collection: 'verification_files' }
);

module.exports = mongoose.models.VerificationFile || mongoose.model('VerificationFile', verificationFileSchema);
