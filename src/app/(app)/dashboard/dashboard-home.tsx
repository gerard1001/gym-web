'use client';

import {
  ArrowRight,
  CalendarClock,
  ChevronDown,
  CircleCheck,
  ImageIcon,
  MailCheck,
  MapPin,
  Phone,
  Tags,
  TrendingUp,
  UserPlus,
  Users,
  UserX,
  Wallet,
  ListTodo,
  Wrench,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { FinanceSection } from '@/components/finance-charts';
import { InGymNow } from '@/components/in-gym-now';
import { WAVE_TONES, WaveBackdrop, type WaveTone } from '@/components/wave-surface';
import { MemberAvatar } from '@/components/member-avatar';
import { Money } from '@/components/money';
import { PageHeader } from '@/components/page-header';
import { ComingSoonBadge, MembershipStatusBadge, PaymentRecordBadge } from '@/components/status-badge';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan, useMe, useRequestEmailVerification } from '@/features/auth/queries';
import type { DashboardPeriod } from '@/features/dashboard/api';
import { useDashboard } from '@/features/dashboard/queries';
import { useDeviceSetting } from '@/hooks/use-device-setting';

import { RenewalsWeekCard } from './renewals-week-card';
import { useTenantSettings } from '@/features/tenant/queries';
import { formatDate, formatDateTime, formatMoney, formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  type DashboardMember,
  type DashboardOps,
  type DashboardResponse,
  type MeResponse,
  PAYMENT_METHOD_LABELS,
  addDays,
  todayInTimezone,
} from '@/shared';

type PeriodKey = 'month' | 'lastMonth' | 'year';

function periodFor(key: PeriodKey, today: string): DashboardPeriod {
  if (key === 'month') return {}; // the backend's default: this month to today
  if (key === 'year') return { from: `${today.slice(0, 4)}-01-01`, to: today };
  const firstOfMonth = `${today.slice(0, 8)}01`;
  const lastOfPrevious = addDays(firstOfMonth, -1);
  return { from: `${lastOfPrevious.slice(0, 8)}01`, to: lastOfPrevious };
}

