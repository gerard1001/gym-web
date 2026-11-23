'use client';

import { LifeBuoy, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { useExitSupport } from '@/features/support/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatTime } from '@/lib/format';
import type { MeResponse } from '@/shared';

/**
 * Always on screen while GymPin support works inside a gym: whose gym, read only or not, when the
 * visit ends, and the way back to the admin console.
 */
export function SupportBanner({ me }: { me: MeResponse }) {
  const t = useTranslations('shell.support');
  const router = useRouter();
  const exit = useExitSupport();
  if (!me.support || !me.tenant) return null;
  const leave = () =>
    exit.mutate(undefined, {
      onSuccess: () => {
        router.replace('/admin');
        router.refresh();
      },
      onError: (e) => toast.error(errorMessage(e)),
    });
  return (
    <div
      role="status"
      className="flex min-h-10 items-center gap-3 bg-foreground px-4 py-1.5 text-background sm:px-6 lg:px-10 print:hidden"
    >
      <LifeBuoy className="size-4 shrink-0" aria-hidden />
      <p className="min-w-0 flex-1 text-[0.8125rem] leading-snug">
        <b className="font-semibold">{t('title', { gym: me.tenant.name })}</b>
        <span className="text-background/70">
          {' · '}
          {me.support.readOnly ? `${t('readOnly')} · ` : ''}
          {t('until', { time: formatTime(me.support.endsAt, me.tenant.timezone) })}
        </span>
      </p>
      <Button
        size="sm"
        variant="outline"
        loading={exit.isPending}
        onClick={leave}
        className="h-8 shrink-0 border-background/30 bg-transparent text-background hover:bg-background/10 hover:text-background"
      >
        <LogOut data-icon="inline-start" /> {t('exit')}
      </Button>
    </div>
  );
}
