/**
 * SECRETS POLICY — what the API needs before it may run in production.
 *
 * Development is unchanged: missing optional secrets keep their dev fallbacks
 * (QR passes signed with the JWT access secret, a built-in chat key), so a
 * teammate with a half-filled .env can still run the app.
 *
 * With NODE_ENV=production the process REFUSES TO START if any secret below is
 * missing, shorter than MIN_LENGTH, a known development/placeholder value, or
 * the same as another secret. Only names are ever printed, never values.
 *
 * Generate one value per secret (64 URL-safe characters):
 *   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
 */

const MIN_LENGTH = 32;

/** The built-in chat key used in development (see chat/messageCrypto.util.js). */
const DEV_CHAT_KEY = 'parkshare-dev-key-do-not-ship';

/** Values that must never protect a production deployment. */
const KNOWN_DEV_VALUES = new Set(
  [
    DEV_CHAT_KEY,
    'secret', 'changeme', 'change-me', 'change_me', 'password', 'test', 'dev', 'development',
    'your-secret', 'your_secret', 'your-secret-here', 'supersecret', 'jwt-secret', 'jwt_secret',
    'access-secret', 'refresh-secret', 'qr-secret', 'chat-key', 'replace-me', 'replace_me',
  ].map((v) => v.toLowerCase())
);

const GENERATE = `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`;

/**
 * Every secret the backend signs or encrypts with. `devFallback` documents what
 * happens outside production when it is empty.
 */
const SECRETS = [
  {
    name: 'JWT_ACCESS_SECRET',
    purpose: 'signs 2-hour access tokens (REST + sockets)',
    devFallback: 'none, always required',
  },
  {
    name: 'JWT_REFRESH_SECRET',
    purpose: 'signs 30-day refresh tokens',
    devFallback: 'none, always required',
  },
  {
    name: 'QR_PASS_SECRET',
    purpose: 'signs 15-minute QR entry passes',
    devFallback: 'JWT_ACCESS_SECRET',
  },
  {
    name: 'CHAT_ENCRYPTION_KEY',
    purpose: 'AES-256-GCM key for chat messages at rest',
    devFallback: 'a built-in development key',
  },
];

function looksLikeDevValue(value) {
  const v = String(value).trim().toLowerCase();
  if (KNOWN_DEV_VALUES.has(v)) return true;
  // One character repeated (aaaa…, 0000…) is not a secret.
  if (/^(.)\1+$/.test(v)) return true;
  return false;
}

/**
 * @param {object} source  usually process.env
 * @returns {{ name: string, problem: string }[]}  empty when production-ready
 */
function checkSecrets(source = process.env) {
  const problems = [];
  const seen = new Map(); // value -> first name

  for (const { name } of SECRETS) {
    const value = source[name];
    if (!value || !String(value).trim()) {
      problems.push({ name, problem: 'is missing' });
      continue;
    }
    if (String(value).length < MIN_LENGTH) {
      problems.push({ name, problem: `is shorter than ${MIN_LENGTH} characters` });
    }
    if (looksLikeDevValue(value)) {
      problems.push({ name, problem: 'is a development / placeholder value' });
    }
    if (seen.has(value)) {
      problems.push({ name, problem: `must differ from ${seen.get(value)}` });
    } else {
      seen.set(value, name);
    }
  }
  return problems;
}

/** Non-fatal production advice (printed as warnings). Names only. */
function productionWarnings(source = process.env) {
  const warnings = [];
  const isLocal = (v) => !v || /localhost|127\.0\.0\.1/.test(v);
  if (isLocal(source.CLIENT_URL)) warnings.push('CLIENT_URL is unset or points at localhost');
  if (isLocal(source.CORS_ORIGINS)) warnings.push('CORS_ORIGINS is unset or points at localhost');
  if (String(source.PUSH_PROVIDER || '').toLowerCase() === 'firebase' &&
      !(source.FIREBASE_PROJECT_ID && source.FIREBASE_CLIENT_EMAIL && source.FIREBASE_PRIVATE_KEY)) {
    warnings.push('PUSH_PROVIDER=firebase but a FIREBASE_* value is empty, so push falls back to the mock');
  }
  return warnings;
}

/**
 * Called by config/env.js. Exits the process in production when a secret is
 * not fit for use; does nothing in development.
 */
function assertProductionSecrets(source = process.env, { exit = (code) => process.exit(code) } = {}) {
  if (source.NODE_ENV !== 'production') return { ok: true, skipped: true };

  const problems = checkSecrets(source);
  for (const w of productionWarnings(source)) console.warn(`⚠️  ${w}`);
  if (!problems.length) return { ok: true };

  console.error('\n❌ Refusing to start in production: these secrets are not safe to use:\n');
  for (const p of problems) console.error(`   - ${p.name} ${p.problem}`);
  console.error(`\n   Generate each one separately with:\n     ${GENERATE}`);
  console.error('   Set them in the Render dashboard (Environment), then redeploy.\n');
  exit(1);
  return { ok: false, problems };
}

module.exports = {
  SECRETS,
  MIN_LENGTH,
  DEV_CHAT_KEY,
  GENERATE,
  checkSecrets,
  productionWarnings,
  assertProductionSecrets,
};
