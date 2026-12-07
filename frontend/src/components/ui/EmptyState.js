/** 🔒 An empty screen is an invitation to act, not an apology. */
export default function EmptyState({ title, description, action }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line bg-surface-raised px-6 py-10 text-center">
      {/* an unclaimed bay: a dashed pin on a soft green disc */}
      <svg aria-hidden="true" viewBox="0 0 64 64" className="mb-1 h-16 w-16">
        <circle cx="32" cy="32" r="30" className="fill-brand-primary-subtle" />
        <path
          d="M32 17c-7 0-12 5-12 11.5C20 37 32 46 32 46s12-9 12-17.5C44 22 39 17 32 17z"
          className="fill-none stroke-brand-primary"
          strokeWidth="3"
          strokeDasharray="5 4"
          strokeLinecap="round"
        />
        <circle cx="32" cy="29" r="3.5" className="fill-brand-primary" />
      </svg>
      <h3 className="font-display text-h2 text-ink">{title}</h3>
      {description && <p className="max-w-sm text-body text-ink-muted">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}
