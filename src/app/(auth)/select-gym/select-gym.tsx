'use client';

import { Building2, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { useLogout, useMe, useSwitchGym } from '@/features/auth/queries';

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
        title={t('none')}
        subtitle={me.data?.user.isPlatformAdmin ? t('admin') : t('noneBody')}
      >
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
      {signOut}
    </AuthCard>
  );
}