export function DashboardHome() {
  const t = useTranslations('dashboard');
  const tr = useTranslations('roles');
  const { data: me } = useMe();
  const [periodKey, setPeriodKey] = useState<PeriodKey>('month');
  const canSeeMembers = useCan('members.view');
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const { data, isPending, isFetching } = useDashboard(periodFor(periodKey, todayInTimezone(timezone)));
  if (!me?.tenant) return null;

  const firstName = me.user.fullName.split(' ')[0] ?? me.user.fullName;
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: timezone }).format(
      new Date(),
    ),
  );
  const greeting =
    hour < 12 ? 'greetingMorning' : hour < 17 ? 'greetingAfternoon' : ('greetingEvening' as const);

  return (
    <div className="space-y-6">
      <PageHeader
        title={<span suppressHydrationWarning>{t(greeting, { name: firstName })}</span>}
        description={t('subtitle', { gym: me.tenant.name, role: me.role ? tr(me.role) : '' })}
        actions={
          data?.finance ? (
            <ToggleGroup
              type="single"
              variant="outline"
              value={periodKey}
              onValueChange={(v) => v && setPeriodKey(v as PeriodKey)}
            >
              {(['month', 'lastMonth', 'year'] as const).map((k) => (
                <ToggleGroupItem key={k} value={k} className="px-3">
                  {t(`periods.${k}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          ) : null
        }
      />

      {isPending || !data ? (
        <DashboardSkeleton />
      ) : (
        <div className={cn('space-y-6 transition-opacity', isFetching && 'opacity-80')}>
          <SetupChecklist me={me} setup={data.setup} />
          <Kpis data={data} />
          {canSeeMembers ? (
            <div className="grid items-start gap-4 lg:grid-cols-2">
              <InGymNow compact />
              <RenewalsWeekCard today={todayInTimezone(timezone)} currency={me.tenant.currency} />
            </div>
          ) : null}
          <TasksAlert tasks={data.tasks} />
          {data.equipment ? <EquipmentAlert equipment={data.equipment} /> : null}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <ExpiringCard data={data} />
            {data.ops ? <OwingCard ops={data.ops} /> : <RecentMembersCard members={data.recentMembers} />}
          </div>
          {data.ops ? <TodayPaymentsCard ops={data.ops} timezone={timezone} /> : null}
          {data.finance ? <FinanceSection finance={data.finance} /> : null}
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {data.ops ? <RecentMembersCard members={data.recentMembers} /> : null}
            {data.promotions.length ? <PromotionsCard promotions={data.promotions} /> : null}
          </div>
        </div>
      )}
    </div>
  );
}

/* ─── My tasks ────────────────────────────────────────────────────────────── */

/** The viewer's own tasks; only when something is overdue or due today. */
function TasksAlert({ tasks: x }: { tasks: DashboardResponse['tasks'] }) {
  const t = useTranslations('dashboard.tasks');
  if (!x.overdue && !x.dueToday) return null;
  return (
    <Alert variant={x.overdue ? 'destructive' : 'info'}>
      <ListTodo />
      <AlertTitle>{t('title', { count: x.open })}</AlertTitle>
      <AlertDescription>
        {[
          x.overdue ? t('overdue', { count: x.overdue }) : null,
          x.dueToday ? t('today', { count: x.dueToday }) : null,
        ]
          .filter(Boolean)
          .join(' · ')}
      </AlertDescription>
      <AlertAction>
        <Button asChild size="sm" variant="outline">
          <Link href={x.overdue ? '/tasks?due=overdue' : '/tasks?due=today'}>{t('open')}</Link>
        </Button>
      </AlertAction>
    </Alert>
  );
}

/* ─── Equipment ───────────────────────────────────────────────────────────── */

/** Only shows when something needs attention: machines down, repairs open, service due. */
function EquipmentAlert({ equipment: e }: { equipment: NonNullable<DashboardResponse['equipment']> }) {
  const t = useTranslations('dashboard.equipment');
  if (!e.outOfOrder && !e.openRepairs && !e.serviceDue) return null;
  const parts = [
    e.outOfOrder ? t('outOfOrder', { count: e.outOfOrder }) : null,
    e.openRepairs ? t('openRepairs', { count: e.openRepairs }) : null,
    e.serviceDue ? t('serviceDue', { count: e.serviceDue }) : null,
  ].filter(Boolean);
  return (
    <Alert variant={e.outOfOrder ? 'destructive' : 'warning'}>
      <Wrench />
      <AlertTitle>{t('title')}</AlertTitle>
      <AlertDescription>{parts.join(' · ')}</AlertDescription>
      <AlertAction>
        <Button asChild size="sm" variant="outline">
          <Link href={e.outOfOrder || e.openRepairs ? '/equipment?view=maintenance' : '/equipment?due=true'}>
            {t('open')}
          </Link>
        </Button>
      </AlertAction>
    </Alert>
  );
}

/* ─── Setup ───────────────────────────────────────────────────────────────── */

function SetupChecklist({ me, setup }: { me: MeResponse; setup: DashboardResponse['setup'] }) {
  const t = useTranslations('dashboard');
  const canManage = me.permissions.includes('settings.manage');
  const canPlans = me.permissions.includes('plans.manage');
  const canCreate = me.permissions.includes('members.create');
  const canInvite = me.permissions.includes('staff.manage');
  const settings = useTenantSettings();
  const verify = useRequestEmailVerification();
  const located = settings.data ? settings.data.latitude !== null : true;
  const verified = !!me.user.emailVerifiedAt;
  const [folded, setFolded] = useDeviceSetting(`dashboard.setup.${me.tenant?.id ?? ''}`);
  const collapsed = folded === 'collapsed';

  const steps = [
    canPlans && {
      icon: Tags,
      title: t('setupPlans'),
      body: t('setupPlansBody'),
      done: setup.hasPlans,
      href: '/plans' as const,
    },
    canCreate && {
      icon: UserPlus,
      title: t('setupMembers'),
      body: t('setupMembersBody'),
      done: setup.hasMembers,
      href: '/members/new' as const,
    },
    canManage && {
      icon: MapPin,
      title: t('setupLocation'),
      body: t('setupLocationBody'),
      done: located,
      href: '/onboarding' as const,
    },
    canManage && {
      icon: ImageIcon,
      title: t('setupLogo'),
      body: t('setupLogoBody'),
      done: setup.hasLogo,
      href: '/settings' as const,
    },
    canInvite && {
      icon: UserPlus,
      title: t('setupInvite'),
      body: t('setupInviteBody'),
      done: setup.hasStaff,
      href: '/staff' as const,
    },
    {
      icon: MailCheck,
      title: t('setupVerify'),
      body: t('setupVerifyBody'),
      done: verified,
      action: (
        <Button
          size="sm"
          variant="outline"
          loading={verify.isPending}
          disabled={verify.isSuccess}
          onClick={() => verify.mutate()}
        >
          {verify.isSuccess ? t('linkSent') : t('sendLink')}
        </Button>
      ),
    },
  ].filter((s): s is Exclude<typeof s, false> => !!s);

  if (steps.every((s) => s.done)) return null;
  const doneCount = steps.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);

  return (
    <Card>
      {/* the whole header folds the list away (remembered on this device); it never disappears
          until every step is done */}
      <button
        type="button"
        aria-expanded={!collapsed}
        onClick={() => setFolded(collapsed ? '' : 'collapsed')}
        className="flex w-full items-center gap-3 px-(--card-spacing) text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-title font-bold">{t('setupTitle')}</span>
          {collapsed && next ? (
            <span className="block truncate text-caption text-muted-foreground">
              {t('setupNext', { step: next.title })}
            </span>
          ) : null}
        </span>
        <span className="flex shrink-0 items-center gap-2 text-caption text-muted-foreground tabular-nums">
          <span className="relative h-1.5 w-12 overflow-hidden rounded-full bg-muted" aria-hidden>
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-success"
              style={{ width: `${(doneCount / steps.length) * 100}%` }}
            />
          </span>
          {doneCount}/{steps.length}
          <ChevronDown className={cn('size-4 transition-transform', !collapsed && 'rotate-180')} />
          <span className="sr-only">{collapsed ? t('setupShow') : t('setupHide')}</span>
        </span>
      </button>
      {collapsed ? null : (
        <CardContent>
          <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {steps.map((s) => {
              const Icon = s.icon;
              return (
                <li
                  key={s.title}
                  className="flex min-w-0 items-center gap-3 border-b py-3 last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0"
                >
                  <span
                    className={cn(
                      'grid size-9 shrink-0 place-items-center rounded-xl',
                      s.done
                        ? 'bg-success-soft text-success-soft-foreground'
                        : 'bg-accent text-accent-foreground',
                    )}
                  >
                    {s.done ? <CircleCheck className="size-4.5" /> : <Icon className="size-4.5" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn('font-bold', s.done && 'text-muted-foreground line-through decoration-2')}
                    >
                      {s.title}
                    </p>
                    <p className="truncate text-caption text-muted-foreground">{s.body}</p>
                  </div>
                  {s.done ? null : 'soon' in s && s.soon ? (
                    <ComingSoonBadge />
                  ) : 'href' in s && s.href ? (
                    <Button asChild size="sm">
                      <Link href={s.href}>{t('start')}</Link>
                    </Button>
                  ) : 'action' in s ? (
                    s.action
                  ) : null}
                </li>
              );
            })}
          </ul>
        </CardContent>
      )}
    </Card>
  );
}

/* ─── Headline numbers ────────────────────────────────────────────────────── */

function Kpis({ data }: { data: DashboardResponse }) {
  const t = useTranslations('dashboard');
  const { counts, ops, finance } = data;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Kpi
        icon={Users}
        tone="info"
        label={t('kpi.active')}
        value={counts.active}
        sub={t('kpi.activeOf', { total: counts.total })}
        href="/members?filter=active"
      />
      <Kpi
        icon={CalendarClock}
        tone="warning"
        label={t('kpi.expiring')}
        value={counts.expiring}
        href="/members?filter=expiring"
      />
      {ops ? (
        <Kpi
          icon={Wallet}
          tone="destructive"
          label={t('kpi.outstanding')}
          value={<Money amount={ops.outstanding.total} currency={ops.currency} />}
          sub={t('kpi.outstandingMembers', { count: ops.outstanding.members })}
          href="/members?filter=unpaid"
        />
      ) : (
        <Kpi
          icon={UserX}
          tone="neutral"
          label={t('kpi.expired')}
          value={counts.expired}
          href="/members?filter=expired"
        />
      )}
      {finance ? (
        <Kpi
          icon={TrendingUp}
          tone="success"
          label={t('kpi.revenue')}
          value={<Money amount={finance.revenue.net} currency={finance.currency} />}
          sub={
            finance.expenses.count
              ? t('kpi.profitSub', {
                  profit: formatMoney(finance.profit, finance.currency),
                  expenses: formatMoney(finance.expenses.paid, finance.currency),
                })
              : t('kpi.revenueSub', {
                  received: formatMoney(finance.revenue.received, finance.currency),
                  refunded: formatMoney(finance.revenue.refunded, finance.currency),
                })
          }
        />
      ) : (
        <Kpi icon={UserPlus} tone="upcoming" label={t('kpi.new')} value={counts.newThisPeriod} />
      )}
    </div>
  );
}

function Kpi({
  icon: Icon,
  label,
  value,
  sub,
  href,
  tone = 'info',
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  sub?: string;
  href?: Route;
  tone?: WaveTone;
}) {
  const { surface, ink } = WAVE_TONES[tone];
  const body = (
    <>
      {/* soft tone fill with waves, like a little statement card */}
      <WaveBackdrop className={ink} />
      <div className="flex items-start justify-between gap-2">
        <p className={cn('text-caption font-semibold', ink)}>{label}</p>
        <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg bg-card/70', ink)}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-2 truncate text-h2 text-foreground tabular-nums">{value}</p>
      {sub ? <p className={cn('mt-0.5 truncate text-caption opacity-80', ink)}>{sub}</p> : null}
    </>
  );
  const cls = cn('relative isolate block overflow-hidden rounded-2xl p-4', surface);
  return href ? (
    <Link
      href={href}
      className={cn(
        cls,
        'transition-shadow hover:shadow-md focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/* ─── Desk lists ──────────────────────────────────────────────────────────── */

function ExpiringCard({ data }: { data: DashboardResponse }) {
  const t = useTranslations('dashboard');
  const { expiring, expiringTotal, recentlyExpired } = data.alerts;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('expiringTitle')}</CardTitle>
        {expiringTotal > expiring.length ? (
          <CardAction>
            <Button asChild variant="link" size="sm">
              <Link href="/members?filter=expiring">{t('viewAll', { count: expiringTotal })}</Link>
            </Button>
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        {expiring.length ? (
          <MemberRows
            members={expiring}
            detail={(m) => t('daysLeft', { count: m.membership.daysLeft ?? 0 })}
          />
        ) : (
          <p className="text-body text-muted-foreground">{t('expiringEmpty')}</p>
        )}
        {recentlyExpired.length ? (
          <div className="space-y-2">
            <p className="overline">{t('expiredTitle')}</p>
            <MemberRows
              members={recentlyExpired}
              detail={(m) => t('expiredAgo', { count: Math.abs(m.membership.daysLeft ?? 0) })}
            />
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}

function MemberRows({
  members,
  detail,
}: {
  members: DashboardMember[];
  detail: (m: DashboardMember) => string;
}) {
  const t = useTranslations('dashboard');
  return (
    <ul className="divide-y">
      {members.map((m) => (
        <li key={m.id} className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
          <MemberAvatar name={m.fullName} className="size-9" />
          <Link href={`/members/${m.id}`} className="min-w-0 flex-1 hover:underline">
            <span className="block truncate font-semibold">{m.fullName}</span>
            <span className="block truncate text-caption text-muted-foreground">
              {m.membership.currentPlan ?? '—'} · {detail(m)}
            </span>
          </Link>
          <Button asChild variant="ghost" size="icon-sm" aria-label={`${t('call')} ${m.fullName}`}>
            <a href={`tel:${m.phone}`}>
              <Phone />
            </a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <Link href={`/members/${m.id}/sell`}>{t('renew')}</Link>
          </Button>
        </li>
      ))}
    </ul>
  );
}

function OwingCard({ ops }: { ops: DashboardOps }) {
  const t = useTranslations('dashboard');
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('owingTitle')}</CardTitle>
        <CardDescription className="flex flex-wrap gap-2">
          {ops.paymentsToConfirm.count ? (
            <Badge asChild variant="warning">
              <Link href="/payments/confirm">
                {t('paymentsToConfirm', {
                  count: ops.paymentsToConfirm.count,
                  amount: formatMoney(ops.paymentsToConfirm.amount, ops.currency),
                })}
              </Link>
            </Badge>
          ) : null}
          {ops.refundRequests.count ? (
            <Badge variant="warning">{t('refundRequests', { count: ops.refundRequests.count })}</Badge>
          ) : null}
          {ops.invoices.open.count ? (
            <Badge variant="info">{t('invoicesOpen', { count: ops.invoices.open.count })}</Badge>
          ) : null}
          {ops.invoices.overdue.count ? (
            <Badge variant="destructive">{t('invoicesOverdue', { count: ops.invoices.overdue.count })}</Badge>
          ) : null}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {ops.owing.length ? (
          <ul className="divide-y">
            {ops.owing.map((m) => (
              <li key={m.id}>
                <Link href={`/members/${m.id}`} className="flex items-center gap-3 py-2.5 hover:bg-muted/50">
                  <MemberAvatar name={m.fullName} className="size-9" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{m.fullName}</span>
                    <span className="block truncate text-caption text-muted-foreground tabular-nums">
                      {formatPhone(m.phone)}
                    </span>
                  </span>
                  <Money
                    amount={m.balance}
                    currency={ops.currency}
                    className="font-bold text-destructive-soft-foreground"
                  />
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body text-muted-foreground">{t('owingEmpty')}</p>
        )}
      </CardContent>
    </Card>
  );
}

function TodayPaymentsCard({ ops, timezone }: { ops: DashboardOps; timezone: string }) {
  const t = useTranslations('dashboard');
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('todayTitle')}</CardTitle>
        <CardAction>
          <Button asChild variant="link" size="sm">
            <Link href="/payments">
              <ArrowRight data-icon="inline-end" />
            </Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {ops.recentPayments.length ? (
          <ul className="grid gap-x-6 sm:grid-cols-2">
            {ops.recentPayments.map((p) => (
              <li key={p.id} className="flex items-center gap-3 border-b py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {p.member?.fullName ?? p.billingAccount?.name ?? '—'}
                  </p>
                  <p className="truncate text-caption text-muted-foreground">
                    {PAYMENT_METHOD_LABELS[p.method]} · {formatDateTime(p.paidAt, timezone).split(', ')[1]}
                  </p>
                </div>
                {p.status === 'REVERSED' ? <PaymentRecordBadge status={p.status} /> : null}
                <Money
                  amount={p.amount}
                  currency={ops.currency}
                  className={cn('font-bold', p.status === 'REVERSED' && 'line-through opacity-60')}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body text-muted-foreground">{t('todayEmpty')}</p>
        )}
      </CardContent>
    </Card>
  );
}

function RecentMembersCard({ members }: { members: DashboardMember[] }) {
  const t = useTranslations('dashboard');
  if (!members.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('recentMembersTitle')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {members.map((m) => (
            <li key={m.id}>
              <Link href={`/members/${m.id}`} className="flex items-center gap-3 py-2.5 hover:bg-muted/50">
                <MemberAvatar name={m.fullName} className="size-9" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{m.fullName}</span>
                  <span className="block text-caption text-muted-foreground">{formatDate(m.createdAt)}</span>
                </span>
                <MembershipStatusBadge status={m.membership.status} />
              </Link>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function PromotionsCard({ promotions }: { promotions: DashboardResponse['promotions'] }) {
  const t = useTranslations('dashboard');
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('promotionsTitle')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {promotions.map((p) => (
            <li key={p.id} className="flex items-center gap-3 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-semibold">
                  <span className="truncate">{p.name}</span>
                  {p.code ? <Badge variant="pop">{p.code}</Badge> : null}
                </p>
                <p className="text-caption text-muted-foreground">
                  {t('usage', { count: p.usageLimit ? `${p.usageCount}/${p.usageLimit}` : p.usageCount })}
                  {p.validUntil ? ` · ${formatDate(p.validUntil)}` : null}
                </p>
              </div>
              {p.endsSoon ? <Badge variant="warning">{t('endsSoon')}</Badge> : null}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </div>
  );
}
