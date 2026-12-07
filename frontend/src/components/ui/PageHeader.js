/**
 * The top of an app page: an optional back link, the title, one line on what
 * the page is for, and the page's main actions on the right.
 *   <PageHeader title="Wallet" description="..." actions={<Button>…</Button>} />
 */
import Link from 'next/link';
import Icon from './Icon';

export default function PageHeader({ title, description, actions, back, children }) {
  return (
    <header className="flex flex-col gap-3">
      {back && (
        <Link
          href={back.href}
          className="inline-flex w-fit items-center gap-1.5 rounded text-caption font-medium text-ink-muted hover:text-ink"
        >
          <Icon name="arrow" className="h-4 w-4 rotate-180" />
          {back.label}
        </Link>
      )}
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <h1 className="text-display-lg">{title}</h1>
          {description && <p className="mt-1.5 max-w-[60ch] text-lead text-ink-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {children}
    </header>
  );
}
