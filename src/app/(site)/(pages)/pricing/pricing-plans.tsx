'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { cn } from '@/lib/utils';
import type { SaasInterval, SaasPlanInfo } from '@/shared';

import { PlanPrice, PlanSpecs } from '@/components/plan/plan-parts';

/** Public plan cards with a monthly / yearly switch. The middle plan is the one we suggest. */
export function PricingPlans({ plans }: { plans: SaasPlanInfo[] }) {
  const t = useTranslations('billing');
  const tp = useTranslations('pricing');
  const [interval, setInterval] = useState<SaasInterval>('MONTH');
  const featured = plans.length >= 3 ? plans[1]!.id : null;
  return (
    <div className="space-y-6">
      <div className="flex justify-center">
        <ToggleGroup
          type="single"
          variant="outline"
          value={interval}
          onValueChange={(v) => v && setInterval(v as SaasInterval)}
        >
          <ToggleGroupItem value="MONTH" className="px-4">
            {t('interval.MONTH')}
          </ToggleGroupItem>
          <ToggleGroupItem value="YEAR" className="px-4">
            {t('interval.YEAR')}
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {plans.map((p) => (
          <div
            key={p.id}
            className={cn(
              'flex flex-col gap-4 rounded-2xl bg-card p-6 ring-1 ring-border',
              p.id === featured && 'ring-2 ring-pop',
            )}
          >
            <div>
              <p className="flex items-center gap-2 text-h3">
                {p.name}
                {p.id === featured ? (
                  <span className="rounded-full bg-pop px-2 py-0.5 text-caption font-bold text-pop-foreground">
                    {tp('popular')}
                  </span>
                ) : null}
              </p>
              {p.description ? <p className="text-caption text-muted-foreground">{p.description}</p> : null}
            </div>
            <PlanPrice plan={p} interval={interval} />
            <PlanSpecs plan={p} />
          </div>
        ))}
      </div>
    </div>
  );
}
