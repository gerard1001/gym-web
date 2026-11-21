import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { getTranslations } from 'next-intl/server';

import { Logo } from '@/components/brand/logo';
import { ThemeMenu } from '@/components/theme-menu';
import { Button } from '@/components/ui/button';
import { getPublicSaasPlans } from '@/features/public/server';
import { site } from '@/lib/site';
import { cn } from '@/lib/utils';

import { ScrollHeader } from './scroll-header';
import { SiteMenu } from './site-menu';

/** Public site top bar. `dark` on the home page, where it floats over the hero below it. */
export function SiteHeader({ tone = 'light' }: { tone?: 'light' | 'dark' }) {
  const t = useTranslations('site.nav');
  const dark = tone === 'dark';
  const ghost = dark ? 'text-white/85 hover:bg-white/10 hover:text-white' : undefined;
  const bar = (
    <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
      <Link href="/" aria-label={site.name}>
        <Logo variant={dark ? 'inverse' : 'default'} />
      </Link>
      <nav aria-label={t('label')} className="ml-2 hidden items-center gap-1 md:flex">
        <Button asChild variant="ghost" size="sm" className={ghost}>
          <Link href="/gyms">{t('findGym')}</Link>
        </Button>
        <Button asChild variant="ghost" size="sm" className={ghost}>
          <Link href="/#for-gyms">{t('owners')}</Link>
        </Button>
        <PricingLink className={ghost} label={t('pricing')} />
        <Button asChild variant="ghost" size="sm" className={ghost}>
          <Link href="/contact">{t('contact')}</Link>
        </Button>
      </nav>
      <div className="ml-auto flex items-center gap-2">
        <ThemeMenu className={cn('max-md:hidden', ghost)} />
        <Button
          asChild
          variant="outline"
          size="sm"
          className={
            dark ? 'border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white' : undefined
          }
        >
          <Link href="/sign-in">{t('signIn')}</Link>
        </Button>
        <Button asChild variant="pop" size="sm" className="hidden sm:inline-flex">
          <Link href="/register">{t('listGym')}</Link>
        </Button>
        <MobileMenu className={cn('-mr-2', ghost)} />
      </div>
    </div>
  );
  // home: floats over the hero, solid once scrolled; elsewhere: a normal sticky bar
  return dark ? (
    <ScrollHeader>{bar}</ScrollHeader>
  ) : (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">{bar}</header>
  );
}

/** Only while GymPin shows plans (billing PREVIEW / ON); with billing off the list is empty. */
async function PricingLink({ className, label }: { className?: string; label: string }) {
  const plans = await getPublicSaasPlans();
  if (!plans?.length) return null;
  return (
    <Button asChild variant="ghost" size="sm" className={className}>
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
        { href: '/#for-gyms', label: t('owners'), hint: t('ownersHint') },
        ...(plans?.length
          ? [{ href: '/pricing' as const, label: t('pricing'), hint: t('pricingHint') }]
          : []),
        { href: '/contact', label: t('contact'), hint: t('contactHint') },
      ]}
    />
  );
}
