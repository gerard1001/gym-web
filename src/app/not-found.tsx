import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';

export default function NotFound() {
  const t = useTranslations('common.notFound');
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-display text-brand-700 dark:text-pop-400">404</p>
      <h1 className="text-h2">{t('title')}</h1>
      <p className="text-muted-foreground">{t('body')}</p>
      <Button asChild variant="outline">
        <Link href="/">{t('back')}</Link>
      </Button>
    </main>
  );
}
