/** 🔒 JWT signing / verification for auth + the QR entry pass. */
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const signAccessToken = (user) =>
  jwt.sign({ sub: String(user._id), role: user.role }, env.JWT_ACCESS_SECRET, {
    expiresIn: env.JWT_ACCESS_TTL,
  });

const signRefreshToken = (user) =>
  // `v` ties the token to user.tokenVersion; logout bumps it, which revokes
  // every refresh token issued before (tokens without `v` count as version 0).
  jwt.sign({ sub: String(user._id), type: 'refresh', v: user.tokenVersion || 0 }, env.JWT_REFRESH_SECRET, {
    expiresIn: env.JWT_REFRESH_TTL,
  });

/**
 * Only a real access token passes: a refresh token or QR entry pass never
 * does, even if secrets were ever shared (QR_PASS_SECRET falls back to the
 * access secret in development).
 */
const verifyAccessToken = (token) => {
  const payload = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
  if (payload.type === 'refresh' || payload.kind === 'entry_pass' || !payload.sub) {
    throw new jwt.JsonWebTokenError('not an access token');
  }
  return payload;
};
const verifyRefreshToken = (token) => jwt.verify(token, env.JWT_REFRESH_SECRET);

/** Signed QR entry pass — replaces the cut OCR feature. Used by [SMR]. */
const signEntryPass = (payload) =>
  jwt.sign({ ...payload, kind: 'entry_pass' }, env.QR_PASS_SECRET, {
    expiresIn: `${env.QR_PASS_TTL_MIN}m`,
  });
const verifyEntryPass = (token) => jwt.verify(token, env.QR_PASS_SECRET);

module.exports = {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
  signEntryPass,
  verifyEntryPass,
};
