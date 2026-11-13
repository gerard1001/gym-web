import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';

import { Button } from '@/components/ui/button';
import { getPublicSaasPlans } from '@/features/public/server';

import { PricingPlans } from './pricing-plans';

export const metadata: Metadata = {
  title: 'Pricing',
  description:
    'GymPin plans for gyms in Rwanda: members, payments, check-in and more. Start with a free trial.',
};

export default async function Page() {
  const t = await getTranslations('pricing');
  const plans = ((await getPublicSaasPlans()) ?? []).filter((p) => p.isPublic && p.status === 'ACTIVE');
  // Billing off: no plans are published, so there is no pricing page.
  if (!plans.length) notFound();
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
      <header className="mx-auto max-w-2xl space-y-3 text-center">
        <h1 className="text-display">{t('title')}</h1>
        <p className="text-body text-muted-foreground">{t('subtitle')}</p>
      </header>
      <PricingPlans plans={plans} />
      <div className="space-y-3 text-center">
        <p className="text-body text-muted-foreground">{t('footnote')}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild variant="pop" size="lg">
            <Link href="/register">{t('start')}</Link>
          </Button>
          <Button asChild variant="outline" size="lg">
            <Link href="/contact?topic=GYM_SIGNUP">{t('talk')}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
