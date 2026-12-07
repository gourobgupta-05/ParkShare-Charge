/**
 * NOTIFICATIONS API — the in-app inbox behind the bell icon.
 */
import api from '@/lib/api';

export const listNotifications = (params = {}) => api.get('/notifications', { params });
export const getUnreadCount = () => api.get('/notifications/unread-count');
export const markNotificationRead = (id) => api.patch(`/notifications/${id}/read`, {});
export const markAllNotificationsRead = () => api.post('/notifications/read-all', {});
