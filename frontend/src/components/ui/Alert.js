/** 🔒 Inline feedback. Errors explain what happened and how to fix it. */
import { cn } from '@/lib/formatters';

const TONES = {
  info: { box: 'bg-info-subtle text-info-fg border-info/25', dot: 'bg-info' },
  success: { box: 'bg-success-subtle text-success-fg border-success/25', dot: 'bg-success' },
  warning: { box: 'bg-warning-subtle text-warning-fg border-warning/25', dot: 'bg-warning' },
  danger: { box: 'bg-danger-subtle text-danger-fg border-danger/25', dot: 'bg-danger' },
};

// One glyph per tone, so the meaning never rests on colour alone.
const GLYPHS = {
  info: <path d="M12 11v5M12 7.5v.5" />,
  success: <path d="M7.5 12.5l3 3 6-6.5" />,
  warning: <path d="M12 7v6M12 16.5v.5" />,
  danger: <path d="M8.5 8.5l7 7M15.5 8.5l-7 7" />,
};

export default function Alert({ tone = 'info', title, children, className }) {
  const t = TONES[tone] || TONES.info;
  return (
    <div role="alert" className={cn('flex gap-3 rounded-lg border px-4 py-3 text-body', t.box, className)}>
      <span aria-hidden="true" className={cn('mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full', t.dot)}>
        <svg viewBox="0 0 24 24" className="h-4 w-4 fill-none stroke-white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          {GLYPHS[tone] || GLYPHS.info}
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div className={title ? 'mt-0.5' : undefined}>{children}</div>}
      </div>
    </div>
  );
}
