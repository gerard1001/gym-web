import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { getPublicSaasPlans } from '@/features/public/server';
import { site } from '@/lib/site';

import { LocationButton } from './location-button';
import { SiteMenu } from './site-menu';

/**
 * Public site top bar: the logo, where lists are sorted from (the visitor's location), the few
 * pages that matter, and the two doors in (sign in, list a gym).
 */
export function SiteHeader() {
  const t = useTranslations('site.nav');
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:gap-5 sm:px-6">
        <Link href="/" aria-label={site.name} className="shrink-0">
          <Logo />
        </Link>
        <LocationButton className="max-md:hidden" />
        <nav aria-label={t('label')} className="hidden items-center gap-1 lg:flex">
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
            <Link href="/gyms">{t('findGym')}</Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
            <Link href="/map">{t('map')}</Link>
          </Button>
          <Button asChild variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
            <Link href="/#for-gyms">{t('owners')}</Link>
          </Button>
          <PricingLink label={t('pricing')} />
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/sign-in">{t('signIn')}</Link>
          </Button>
          <Button asChild variant="ink" size="sm" className="hidden sm:inline-flex">
            <Link href="/register">{t('listGym')}</Link>
          </Button>
          <MobileMenu className="-mr-2 lg:hidden" />
        </div>
      </div>
    </header>
  );
}

/** Only while GymPin shows plans (billing PREVIEW / ON); with billing off the list is empty. */
async function PricingLink({ label }: { label: string }) {
  const plans = await getPublicSaasPlans();
  if (!plans?.length) return null;
  return (
    <Button asChild variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
      <Link href="/pricing">{label}</Link>
    </Button>
  );
}

/** The phone menu (☰): every page of the site with a one-line hint. */
async function MobileMenu({ className }: { className?: string }) {
  const [t, plans] = await Promise.all([getTranslations('site.nav'), getPublicSaasPlans()]);
  return (
    <SiteMenu
      className={className}
      labels={{
        open: t('menu'),
        close: t('closeMenu'),
        title: t('label'),
        hint: t('menuHint'),
        signIn: t('signIn'),
        listGym: t('listGym'),
      }}
      items={[
        { href: '/gyms', label: t('findGym'), hint: t('findGymHint') },
        { href: '/gyms?near=me', label: t('nearMe'), hint: t('nearMeHint') },
        { href: '/map', label: t('map'), hint: t('mapHint') },
        { href: '/#for-gyms', label: t('owners'), hint: t('ownersHint') },
        ...(plans?.length
          ? [{ href: '/pricing' as const, label: t('pricing'), hint: t('pricingHint') }]
          : []),
        { href: '/contact', label: t('contact'), hint: t('contactHint') },
      ]}
    />
  );
}
