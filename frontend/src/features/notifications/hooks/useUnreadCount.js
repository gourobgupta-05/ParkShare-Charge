'use client';
/**
 * Unread notification count for the bell badge. Loads once, then re-reads
 * whenever a notification:push arrives (new, read, read-all) or the socket
 * reconnects, so the badge is right in every open tab.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { getSocket } from '@/lib/socket';
import { SOCKET_EVENTS, SOCKET_NAMESPACES } from '@/lib/constants';
import { useAuth } from '@/context/AuthContext';
import { getUnreadCount } from '../api/notifications.api';
import useUserChannel from './useUserChannel';

export default function useUnreadCount() {
  const { user } = useAuth();
  const userId = user?._id || user?.id;
  const [count, setCount] = useState(0);
  const timer = useRef(null);

  const reload = useCallback(() => {
    if (!userId) return;
    getUnreadCount()
      .then((d) => setCount(Number(d?.count) || 0))
      .catch(() => {});
  }, [userId]);

  // Several pushes can land together (driver + host + refund); read once.
  const scheduleReload = useCallback(() => {
    clearTimeout(timer.current);
    timer.current = setTimeout(reload, 250);
  }, [reload]);

  useEffect(() => {
    reload();
    return () => clearTimeout(timer.current);
  }, [reload]);

  useUserChannel(SOCKET_EVENTS.NOTIFICATION_PUSH, scheduleReload);

  useEffect(() => {
    if (!userId) return undefined;
    const socket = getSocket(SOCKET_NAMESPACES.CHAT);
    if (!socket) return undefined;
    socket.on('connect', scheduleReload);
    return () => socket.off('connect', scheduleReload);
  }, [userId, scheduleReload]);

  return { count, reload };
}
