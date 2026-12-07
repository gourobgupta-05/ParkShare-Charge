/**
 * Files the API stores as relative paths (e.g. /uploads/verification/...) live
 * on the backend, not on the frontend's origin. A bare "/uploads/..." href would
 * resolve against Vercel (or localhost:3000) and 404, so prefix the API origin.
 *
 * The origin comes from the same env var lib/api.js uses (NEXT_PUBLIC_API_BASE_URL,
 * with NEXT_PUBLIC_API_URL accepted too), minus any trailing "/" or "/api".
 * Absolute URLs (Cloudinary), data: and blob: URLs pass through unchanged.
 */
const API_ORIGIN = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:5000'
)
  .replace(/\/+$/, '')
  .replace(/\/api$/, '');

export function assetUrl(url) {
  if (!url) return url;
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
}
