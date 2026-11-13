'use client';

import { CircleAlert, Clock, Lock } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { toast } from 'sonner';

import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useCan } from '@/features/auth/queries';
import { useGymPlan } from '@/features/saas/queries';
import { formatDate, formatMoney } from '@/lib/format';
import { onPlanError } from '@/lib/plan-errors';

export const BILLING_HREF = '/settings/billing';
/** Straight to the section that answers the banner: invoices to pay, or plans to choose. */
const toInvoices = { pathname: BILLING_HREF, hash: 'invoices' };
const toPlans = { pathname: BILLING_HREF, hash: 'plans' };
const TRIAL_NOTICE_DAYS = 14;

/**
 * The gym's GymPin plan state at the top of every screen: read-only (unpaid / ended) for everyone,
 * trial and overdue invoices for whoever can pay (settings.manage).
 */
export function PlanBanner() {
  const t = useTranslations('plan.banner');
  const plan = useGymPlan();
  const canManage = useCan('settings.manage');
  // Billing off (no plan), early access or a founding gym: nothing to pay, nothing to say here.
  if (!plan || plan.freeAccess) return null;

  const action = canManage ? (
    <AlertAction>
      <Button asChild size="sm" variant={plan.readOnly ? 'default' : 'outline'}>
        {plan.readOnly || plan.amountDue ? (
          <Link href={toInvoices}>{t('payNow')}</Link>
        ) : (
          <Link href={toPlans}>{t('choosePlan')}</Link>
        )}
      </Button>
    </AlertAction>
  ) : null;

  if (plan.readOnly) {
    return (
      <Alert variant="destructive" className="mb-6">
        <Lock />
        <AlertTitle>{plan.status === 'CANCELLED' ? t('endedTitle') : t('readOnlyTitle')}</AlertTitle>
        <AlertDescription>{canManage ? t('readOnlyBody') : t('readOnlyAskOwner')}</AlertDescription>
        {action}
      </Alert>
    );
  }
  if (!canManage) return null;
  if (plan.status === 'PAST_DUE') {
    return (
      <Alert variant="warning" className="mb-6">
        <CircleAlert />
        <AlertTitle>
          {t('overdueTitle', { amount: formatMoney(plan.amountDue, 'RWF'), date: formatDate(plan.dueOn) })}
        </AlertTitle>
        <AlertDescription>{t('overdueBody')}</AlertDescription>
        {action}
      </Alert>
    );
  }
  // The trial shows on Settings → Billing all along; on every screen only near its end.
  if (plan.status === 'TRIALING' && plan.trialDaysLeft !== null && plan.trialDaysLeft <= TRIAL_NOTICE_DAYS) {
    return (
      <Alert variant="info" className="mb-6">
        <Clock />
        <AlertTitle>{t('trialTitle', { days: plan.trialDaysLeft, plan: plan.plan.name })}</AlertTitle>
        <AlertDescription>{t('trialBody', { date: formatDate(plan.trialEndsAt) })}</AlertDescription>
        {action}
      </Alert>
    );
  }
  if (plan.amountDue > 0 && plan.dueOn) {
    return (
      <Alert variant="info" className="mb-6">
        <Clock />
        <AlertTitle>
          {t('dueTitle', { amount: formatMoney(plan.amountDue, 'RWF'), date: formatDate(plan.dueOn) })}
        </AlertTitle>
        {action}
      </Alert>
    );
  }
  return null;
}

/** 402s from any change: the backend's message plus "Upgrade" / "Pay now" for whoever can act on it. */
export function usePlanErrorToasts() {
  const t = useTranslations('plan.banner');
  const router = useRouter();
  const canManage = useCan('settings.manage');
  useEffect(
    () =>
      onPlanError((err) => {
        const label = err.code === 'GYM_READ_ONLY' ? t('payNow') : t('upgrade');
        toast.error(err.message, {
          id: `plan-${err.code}`,
          description: canManage ? undefined : t('askOwner'),
          action: canManage
            ? {
                label,
                onClick: () =>
                  router.push(`${BILLING_HREF}#${err.code === 'GYM_READ_ONLY' ? 'invoices' : 'plans'}`),
              }
            : undefined,
        });
      }),
    [t, router, canManage],
  );
}
