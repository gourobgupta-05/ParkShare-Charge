/**
 * USER CHANNEL — per-user realtime delivery.
 *
 * Every authenticated socket on the /chat namespace already joins a personal
 * room (user:<id>), see chat.socket.js. Rather than add a namespace to the
 * frozen realtime registry, user-level events (notifications, booking status)
 * ride on that same room. The frontend opens the /chat socket for every
 * signed-in user, so these arrive on any page.
 *
 * Best-effort: no socket server (tests, workers before boot) means no-op.
 */
const logger = require('../../utils/logger');

function emitToUser(userId, event, payload) {
  if (!userId) return false;
  try {
    // Lazy: chat.socket is only registered once the HTTP server boots.
    const { getChatNamespace } = require('../chat/chat.socket');
    const nsp = getChatNamespace();
    if (!nsp) return false;
    nsp.to(`user:${userId}`).emit(event, payload);
    return true;
  } catch (err) {
    logger.warn(`[user-channel] emit ${event} failed: ${err.message}`);
    return false;
  }
}

module.exports = { emitToUser };
