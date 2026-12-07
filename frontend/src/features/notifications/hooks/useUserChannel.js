'use client';
/**
 * Subscribes to a per-user realtime event (notification:push,
 * booking:status_changed). These are delivered to the user's personal room on
 * the /chat socket, which every signed-in page shares via lib/socket.
 *
 *   useUserChannel(SOCKET_EVENTS.BOOKING_STATUS_CHANGED, (e) => ...);
 */
import { useEffect, useRef } from 'react';
import { getSocket } from '@/lib/socket';
import { SOCKET_NAMESPACES } from '@/lib/constants';
import { useAuth } from '@/context/AuthContext';

export default function useUserChannel(event, handler) {
  const { user } = useAuth();
  const userId = user?._id || user?.id;
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!userId || !event) return undefined;
    const socket = getSocket(SOCKET_NAMESPACES.CHAT);
    if (!socket) return undefined;
    const listener = (payload) => handlerRef.current?.(payload);
    socket.on(event, listener);
    return () => socket.off(event, listener);
  }, [event, userId]);
}
