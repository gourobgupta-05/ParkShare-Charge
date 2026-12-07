'use client';
/**
 * Places page content beside the side menu for signed-in users. Public pages
 * (home, sign in, register) render full width with their own header.
 */
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import { closeSocket } from '@/lib/socket';
import { SOCKET_NAMESPACES } from '@/lib/constants';

const PUBLIC = (p) => p === '/' || p === '/login' || p.startsWith('/register');

export default function AppShell({ children }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const withMenu = Boolean(user) && !PUBLIC(pathname);
  const userId = user?._id || user?.id || null;

  // The /chat socket carries this user's personal room (notifications, live
  // booking status). Drop it when the account changes or signs out, so the
  // next user never inherits the previous user's room.
  useEffect(() => () => closeSocket(SOCKET_NAMESPACES.CHAT), [userId]);

  return (
    <>
      {withMenu && <Navbar />}
      <div className={withMenu ? 'min-h-screen lg:pl-[17rem]' : undefined}>{children}</div>
    </>
  );
}
