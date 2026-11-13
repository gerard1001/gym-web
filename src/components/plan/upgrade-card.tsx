'use client';

import { Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useCan } from '@/features/auth/queries';
import { useGymPlan } from '@/features/saas/queries';
import type { SaasFeature } from '@/shared';

import { BILLING_HREF } from './plan-banner';

/** In place of a section the gym's plan leaves out: what it is, and (for managers) where to upgrade. */
export function UpgradeCard({ feature }: { feature: SaasFeature }) {
  const t = useTranslations('plan.upgrade');
  const tf = useTranslations('billing.features');
  const plan = useGymPlan();
  const canManage = useCan('settings.manage');
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Sparkles className="size-5 shrink-0 text-pop" />
        <div className="min-w-0 flex-1">
          <p className="font-semibold">{t('title', { feature: tf(feature), plan: plan?.plan.name ?? '' })}</p>
          <p className="text-caption text-muted-foreground">{canManage ? t('body') : t('askOwner')}</p>
        </div>
        {canManage ? (
          <Button asChild variant="pop" size="sm">
            <Link href={{ pathname: BILLING_HREF, query: { upgrade: feature } }}>{t('cta')}</Link>
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
