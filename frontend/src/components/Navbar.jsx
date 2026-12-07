'use client';
/**
 * 🔒 SHARED NAVBAR — renders the links from config/nav/index.js.
 *
 * Add links in YOUR OWN config/nav/<name>.nav.js — never in this file.
 * That is the whole point of the registry: link data is per-member, the
 * renderer is shared, so adding a link can never cause a merge conflict.
 *
 * Layout: a dark side menu on large screens, and a top bar with a full-screen
 * menu on small ones. Links are grouped here by href, so the nav files stay
 * flat; anything a group doesn't claim lands in "More".
 */
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { navForRole } from '@/config/nav';
import { cn } from '@/lib/formatters';
import BrandMark from '@/components/brand/BrandMark';
import { useLanguage } from '@/i18n/LanguageProvider';
import LanguageToggle from '@/i18n/LanguageToggle';
import NotificationBell from '@/features/notifications/components/NotificationBell';

const GROUPS = {
  DRIVER: [
    { key: 'parking', label: 'Parking', hrefs: ['/search', '/bookings'] },
    { key: 'money', label: 'Money', hrefs: ['/wallet'] },
    { key: 'messages', label: 'Messages', hrefs: ['/chat'] },
  ],
  HOST: [
    { key: 'spaces', label: 'Spaces', hrefs: ['/host/spaces', '/host/availability', '/host/hours'] },
    { key: 'bookings', label: 'Bookings', hrefs: ['/bookings', '/host/scan-pass', '/chat'] },
    { key: 'money', label: 'Money', hrefs: ['/host/earnings', '/wallet'] },
    { key: 'performance', label: 'Performance', hrefs: ['/host/energy', '/host/reviews'] },
    { key: 'account', label: 'Account', hrefs: ['/host/verification'] },
  ],
  ADMIN: [
    { key: 'reviewQueues', label: 'Review queues', hrefs: ['/admin/host-verifications', '/admin/disputes'] },
    { key: 'pricing', label: 'Pricing', hrefs: ['/admin/tariffs', '/admin/commission', '/admin/promos'] },
  ],
};


function groupLinks(role, links) {
  const groups = (GROUPS[role] || []).map((g) => ({
    key: g.key,
    label: g.label,
    items: g.hrefs.map((h) => links.find((l) => l.href === h)).filter(Boolean),
  }));
  const claimed = new Set(groups.flatMap((g) => g.items.map((i) => i.href)));
  const rest = links.filter((l) => !claimed.has(l.href));
  if (rest.length) groups.push({ key: 'more', label: 'More', items: rest });
  return groups.filter((g) => g.items.length);
}

const isActive = (pathname, href) => pathname === href || pathname.startsWith(`${href}/`);

const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('') || '?';

