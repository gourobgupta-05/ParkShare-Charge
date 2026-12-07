/**
 * NOTIFICATION INBOX — read side of the Notification feed that notify()
 * writes. Every query is scoped to the caller's own userId, so one user can
 * never read or mark another user's notifications.
 */
const mongoose = require('mongoose');
const { Notification } = require('../../models');
const ApiError = require('../../utils/ApiError');
const { NOTIFICATION_TYPE, SOCKET_EVENTS } = require('../../shared/constants');
const { emitToUser } = require('./userChannel');

const MAX_LIMIT = 50;

function parsePaging({ page, limit }) {
  const p = Math.max(parseInt(page, 10) || 1, 1);
  const l = Math.min(Math.max(parseInt(limit, 10) || 20, 1), MAX_LIMIT);
  return { page: p, limit: l };
}

async function list({ userId, page, limit, unread, type }) {
  const paging = parsePaging({ page, limit });
  const filter = { userId };
  if (unread === 'true' || unread === true) filter.isRead = false;
  if (type) {
    if (!Object.values(NOTIFICATION_TYPE).includes(type)) {
      throw ApiError.badRequest('Unknown notification type', undefined, { type: 'Invalid type' });
    }
    filter.type = type;
  }
  const [items, total] = await Promise.all([
    Notification.find(filter)
      .sort({ updatedAt: -1, _id: -1 })
      .skip((paging.page - 1) * paging.limit)
      .limit(paging.limit)
      .lean(),
    Notification.countDocuments(filter),
  ]);
  return { items, total, ...paging };
}

async function unreadCount({ userId }) {
  const count = await Notification.countDocuments({ userId, isRead: false });
  return { count };
}

async function markRead({ userId, id }) {
  if (!mongoose.isValidObjectId(id)) throw ApiError.notFound('That notification no longer exists');
  const doc = await Notification.findOneAndUpdate(
    { _id: id, userId },
    [{ $set: { isRead: true, readAt: { $ifNull: ['$readAt', '$$NOW'] } } }],
    { new: true }
  ).lean();
  if (!doc) throw ApiError.notFound('That notification no longer exists');
  emitToUser(userId, SOCKET_EVENTS.NOTIFICATION_PUSH, { kind: 'READ', id: String(doc._id) });
  return doc;
}

async function markAllRead({ userId }) {
  const res = await Notification.updateMany(
    { userId, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );
  emitToUser(userId, SOCKET_EVENTS.NOTIFICATION_PUSH, { kind: 'READ_ALL' });
  return { updated: res.modifiedCount };
}

/**
 * Chat notifications collapse: one unread entry per conversation, bumped on
 * each new message, so a busy thread does not flood the inbox. The message
 * text is never copied here — chat bodies are encrypted at rest and the
 * notification feed is not.
 */
async function notifyChatMessage({ recipientId, threadId, bookingId, senderRole }) {
  const { notify } = require('../penalty/notify.service');
  const title = senderRole === 'HOST' ? 'New message from your host' : 'New message from your driver';
  const deepLink = bookingId ? `/bookings/${bookingId}` : '/chat';

  const bumped = await Notification.findOneAndUpdate(
    { userId: recipientId, type: NOTIFICATION_TYPE.CHAT, isRead: false, 'meta.threadId': String(threadId) },
    { $inc: { 'meta.count': 1 }, $set: { title } },
    { new: true }
  ).lean();

  if (bumped) {
    const n = bumped.meta?.count || 2;
    await Notification.updateOne({ _id: bumped._id }, { $set: { body: `${n} unread messages in this conversation` } });
    emitToUser(recipientId, SOCKET_EVENTS.NOTIFICATION_PUSH, { kind: 'NEW', type: NOTIFICATION_TYPE.CHAT, notification: { ...bumped, body: `${n} unread messages in this conversation` } });
    return { record: bumped, collapsed: true };
  }

  return notify({
    userId: recipientId,
    type: NOTIFICATION_TYPE.CHAT,
    title,
    body: 'Open the conversation to read and reply.',
    deepLink,
    meta: {
      threadId: String(threadId),
      bookingId: bookingId ? String(bookingId) : null,
      count: 1,
      i18n: { key: senderRole === 'HOST' ? 'chat.fromHost' : 'chat.fromDriver' },
    },
  });
}

module.exports = { list, unreadCount, markRead, markAllRead, notifyChatMessage, parsePaging };
