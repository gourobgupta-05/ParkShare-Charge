/**
 * /uploads/verification FALLBACK — OWNER: S. Moontaha Rahman [SMR]
 *
 * Mounted after express.static('/uploads'). Static serves the disk copy when it
 * exists; when it does not (Render wiped the disk), this serves the durable
 * copy saved in Mongo. Documents uploaded before that copy existed, and lost
 * from disk, get a readable "no longer available" page instead of a bare 404.
 */
const VerificationFile = require('./verificationFile.model');
const logger = require('../../utils/logger');

const MISSING_PAGE = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Document unavailable</title>
<style>body{font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1.5rem;color:#18191d;line-height:1.5}
h1{font-size:1.4rem;margin:0 0 .5rem}p{color:#4a4d55;margin:0}</style></head>
<body><h1>This document is no longer available</h1>
<p>The file was stored on a server disk that has since been reset. Ask the host to upload it again from their verification page, then review the new copy.</p>
</body></html>`;

async function verificationFileFallback(req, res, next) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  try {
    const path = `/uploads/verification${decodeURIComponent(req.path)}`;
    const file = await VerificationFile.findOne({ path }).lean();
    if (file) {
      res.set('Content-Type', file.mimeType);
      res.set('Content-Length', String(file.data.buffer ? file.data.buffer.length : file.data.length));
      res.set('Cache-Control', 'private, max-age=3600');
      return res.end(req.method === 'HEAD' ? undefined : Buffer.from(file.data.buffer || file.data));
    }
    return res.status(404).type('html').send(MISSING_PAGE);
  } catch (err) {
    logger.error(`[verification] could not serve ${req.path}: ${err.message}`);
    return res.status(404).type('html').send(MISSING_PAGE);
  }
}

module.exports = { verificationFileFallback };
