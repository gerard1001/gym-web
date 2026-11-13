'use client';

import { ChevronRight, CreditCard } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Card } from '@/components/ui/card';
import { useGymPlan } from '@/features/saas/queries';

import { SaasStatusBadge } from '@/components/plan/plan-parts';

/** Settings → the gym's GymPin plan and invoices. */
export function BillingLinkCard() {
  const t = useTranslations('billing');
  const plan = useGymPlan();
  return (
    <Card className="py-0">
      <Link href="/settings/billing" className="flex items-center gap-3 p-4 hover:bg-muted/50">
        <CreditCard className="size-5 shrink-0 text-muted-foreground" />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {t('title')}
            {plan ? <SaasStatusBadge status={plan.status} /> : null}
          </p>
          <p className="text-caption text-muted-foreground">{plan ? plan.plan.name : t('subtitle')}</p>
        </div>
        <ChevronRight className="size-4 text-muted-foreground" />
      </Link>
    </Card>
  );
}
