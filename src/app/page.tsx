import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';

/** Placeholder home until the public site (phase 4). */
export default function HomePage() {
  const t = useTranslations('home');

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-8 px-4 py-16 sm:px-6">
      <Logo />
      <div className="space-y-4">
        <p className="overline">{t('eyebrow')}</p>
        <h1 className="text-h1 text-balance sm:text-display">{t('title')}</h1>
        <p className="text-title font-normal text-muted-foreground">{t('body')}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button asChild size="lg" variant="pop">
          <Link href="/register">{t('register')}</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/sign-in">{t('signIn')}</Link>
        </Button>
        <Button asChild size="lg" variant="ghost">
          <Link href="/ui-kit">{t('uiKit')}</Link>
        </Button>
      </div>
    </main>
  );
}
