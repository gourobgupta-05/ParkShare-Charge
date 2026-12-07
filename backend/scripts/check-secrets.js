/**
 * npm run check:secrets -w backend
 *
 * Checks the secrets in backend/.env (or the current environment) against the
 * production policy in config/secrets.js, as if NODE_ENV were production.
 * Prints names and problems only, never values. Exit code 1 if not ready.
 */
require('dotenv').config();
const { SECRETS, checkSecrets, productionWarnings, GENERATE } = require('../config/secrets');

const problems = checkSecrets(process.env);
const byName = new Map(problems.map((p) => [p.name, []]));
for (const p of problems) byName.get(p.name).push(p.problem);

console.log('Production secret check (values are never printed)\n');
for (const s of SECRETS) {
  const issues = byName.get(s.name);
  console.log(`  ${issues ? '✗' : '✓'} ${s.name.padEnd(22)} ${issues ? issues.join('; ') : 'ok'}`);
}
for (const w of productionWarnings(process.env)) console.log(`  ⚠ ${w} (fine locally)`);

if (problems.length) {
  console.log(`\nGenerate each missing one separately:\n  ${GENERATE}`);
  process.exit(1);
}
console.log('\nReady for NODE_ENV=production.');
