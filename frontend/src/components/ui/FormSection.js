/**
 * One numbered part of a long form: a step number, a heading that says what
 * the part is for, and its fields. Numbers are used because the parts are
 * filled in order.
 *   <FormSection step={1} title="Your account" description="...">…fields…</FormSection>
 */
import { cn } from '@/lib/formatters';

export default function FormSection({ step, title, description, children, className }) {
  return (
    <fieldset className={cn('min-w-0 border-t border-line pt-6 first:border-t-0 first:pt-0', className)}>
      <legend className="sr-only">{title}</legend>
      <div className="flex items-start gap-3">
        {step !== undefined && (
          <span
            aria-hidden="true"
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-primary font-display text-h3 font-bold text-white"
          >
            {step}
          </span>
        )}
        <div className="min-w-0">
          <p className="font-display text-h2 text-ink" aria-hidden="true">
            {title}
          </p>
          {description && <p className="mt-0.5 text-caption text-ink-muted">{description}</p>}
        </div>
      </div>
      <div className="mt-5 flex flex-col gap-4">{children}</div>
    </fieldset>
  );
}
