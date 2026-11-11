import { cn } from '@/lib/utils';

export function PageIntro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-12 max-w-2xl space-y-3">
      <p className="overline">GymDesk UI kit</p>
      <h1 className="text-h1 sm:text-display">{title}</h1>
      <div className="text-title font-normal text-muted-foreground">{children}</div>
    </div>
  );
}

export function Section({
  id,
  title,
  description,
  children,
  className,
}: {
  id: string;
  title: string;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn('scroll-mt-24 border-t py-12 first-of-type:border-t-0', className)}>
      <div className="mb-6 max-w-2xl space-y-1.5">
        <h2 className="text-h2">
          <a href={`#${id}`} className="hover:underline hover:underline-offset-4">
            {title}
          </a>
        </h2>
        {description ? <p className="text-body text-muted-foreground">{description}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** A labelled group inside a section. */
export function Group({
  label,
  children,
  className,
}: {
  label: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-3', className)}>
      <p className="overline">{label}</p>
      {children}
    </div>
  );
}

/** Jump links at the top of a long page. */
export function Toc({ items }: { items: { id: string; label: string }[] }) {
  return (
    <nav aria-label="On this page" className="-mt-6 mb-6 flex flex-wrap gap-2">
      {items.map((item) => (
        <a
          key={item.id}
          href={`#${item.id}`}
          className="rounded-full border bg-card px-3 py-1 text-caption font-semibold text-muted-foreground transition-colors hover:border-brand-300 hover:text-foreground"
        >
          {item.label}
        </a>
      ))}
    </nav>
  );
}