function NavGroups({ groups, pathname, onNavigate }) {
  const { t } = useLanguage();
  return (
    <div className="flex flex-col gap-4">
      {groups.map((g) => (
        <div key={g.key}>
          <p className="mb-1.5 px-3 text-caption font-medium text-ink-inverse/55">{t(`nav.groups.${g.key}`, g.label)}</p>
          <ul className="flex flex-col gap-0.5">
            {g.items.map((item) => {
              const active = isActive(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'flex items-center rounded-[0.75rem] px-3 py-2 font-medium transition-colors duration-fast',
                      active
                        ? 'bg-brand-primary text-white'
                        : 'text-ink-inverse/80 hover:bg-ink-inverse/10 hover:text-ink-inverse'
                    )}
                  >
                    {t(`nav.links.${item.href}`, item.label)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function UserCard({ user, logout, onNavigate }) {
  const { t } = useLanguage();
  return (
    <div className="rounded-lg bg-ink-inverse/10 p-3">
      <Link href="/profile" onClick={onNavigate} className="flex items-center gap-3 rounded-[0.75rem]">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-brand-accent font-display text-h3 font-bold text-ink">
          {initials(user.name)}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-medium text-ink-inverse">{user.name}</span>
          <span className="block text-caption text-ink-inverse/60">{t(`roles.account.${user.role}`, `${user.role} account`)}</span>
        </span>
      </Link>
      <button
        type="button"
        onClick={logout}
        className="mt-3 w-full rounded-full border border-ink-inverse/25 px-3 py-2 text-caption font-medium text-ink-inverse/85 transition-colors duration-fast hover:bg-ink-inverse/10"
      >
        {t('nav.signOut')}
      </button>
    </div>
  );
}

function Brand({ onNavigate }) {
  return (
    <Link href="/" onClick={onNavigate} className="flex items-center gap-3 rounded-lg">
      <BrandMark />
      <span className="font-display text-h2 font-bold text-ink-inverse">ParkShare</span>
    </Link>
  );
}

export default function Navbar() {
  const { user, logout } = useAuth();
  const { t } = useLanguage();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const toggleRef = useRef(null);

  // Close the mobile menu whenever the route changes.
  useEffect(() => setOpen(false), [pathname]);

  // Mobile menu: lock page scroll, close on Escape, keep Tab inside the panel.
  useEffect(() => {
    if (!open) return undefined;
    const panel = panelRef.current;
    const toggle = toggleRef.current;
    const focusables = () => panel?.querySelectorAll('a[href], button:not([disabled])') || [];
    focusables()[0]?.focus();
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key !== 'Tab') return;
      const els = Array.from(focusables());
      if (!els.length) return;
      const first = els[0];
      const last = els[els.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKey);
      toggle?.focus();
    };
  }, [open]);

  // Signed out — the public pages bring their own header.
  if (!user) return null;

  const groups = groupLinks(user.role, navForRole(user.role));
  const close = () => setOpen(false);

  return (
    <>
      {/* ---------------------------------------------- desktop side menu */}
      <aside
        aria-label={t('nav.mainMenu')}
        className="fixed inset-y-0 left-0 z-40 hidden w-[17rem] flex-col gap-8 overflow-y-auto bg-surface-inverse px-4 py-6 lg:flex"
      >
        <div className="flex flex-col gap-5 px-2">
          <div className="flex items-center justify-between gap-2">
            <Brand />
            <NotificationBell />
          </div>
          <LanguageToggle onDark className="self-start" />
        </div>
        <nav aria-label={t('nav.main')} className="flex-1">
          <NavGroups groups={groups} pathname={pathname} />
        </nav>
        <UserCard user={user} logout={logout} />
      </aside>

      {/* ------------------------------------------------ mobile top bar */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between gap-2 bg-surface-inverse px-4 lg:hidden">
        <Brand />
        <div className="flex items-center gap-2">
        <NotificationBell onNavigate={close} />
        <LanguageToggle onDark />
        <button
          ref={toggleRef}
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? t('nav.close') : t('nav.menu')}
          className="flex h-11 min-w-[2.75rem] items-center justify-center gap-2 rounded-full bg-ink-inverse/10 px-3 font-medium text-ink-inverse sm:px-4"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2.2" strokeLinecap="round">
            {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
          </svg>
          <span className="hidden sm:inline">{open ? t('nav.close') : t('nav.menu')}</span>
        </button>
        </div>
      </header>

      {/* ---------------------------------------- mobile full-screen menu */}
      {open && (
        <div
          id="mobile-menu"
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={t('nav.menu')}
          className="fixed inset-x-0 bottom-0 top-16 z-40 flex animate-menu-in flex-col gap-8 overflow-y-auto bg-surface-inverse px-4 pb-8 pt-4 lg:hidden"
        >
          <nav aria-label={t('nav.main')}>
            <NavGroups groups={groups} pathname={pathname} onNavigate={close} />
          </nav>
          <UserCard user={user} logout={logout} onNavigate={close} />
        </div>
      )}
    </>
  );
}
