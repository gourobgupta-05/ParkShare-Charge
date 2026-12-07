'use client';
/**
 * Places page content beside the side menu for signed-in users. Public pages
 * (home, sign in, register) render full width with their own header.
 */
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';

const PUBLIC = (p) => p === '/' || p === '/login' || p.startsWith('/register');

export default function AppShell({ children }) {
  const { user } = useAuth();
  const pathname = usePathname();
  const withMenu = Boolean(user) && !PUBLIC(pathname);

  return (
    <>
      {withMenu && <Navbar />}
      <div className={withMenu ? 'min-h-screen lg:pl-[17rem]' : undefined}>{children}</div>
    </>
  );
}
