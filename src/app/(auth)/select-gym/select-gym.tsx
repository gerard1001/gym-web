'use client';

import { Archive, Building2, ChevronRight, CirclePause } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useLogout, useMe, useSwitchGym } from '@/features/auth/queries';
import { formatDate } from '@/lib/format';
import type { MeResponse } from '@/shared';

import { AuthCard, AuthCardSkeleton, AuthIcon, FormError } from '../_components/auth-card';

/** For sessions without a gym: staff of several gyms, or a platform admin. */
export function SelectGym() {
  const t = useTranslations('selectGym');
  const tc = useTranslations('common');
  const tr = useTranslations('roles');
  const router = useRouter();
  const me = useMe();
  const switchGym = useSwitchGym();
  const logout = useLogout();

  if (me.isPending) return <AuthCardSkeleton />;
  const gyms = me.data?.gyms ?? [];
  const unavailable = me.data?.unavailableGyms ?? [];

  const signOut = (
    <Button
      variant="ghost"
      className="w-full"
      loading={logout.isPending}
      onClick={() =>
        logout.mutate(undefined, {
          onSettled: () => {
            router.replace('/sign-in');
            router.refresh();
          },
        })
      }
    >
      {tc('signOut')}
    </Button>
  );

  if (gyms.length === 0) {
    return (
      <AuthCard
        icon={
          <AuthIcon>
            <Building2 />
          </AuthIcon>
        }
        title={unavailable.length ? t('stoppedTitle', { count: unavailable.length }) : t('none')}
        subtitle={
          me.data?.user.isPlatformAdmin ? t('admin') : unavailable.length ? t('stoppedBody') : t('noneBody')
        }
      >
        <UnavailableGyms gyms={unavailable} />
        {me.data?.user.isPlatformAdmin ? (
          <Button asChild size="lg" className="w-full">
            <Link href="/admin/billing">{t('openAdmin')}</Link>
          </Button>
        ) : null}
        {signOut}
      </AuthCard>
    );
  }

  return (
    <AuthCard title={t('title')} subtitle={t('subtitle')}>
      {me.data?.user.isPlatformAdmin ? (
        <Button asChild variant="outline" className="mb-3 w-full">
          <Link href="/admin/billing">{t('openAdmin')}</Link>
        </Button>
      ) : null}
      <ul className="space-y-2">
        {gyms.map((gym) => {
          const busy = switchGym.isPending && switchGym.variables === gym.id;
          return (
            <li key={gym.id}>
              <button
                type="button"
                disabled={switchGym.isPending}
                onClick={() =>
                  switchGym.mutate(gym.id, {
                    onSuccess: () => {
                      router.replace('/dashboard');
                      router.refresh();
                    },
                  })
                }
                className="flex w-full items-center gap-3 rounded-2xl bg-card p-4 text-left ring-1 ring-foreground/8 transition hover:ring-brand-300 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none disabled:opacity-60"
              >
                <span className="grid size-11 place-items-center rounded-xl bg-accent text-accent-foreground">
                  <Building2 className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{gym.name}</span>
                  <span className="text-caption text-muted-foreground">{tr(gym.role)}</span>
                </span>
                {busy ? <Spinner /> : <ChevronRight className="size-5 text-muted-foreground" />}
              </button>
            </li>
          );
        })}
      </ul>
      <FormError message={switchGym.error?.message} />
      {unavailable.length ? (
        <div className="mt-4 space-y-2">
          <p className="text-caption font-semibold text-muted-foreground">{t('stoppedOthers')}</p>
          <UnavailableGyms gyms={unavailable} />
        </div>
      ) : null}
      {signOut}
    </AuthCard>
  );
}

/** Gyms GymPin stopped or archived: which, since when and why (staff can't open them). */
function UnavailableGyms({ gyms }: { gyms: MeResponse['unavailableGyms'] }) {
  const t = useTranslations('selectGym');
  if (!gyms.length) return null;
  return (
    <ul className="mb-3 space-y-2">
      {gyms.map((g) => (
        <li key={g.id} className="flex gap-3 rounded-2xl bg-muted/60 p-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-warning-soft text-warning-soft-foreground">
            {g.status === 'SUSPENDED' ? <CirclePause className="size-5" /> : <Archive className="size-5" />}
          </span>
          <span className="min-w-0 flex-1 space-y-0.5">
            <span className="block truncate font-bold">{g.name}</span>
            <span className="block text-caption font-semibold">
              {t(g.status === 'SUSPENDED' ? 'stopped' : 'archived')}
              {g.since ? ` · ${formatDate(g.since)}` : ''}
            </span>
            {g.reason ? <span className="block text-caption text-muted-foreground">{g.reason}</span> : null}
          </span>
        </li>
      ))}
    </ul>
  );
}
