import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';

/** An amount in minor units, with tabular digits so columns of numbers line up. */
export function Money({
  amount,
  currency = 'RWF',
  className,
}: {
  amount: number;
  currency?: string;
  className?: string;
}) {
  return <span className={cn('tabular-nums', className)}>{formatMoney(amount, currency)}</span>;
}
