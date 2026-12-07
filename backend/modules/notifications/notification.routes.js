/**
 * /api/notifications — the in-app inbox behind the bell icon. Every role.
 */
const router = require('express').Router();
const { authenticate } = require('../../middleware/auth');
const ctrl = require('./notification.controller');

router.use(authenticate);

router.get('/', ctrl.list);
router.get('/unread-count', ctrl.unreadCount);
router.post('/read-all', ctrl.markAllRead);
router.patch('/:id/read', ctrl.markRead);

module.exports = router;
