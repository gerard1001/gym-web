export { FormError } from '@/components/form-error';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/** Title + subtitle + content for every auth screen. */
export function AuthCard({
  title,
  subtitle,
  children,
  footer,
  icon,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('w-full space-y-8', className)}>
      <div className="space-y-2">
        {icon ? <div className="mb-4">{icon}</div> : null}
        <h1 className="text-h1">{title}</h1>
        {subtitle ? <p className="text-body text-muted-foreground">{subtitle}</p> : null}
      </div>
      {children}
      {footer ? <div className="text-center text-body text-muted-foreground">{footer}</div> : null}
    </div>
  );
}

/** Round icon badge above an auth title (success, error, mail...). */
export function AuthIcon({
  children,
  tone = 'brand',
}: {
  children: React.ReactNode;
  tone?: 'brand' | 'success' | 'destructive';
}) {
  const tones = {
    brand: 'bg-accent text-accent-foreground',
    success: 'bg-success-soft text-success-soft-foreground',
    destructive: 'bg-destructive-soft text-destructive-soft-foreground',
  };
  return (
    <span className={cn('grid size-14 place-items-center rounded-2xl [&_svg]:size-7', tones[tone])}>
      {children}
    </span>
  );
}

export function AuthCardSkeleton() {
  return (
    <div className="w-full space-y-8">
      <div className="space-y-3">
        <Skeleton className="h-9 w-2/3" />
        <Skeleton className="h-4 w-full" />
      </div>
      <div className="space-y-5">
        <Skeleton className="h-control w-full rounded-lg" />
        <Skeleton className="h-control w-full rounded-lg" />
        <Skeleton className="h-12 w-full rounded-lg" />
      </div>
    </div>
  );
}
