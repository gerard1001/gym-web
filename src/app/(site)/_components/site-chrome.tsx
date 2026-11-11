import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { site } from '@/lib/site';

export function SiteHeader() {
  const t = useTranslations('site.nav');
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:px-6">
        <Link href="/" aria-label={site.name}>
          <Logo />
        </Link>
        <nav aria-label={t('label')} className="ml-2 hidden items-center gap-1 md:flex">
          <Button asChild variant="ghost" size="sm">
            <Link href="/gyms">{t('findGym')}</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/#for-gyms">{t('forGyms')}</Link>
          </Button>
          <Button asChild variant="ghost" size="sm">
            <Link href="/contact">{t('contact')}</Link>
          </Button>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Button asChild variant="ghost" size="sm" className="md:hidden">
            <Link href="/gyms">{t('findGym')}</Link>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href="/sign-in">{t('signIn')}</Link>
          </Button>
          <Button asChild variant="pop" size="sm" className="hidden sm:inline-flex">
            <Link href="/register">{t('listGym')}</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  const t = useTranslations('site.footer');
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-[2fr_1fr_1fr] sm:px-6">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-sm text-body text-muted-foreground">{t('about')}</p>
        </div>
        <div className="space-y-2 text-body">
          <p className="overline">{t('members')}</p>
          <Link href="/gyms" className="block hover:text-link">
            {t('findGym')}
          </Link>
          <Link href="/gyms?near=me" className="block hover:text-link">
            {t('nearMe')}
          </Link>
        </div>
        <div className="space-y-2 text-body">
          <p className="overline">{t('gyms')}</p>
          <Link href="/register" className="block hover:text-link">
            {t('listGym')}
          </Link>
          <Link href="/sign-in" className="block hover:text-link">
            {t('signIn')}
          </Link>
          <Link href="/contact" className="block hover:text-link">
            {t('contact')}
          </Link>
        </div>
      </div>
      <p className="border-t px-4 py-4 text-center text-caption text-muted-foreground">
        {t('rights', { year: 2026, name: site.name })}
      </p>
    </footer>
  );
}
