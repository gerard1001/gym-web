'use client';

import {
  BadgeCheck,
  Building2,
  CalendarClock,
  ChevronRight,
  CircleCheck,
  Flag,
  Mail,
  Receipt,
  Trash2,
  UserRound,
  Users,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { PageHeader } from '@/components/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/queries';
import { useAdminGyms } from '@/features/gym-lifecycle/queries';
import { useAdminStats } from '@/features/platform-admin/queries';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

import { useAdminCounts } from './_components/admin-shell';
import { GymState } from './gyms/gym-lifecycle';

/** The admin's start page: what is waiting for them, then how GymPin is doing. */
export function AdminOverview() {
  const t = useTranslations('admin.overview');
  const { data: me } = useMe();
  const counts = useAdminCounts();
  const planned = useAdminGyms('planned');
  const deleting = useAdminGyms('deleting');
  const gyms = useAdminGyms('all');
  const { data: stats } = useAdminStats();

  const todo = [
    { key: 'listings', count: counts.listings, href: '/admin/listings', icon: BadgeCheck },
    { key: 'payments', count: counts.billing, href: '/admin/billing', icon: Receipt },
    { key: 'reports', count: counts.posts, href: '/admin/posts', icon: Flag },
    { key: 'messages', count: counts.messages, href: '/admin/messages', icon: Mail },
    { key: 'planned', count: planned.data?.length, href: '/admin/gyms?status=planned', icon: CalendarClock },
    { key: 'deleting', count: deleting.data?.length, href: '/admin/gyms?status=deleting', icon: Trash2 },
  ] as const;
  const waiting = todo.filter((i) => i.count);

  return (
    <div className="space-y-8">
      <PageHeader
        title={t('title', { name: me?.user.fullName.split(' ')[0] ?? '' })}
        description={t('subtitle')}
      />

      <section className="space-y-3" aria-labelledby="admin-todo">
        <h2 id="admin-todo" className="text-title">
          {t('todoTitle')}
        </h2>
        {waiting.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {waiting.map(({ key, count, href, icon: Icon }) => (
              <Link
                key={key}
                href={href}
                className="group flex items-center gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/8 transition hover:ring-brand-300 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-warning-soft text-warning-soft-foreground">
                  <Icon className="size-5" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-h3 leading-none tabular-nums">{count}</span>
                  <span className="text-caption font-semibold text-muted-foreground">
                    {t(`todo.${key}`, { count: count ?? 0 })}
                  </span>
                </span>
                <ChevronRight className="size-5 text-muted-foreground transition group-hover:translate-x-0.5" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-3 rounded-2xl bg-success-soft p-4 text-success-soft-foreground">
            <CircleCheck className="size-5 shrink-0" />
            <p className="font-semibold">{t('allClear')}</p>
          </div>
        )}
      </section>

      <section className="space-y-3" aria-labelledby="admin-numbers">
        <h2 id="admin-numbers" className="text-title">
          {t('numbersTitle')}
        </h2>
        {!stats ? (
          <Skeleton className="h-28 rounded-2xl" />
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
            <Stat icon={Building2} label={t('stats.active')} value={stats.gyms.ACTIVE ?? 0} />
            <Stat
              icon={Building2}
              label={t('stats.stopped')}
              value={(stats.gyms.SUSPENDED ?? 0) + (stats.gyms.DEACTIVATED ?? 0)}
              muted
            />
            <Stat icon={CalendarClock} label={t('stats.newGyms')} value={stats.newGymsLast30Days} />
            <Stat icon={Users} label={t('stats.members')} value={stats.members} />
            <Stat icon={UserRound} label={t('stats.staff')} value={stats.staff} />
            <Stat icon={Wallet} label={t('stats.payments')} value={stats.paymentsLast30Days} />
          </div>
        )}
      </section>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <CardTitle>{t('recentTitle')}</CardTitle>
          <Link href="/admin/gyms" className="text-caption font-semibold text-link">
            {t('allGyms')}
          </Link>
        </CardHeader>
        <CardContent>
          {!gyms.data ? (
            <Skeleton className="h-40 rounded-xl" />
          ) : (
            <ul className="divide-y">
              {gyms.data
                .filter((g) => !g.deletedAt)
                .slice(0, 6)
                .map((g) => (
                  <li key={g.id} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{g.name}</p>
                      <p className="truncate text-caption text-muted-foreground">
                        {t('joined', { date: formatDate(g.createdAt) })}
                        {g.owner ? ` · ${g.owner.fullName}` : ''} ·{' '}
                        {t('memberCount', { count: g.counts.members })}
                      </p>
                    </div>
                    <GymState gym={g} />
                  </li>
                ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({
  icon: Icon,
  label,
  value,
  muted = false,
}: {
  icon: typeof Users;
  label: string;
  value: number;
  muted?: boolean;
}) {
  return (
    <div className="space-y-2 rounded-2xl bg-card p-4 ring-1 ring-foreground/8">
      <Icon className={cn('size-4', muted ? 'text-muted-foreground' : 'text-link')} />
      <p className="text-h2 leading-none tabular-nums">{value.toLocaleString('en')}</p>
      <p className="text-caption font-semibold text-muted-foreground">{label}</p>
    </div>
  );
}
