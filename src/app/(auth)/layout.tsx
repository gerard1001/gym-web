import { CheckCircle2 } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Logo } from '@/components/brand/logo';
import { ThemeMenu } from '@/components/theme-menu';

/**
 * Sign-in, registration, password and invitation screens: brand panel on large screens,
 * the form alone on phones. Nothing here reads the session, so the shell is static.
 */
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  const t = useTranslations('authLayout');
  return (
    <div className="grid min-h-dvh lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="relative hidden overflow-hidden bg-brand-950 p-10 text-white lg:flex lg:flex-col">
        {/* soft sun glow, a nod to the flag's yellow */}
        <div
          aria-hidden
          className="pointer-events-none absolute -top-40 -right-40 size-[28rem] rounded-full bg-pop-400/25 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-48 -left-32 size-[30rem] rounded-full bg-brand-500/30 blur-3xl"
        />
        <Link href="/" className="relative w-fit">
          <Logo variant="inverse" />
        </Link>
        <div className="relative mt-auto max-w-md space-y-6">
          <h2 className="text-display text-balance">{t('headline')}</h2>
          <p className="text-title font-normal text-white/75">{t('body')}</p>
          <ul className="space-y-3">
            {[t('point1'), t('point2'), t('point3')].map((point) => (
              <li key={point} className="flex items-start gap-3 text-body text-white/90">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-pop-400" />
                {point}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mt-12 w-full max-w-sm rounded-2xl bg-white/[0.07] p-5 ring-1 ring-white/10 backdrop-blur">
          <div className="flex items-center gap-3">
            <span className="grid size-11 place-items-center rounded-full bg-pop-400 font-bold text-brand-950">
              AU
            </span>
            <div>
              <p className="font-bold">Aline Uwase</p>
              <p className="text-caption text-white/70">{t('cardPlan')}</p>
            </div>
            <span className="ml-auto rounded-full bg-success/20 px-2.5 py-1 text-xs font-bold text-[#7ee2a4]">
              {t('cardStatus')}
            </span>
          </div>
        </div>
      </aside>

      <main className="flex flex-col px-4 py-8 sm:px-8">
        <div className="mb-10 flex items-center justify-between gap-2 lg:mb-0">
          <Link href="/" className="w-fit lg:invisible">
            <Logo />
          </Link>
          <ThemeMenu />
        </div>
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center pb-10">{children}</div>
      </main>
    </div>
  );
}
