'use client';

import { Check, CircleAlert, CircleCheck, Clock, Lock, X } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  SAAS_FEATURES,
  SAAS_LIMITS,
  type SaasInterval,
  type SaasInvoiceInfo,
  type SaasPlanInfo,
  type SaasStatus,
} from '@/shared';

/** GymPin plan pieces shared by billing, the pricing page and platform admin. Prices are RWF. */
const RWF = 'RWF';

export function SaasStatusBadge({ status }: { status: SaasStatus }) {
  const t = useTranslations('billing.status');
  const map = {
    TRIALING: ['info', Clock],
    ACTIVE: ['success', CircleCheck],
    PAST_DUE: ['warning', CircleAlert],
    SUSPENDED: ['destructive', Lock],
    CANCELLED: ['neutral', X],
  } as const;
  const [variant, Icon] = map[status];
  return (
    <Badge variant={variant}>
      <Icon data-icon="inline-start" /> {t(status)}
    </Badge>
  );
}

export function PlanPrice({ plan, interval }: { plan: SaasPlanInfo; interval: SaasInterval }) {
  const t = useTranslations('billing');
  const yearly = interval === 'YEAR';
  const saving = plan.monthlyPrice * 12 - plan.annualPrice;
  return (
    <div>
      <p className="text-h2 tabular-nums">
        {formatMoney(yearly ? plan.annualPrice : plan.monthlyPrice, RWF)}
        <span className="text-body font-normal text-muted-foreground">
          {' '}
          {yearly ? t('slashYear') : t('slashMonth')}
        </span>
      </p>
      {yearly && saving > 0 ? (
        <p className="text-caption font-semibold text-success-soft-foreground">
          {t('save', { amount: formatMoney(saving, RWF) })}
        </p>
      ) : null}
    </div>
  );
}

export function PlanSpecs({ plan }: { plan: SaasPlanInfo }) {
  const t = useTranslations('billing');
  return (
    <ul className="space-y-1.5 text-caption">
      {SAAS_LIMITS.map((l) => (
        <li key={l} className="flex items-center gap-2">
          <Check className="size-3.5 shrink-0 text-success" />
          {plan.limits[l] === null
            ? t(`limitUnlimited.${l}`)
            : t(`limitMax.${l}`, { max: plan.limits[l] ?? 0 })}
        </li>
      ))}
      {SAAS_FEATURES.map((f) => {
        const has = plan.features.includes(f);
        return (
          <li key={f} className={cn('flex items-center gap-2', !has && 'text-muted-foreground line-through')}>
            {has ? (
              <Check className="size-3.5 shrink-0 text-success" />
            ) : (
              <X className="size-3.5 shrink-0" aria-label={t('notIncluded')} />
            )}
            {t(`features.${f}`)}
          </li>
        );
      })}
    </ul>
  );
}

export function InvoiceBadge({ invoice }: { invoice: Pick<SaasInvoiceInfo, 'status' | 'overdue'> }) {
  const t = useTranslations('billing.invoiceStatus');
  if (invoice.status === 'PAID')
    return (
      <Badge variant="success">
        <CircleCheck data-icon="inline-start" /> {t('PAID')}
      </Badge>
    );
  if (invoice.status === 'VOID')
    return (
      <Badge variant="neutral">
        <X data-icon="inline-start" /> {t('VOID')}
      </Badge>
    );
  return invoice.overdue ? (
    <Badge variant="destructive">
      <CircleAlert data-icon="inline-start" /> {t('OVERDUE')}
    </Badge>
  ) : (
    <Badge variant="warning">
      <Clock data-icon="inline-start" /> {t('OPEN')}
    </Badge>
  );
}
