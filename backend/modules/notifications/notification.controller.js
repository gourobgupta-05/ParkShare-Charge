/**
 * NOTIFICATION INBOX CONTROLLER — /api/notifications
 */
const asyncHandler = require('../../utils/asyncHandler');
const { ok, paginated } = require('../../utils/apiResponse');
const service = require('./notification.service');

/** GET /api/notifications?page=&limit=&unread=true&type= */
const list = asyncHandler(async (req, res) => {
  const { items, total, page, limit } = await service.list({ userId: req.userId, ...req.query });
  return paginated(res, items, { page, limit, total });
});

/** GET /api/notifications/unread-count */
const unreadCount = asyncHandler(async (req, res) => ok(res, await service.unreadCount({ userId: req.userId })));

/** PATCH /api/notifications/:id/read */
const markRead = asyncHandler(async (req, res) =>
  ok(res, await service.markRead({ userId: req.userId, id: req.params.id }), 'Marked as read')
);

/** POST /api/notifications/read-all */
const markAllRead = asyncHandler(async (req, res) =>
  ok(res, await service.markAllRead({ userId: req.userId }), 'All caught up')
);

module.exports = { list, unreadCount, markRead, markAllRead };
