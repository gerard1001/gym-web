'use client';

import { Banknote, CreditCard, Landmark, MoreHorizontal, Smartphone } from 'lucide-react';

import { cn } from '@/lib/utils';
import { PAYMENT_METHODS, PAYMENT_METHOD_LABELS, type PaymentMethod } from '@/shared';

const ICONS: Record<PaymentMethod, React.ComponentType<{ className?: string }>> = {
  CASH: Banknote,
  MTN_MOMO: Smartphone,
  AIRTEL_MONEY: Smartphone,
  BANK_TRANSFER: Landmark,
  CARD: CreditCard,
  OTHER: MoreHorizontal,
};

/** Big tappable method buttons: the desk picks one many times a day. */
export function PaymentMethodPicker({
  value,
  onChange,
  id,
}: {
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  id?: string;
}) {
  return (
    <div id={id} role="radiogroup" className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {PAYMENT_METHODS.map((m) => {
        const Icon = ICONS[m];
        const selected = value === m;
        return (
          <button
            key={m}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(m)}
            className={cn(
              'flex h-12 items-center gap-2 rounded-lg border px-3 text-left text-sm font-semibold transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
              selected
                ? 'border-primary bg-accent text-accent-foreground ring-1 ring-primary'
                : 'bg-card hover:border-brand-300',
            )}
          >
            <Icon className="size-4 shrink-0" />
            <span className="truncate">{PAYMENT_METHOD_LABELS[m]}</span>
          </button>
        );
      })}
    </div>
  );
}
