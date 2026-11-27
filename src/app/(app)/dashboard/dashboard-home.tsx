'use client';

import {
  Activity,
  CalendarClock,
  CalendarDays,
  ChartColumn,
  ChevronDown,
  CircleCheck,
  Clock,
  ImageIcon,
  LayoutDashboard,
  ListTodo,
  MailCheck,
  MapPin,
  Phone,
  ReceiptText,
  Repeat,
  Tags,
  TrendingUp,
  Undo2,
  UserPlus,
  UserX,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useState } from 'react';

import { useQuickActions, useQuickPermissions } from '@/components/app-shell/quick-actions';
import { FinanceSection } from '@/components/finance-charts';
import { MemberAvatar } from '@/components/member-avatar';
import { Money } from '@/components/money';
import { PageHeader } from '@/components/page-header';
import { ComingSoonBadge, MembershipStatusBadge, PaymentRecordBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { WAVE_TONES, WaveBackdrop, type WaveTone } from '@/components/wave-surface';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAttendanceNow } from '@/features/attendance/queries';
import { useCan, useMe, useRequestEmailVerification } from '@/features/auth/queries';
import { useRenewalsCalendar } from '@/features/calendar/queries';
import type { DashboardPeriod } from '@/features/dashboard/api';
import { useDashboard } from '@/features/dashboard/queries';
import { useAttendanceReport, useRetentionReport } from '@/features/reports/queries';
import { useTenantSettings } from '@/features/tenant/queries';
import { useDeviceSetting } from '@/hooks/use-device-setting';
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
const PERIODS = ['month', 'lastMonth', 'year'] as const;
const TABS = ['today', 'insights'] as const;

/** The dashboard's period; this month is the backend's default (first of the month to today). */
function periodFor(key: PeriodKey, today: string): DashboardPeriod {
  if (key === 'month') return {};
  if (key === 'year') return { from: `${today.slice(0, 4)}-01-01`, to: today };
  const firstOfMonth = `${today.slice(0, 8)}01`;
  const lastOfPrevious = addDays(firstOfMonth, -1);
  return { from: `${lastOfPrevious.slice(0, 8)}01`, to: lastOfPrevious };
}

/** The same period with both ends spelled out (the reports have other defaults). */
function rangeFor(key: PeriodKey, today: string) {
  const p = periodFor(key, today);
  return { from: p.from ?? `${today.slice(0, 8)}01`, to: p.to ?? today };
}

/** Amounts in a big number: digits only, the currency goes in the caption under it. */
const digits = (amount: number, currency: string) =>
  formatMoney(amount, currency).replace(currency, '').trim();

/**
 * The gym's home: Today (what needs doing, the headline numbers, who to renew, chase or check in,
 * today's payments) and Insights (how the gym is doing over the period: revenue, renewals, busy
 * hours, how people pay). Insights needs reports.view.
 */
export function DashboardHome() {
  const t = useTranslations('dashboard');
  const tr = useTranslations('roles');
  const { data: me } = useMe();
  const [periodKey, setPeriodKey] = useState<PeriodKey>('month');
  const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(TABS).withDefault('today'));
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const today = todayInTimezone(timezone);
  const { data, isPending, isFetching } = useDashboard(periodFor(periodKey, today));
  if (!me?.tenant) return null;

  const firstName = me.user.fullName.split(' ')[0] ?? me.user.fullName;
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: timezone }).format(
      new Date(),
    ),
  );
  const greeting =
    hour < 12 ? 'greetingMorning' : hour < 17 ? 'greetingAfternoon' : ('greetingEvening' as const);
  const insights = !!data?.finance;
  const shown = insights ? tab : 'today';

  return (
    <div className="space-y-6">
      <PageHeader
        title={<span suppressHydrationWarning>{t(greeting, { name: firstName })}</span>}
        description={
          me.support
            ? t('subtitleSupport', { gym: me.tenant.name })
            : t('subtitle', { gym: me.tenant.name, role: me.role ? tr(me.role) : '' })
        }
        actions={
          insights ? (
            <div
              role="group"
              aria-label={t('periodLabelShort')}
              className="flex rounded-[0.625rem] border bg-card p-[3px]"
            >
              {PERIODS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={periodKey === k}
                  onClick={() => setPeriodKey(k)}
                  className={cn(
                    'h-8 rounded-[0.4375rem] px-3 text-[0.8125rem] font-semibold whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground',
                    periodKey === k && 'bg-foreground text-background hover:text-background',
                  )}
                >
                  {t(`periods.${k}`)}
                </button>
              ))}
            </div>
          ) : null
        }
      />

      {insights ? (
        <div role="tablist" aria-label={t('tabs.label')} className="flex gap-7 border-b">
          {TABS.map((k) => {
            const Icon = k === 'today' ? LayoutDashboard : ChartColumn;
            return (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={shown === k}
                onClick={() => void setTab(k === 'today' ? null : k)}
                className={cn(
                  '-mb-px inline-flex h-11 items-center gap-2 border-b-2 border-transparent px-0.5 text-[0.9375rem] font-medium text-muted-foreground transition-colors hover:text-foreground',
                  shown === k && 'border-foreground font-semibold text-foreground',
                )}
              >
                <Icon className="size-4" aria-hidden /> {t(`tabs.${k}`)}
              </button>
            );
          })}
        </div>
      ) : null}

      {isPending || !data ? (
        <DashboardSkeleton />
      ) : (
        <div className={cn('space-y-6 transition-opacity', isFetching && 'opacity-80')}>
          {shown === 'today' ? (
            <TodayView me={me} data={data} today={today} timezone={timezone} periodKey={periodKey} />
          ) : (
            <InsightsView data={data} range={rangeFor(periodKey, today)} periodKey={periodKey} />
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Today ───────────────────────────────────────────────────────────────── */

function TodayView({
  me,
  data,
  today,
  timezone,
  periodKey,
}: {
  me: MeResponse;
  data: DashboardResponse;
  today: string;
  timezone: string;
  periodKey: PeriodKey;
}) {
  const canSeeMembers = useCan('members.view');
  const currency = me.tenant?.currency ?? 'RWF';
  return (
    <>
      <SetupChecklist me={me} setup={data.setup} />
      <NeedsAttention data={data} />
      <Kpis data={data} periodKey={periodKey} expiringDays={me.tenant?.expiringSoonDays ?? 7} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {canSeeMembers ? <InGymCard /> : null}
        {canSeeMembers ? <RenewalsWeek today={today} currency={currency} /> : null}
        <ExpiringCard data={data} />
        {data.ops ? <OwingCard ops={data.ops} /> : <RecentMembersCard members={data.recentMembers} />}
      </div>
      {data.ops ? <TodayPaymentsCard ops={data.ops} timezone={timezone} /> : null}
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {data.ops ? <RecentMembersCard members={data.recentMembers} /> : null}
        {data.promotions.length ? <PromotionsCard promotions={data.promotions} /> : null}
      </div>
    </>
  );
}

/**
 * Columns for the strip by how many things are waiting, so rows come out even (4 → 2 × 2, never
 * 3 + 1). A cell needs ~24rem to show its words without cutting them, so 2 across from 48rem, 3
 * only near the page's full width (70rem); 4 never fit. A row that can't be full (5) stretches.
 */
const ATTENTION_COLUMNS: Record<number, string> = {
  2: '@3xl:basis-1/2',
  3: '@min-[70rem]:basis-1/3',
  4: '@3xl:basis-1/2',
  5: '@3xl:basis-1/2 @min-[70rem]:basis-1/3',
};

/**
 * Everything waiting on someone, in one strip: the viewer's tasks, payments members sent, refunds
 * to approve, overdue invoices, machines down. Hidden when nothing is waiting.
 */
function NeedsAttention({ data }: { data: DashboardResponse }) {
  const t = useTranslations('dashboard.attention');
  const te = useTranslations('dashboard.equipment');
  const { tasks, ops, equipment: e } = data;
  const items: {
    key: string;
    icon: React.ComponentType<{ className?: string }>;
    tone: 'warning' | 'danger';
    title: string;
    body: string;
    action: string;
    href: Route;
  }[] = [];
  if (tasks.open)
    items.push({
      key: 'tasks',
      icon: ListTodo,
      tone: tasks.overdue ? 'danger' : 'warning',
      title: t('tasks', { count: tasks.open }),
      body:
        [
          tasks.overdue ? t('tasksOverdue', { count: tasks.overdue }) : null,
          tasks.dueToday ? t('tasksToday', { count: tasks.dueToday }) : null,
        ]
          .filter(Boolean)
          .join(' · ') || t('tasksLater'),
      action: t('seeTasks'),
      href: tasks.overdue ? '/tasks?due=overdue' : tasks.dueToday ? '/tasks?due=today' : '/tasks',
    });
  if (ops?.paymentsToConfirm.count)
    items.push({
      key: 'confirm',
      icon: Wallet,
      tone: 'warning',
      title: t('confirm', { count: ops.paymentsToConfirm.count }),
      body: t('confirmBody', { amount: formatMoney(ops.paymentsToConfirm.amount, ops.currency) }),
      action: t('review'),
      href: '/payments/confirm',
    });
  if (ops?.refundRequests.count)
    items.push({
      key: 'refunds',
      icon: Undo2,
      tone: 'warning',
      title: t('refunds', { count: ops.refundRequests.count }),
      body: t('amountTotal', { amount: formatMoney(ops.refundRequests.amount, ops.currency) }),
      action: t('review'),
      href: '/payments/refunds',
    });
  if (ops?.invoices.overdue.count)
    items.push({
      key: 'invoices',
      icon: ReceiptText,
      tone: 'danger',
      title: t('invoicesOverdue', { count: ops.invoices.overdue.count }),
      body: t('stillDue', { amount: formatMoney(ops.invoices.overdue.amount, ops.currency) }),
      action: t('seeInvoices'),
      href: '/invoices?filter=overdue',
    });
  if (e && (e.outOfOrder || e.openRepairs || e.serviceDue))
    items.push({
      key: 'equipment',
      icon: Wrench,
      tone: e.outOfOrder ? 'danger' : 'warning',
      title: e.outOfOrder ? t('machinesDown', { count: e.outOfOrder }) : te('title'),
      body: [
        e.openRepairs ? te('openRepairs', { count: e.openRepairs }) : null,
        e.serviceDue ? te('serviceDue', { count: e.serviceDue }) : null,
      ]
        .filter(Boolean)
        .join(' · '),
      action: te('open'),
      href: e.outOfOrder || e.openRepairs ? '/equipment?view=maintenance' : '/equipment?due=true',
    });
  if (!items.length) return null;

  return (
    <section
      aria-label={t('label')}
      className="@container overflow-hidden rounded-xl border bg-card shadow-xs"
    >
      {/* cells share borders: each draws its top and left edge, the outer ones are clipped */}
      <ul className="-mt-px -ml-px flex flex-wrap">
        {items.map((i) => {
          const Icon = i.icon;
          return (
            <li
              key={i.key}
              className={cn('min-w-0 grow basis-full border-t border-l', ATTENTION_COLUMNS[items.length])}
            >
              <Link
                href={i.href}
                className="group flex h-full items-center gap-3 px-5 py-3.5 transition-colors hover:bg-muted/40"
              >
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-lg',
                    i.tone === 'danger'
                      ? 'bg-destructive-soft text-destructive-soft-foreground'
                      : 'bg-warning-soft text-warning-soft-foreground',
                  )}
                >
                  <Icon className="size-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <b className="block truncate text-sm">{i.title}</b>
                  {i.body ? (
                    <span className="block truncate text-caption text-muted-foreground tabular-nums">
                      {i.body}
                    </span>
                  ) : null}
                </span>
                <span className="shrink-0 text-[0.8125rem] font-semibold text-link group-hover:underline">
                  {i.action}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/* ─── Headline numbers ────────────────────────────────────────────────────── */

function Kpis({
  data,
  periodKey,
  expiringDays,
}: {
  data: DashboardResponse;
  periodKey: PeriodKey;
  expiringDays: number;
}) {
  const t = useTranslations('dashboard');
  const { counts, ops, finance } = data;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] sm:gap-4 max-sm:[&>:last-child:nth-child(odd)]:col-span-2">
      <Kpi
        label={t('kpi.active')}
        tone="info"
        icon={Users}
        value={counts.active}
        sub={t('kpi.activeOf', { total: counts.total })}
        href="/members?filter=active"
      />
      <Kpi
        label={t('kpi.expiring')}
        tone="warning"
        icon={CalendarClock}
        value={counts.expiring}
        sub={t('kpi.expiringSub', { days: expiringDays })}
        href="/members?filter=expiring"
      />
      {ops ? (
        <Kpi
          label={t('kpi.outstanding')}
          tone="destructive"
          icon={Wallet}
          value={digits(ops.outstanding.total, ops.currency)}
          sub={t('kpi.outstandingSub', { currency: ops.currency, count: ops.outstanding.members })}
          href="/members?filter=unpaid"
        />
      ) : null}
      <Kpi
        label={t('kpi.expired')}
        tone="neutral"
        icon={UserX}
        value={counts.expired}
        sub={t('kpi.expiredSub')}
        href="/members?filter=expired"
      />
      {finance ? (
        <Kpi
          label={t('kpi.revenue')}
          tone="success"
          icon={TrendingUp}
          value={digits(finance.revenue.net, finance.currency)}
          sub={
            finance.expenses.count
              ? t('kpi.profitCaption', {
                  currency: finance.currency,
                  profit: digits(finance.profit, finance.currency),
                })
              : t('kpi.revenueCaption', {
                  currency: finance.currency,
                  refunded: digits(finance.revenue.refunded, finance.currency),
                })
          }
          title={t(`periods.${periodKey}`)}
          href="/reports"
        />
      ) : (
        <Kpi
          label={t('kpi.new')}
          tone="upcoming"
          icon={UserPlus}
          value={counts.newThisPeriod}
          sub={t(`periodsLower.${periodKey}`)}
        />
      )}
    </div>
  );
}

/**
 * A headline number: what it is, the number, one line of context. With a `tone` it sits on a soft
 * tinted card with waves and an icon (the Today and Insights cards); without, a plain card.
 */
function Kpi({
  label,
  value,
  sub,
  href,
  title,
  tone,
  icon: Icon,
}: {
  label: string;
  value: React.ReactNode;
  sub?: string;
  href?: Route;
  title?: string;
  tone?: WaveTone;
  icon?: React.ComponentType<{ className?: string }>;
}) {
  const wave = tone ? WAVE_TONES[tone] : null;
  const body = (
    <>
      {wave ? <WaveBackdrop className={wave.ink} /> : null}
      <span className="flex items-start justify-between gap-2">
        <span
          className={cn(
            'truncate text-[0.8125rem]',
            wave ? cn('font-semibold', wave.ink) : 'text-muted-foreground',
          )}
        >
          {label}
        </span>
        {Icon ? (
          <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg bg-card/70', wave?.ink)}>
            <Icon className="size-4" />
          </span>
        ) : null}
      </span>
      <span
        className={cn(
          'block truncate font-heading text-[1.5rem] leading-tight font-extrabold tracking-tight text-foreground tabular-nums sm:text-[1.75rem]',
          Icon ? 'mt-1' : 'mt-2',
        )}
      >
        {value}
      </span>
      {sub ? (
        <span
          className={cn(
            'mt-0.5 block truncate text-[0.8125rem] tabular-nums',
            wave ? cn(wave.ink, 'opacity-85') : 'text-muted-foreground',
          )}
        >
          {sub}
        </span>
      ) : null}
    </>
  );
  const cls = cn(
    'relative isolate block overflow-hidden rounded-xl px-4 py-4 sm:px-5',
    wave ? wave.surface : 'border bg-card shadow-xs',
  );
  return href ? (
    <Link
      href={href}
      title={title}
      className={cn(
        cls,
        'transition-[border-color,box-shadow] hover:shadow-[0_14px_30px_-18px_color-mix(in_oklab,var(--color-primary)_45%,transparent)] focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
        !wave && 'hover:border-brand-200',
      )}
    >
      {body}
    </Link>
  ) : (
    <div className={cls} title={title}>
      {body}
    </div>
  );
}

/* ─── List cards ──────────────────────────────────────────────────────────── */

/** A card with a title bar and full-width rows, like the rest of the dashboard. */
function ListCard({
  title,
  aside,
  children,
  className,
}: {
  title: React.ReactNode;
  aside?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('overflow-hidden rounded-xl border bg-card shadow-xs', className)}>
      <div className="flex min-h-14 items-center justify-between gap-3 border-b px-4 py-3 sm:px-5">
        <h2 className="text-[0.9375rem] font-bold">{title}</h2>
        {aside ? <div className="flex shrink-0 items-center gap-2 text-[0.8125rem]">{aside}</div> : null}
      </div>
      {children}
    </section>
  );
}

const rowCls = 'flex items-center gap-3 border-b px-4 py-3 last:border-b-0 sm:px-5';
const Empty = ({ children }: { children: React.ReactNode }) => (
  <p className="px-4 py-5 text-body text-muted-foreground sm:px-5">{children}</p>
);

/** Who checked in within 2 hours and hasn't left: the latest few, with a way to check someone in. */
function InGymCard() {
  const t = useTranslations('inGym');
  const td = useTranslations('dashboard');
  const { data } = useAttendanceNow({});
  const { checkIn } = useQuickActions();
  const canCheckIn = useQuickPermissions().checkIn;
  return (
    <ListCard
      title={
        <>
          {t('title')}
          {data ? (
            <span
              className={cn(
                'ml-2 text-[0.8125rem] font-semibold tabular-nums',
                data.total ? 'text-success-soft-foreground' : 'text-muted-foreground',
              )}
            >
              {data.total}
            </span>
          ) : null}
        </>
      }
      aside={
        canCheckIn ? (
          <Button size="sm" variant="outline" onClick={() => checkIn()}>
            {td('checkSomeoneIn')}
          </Button>
        ) : null
      }
    >
      {!data ? (
        <Skeleton className="m-4 h-12" />
      ) : !data.items.length ? (
        <Empty>{t('empty')}</Empty>
      ) : (
        <>
          <ul>
            {data.items.slice(0, 5).map((i) => (
              <li key={i.attendanceId}>
                <Link
                  href={`/members/${i.member.id}`}
                  className={cn(rowCls, 'transition-colors hover:bg-muted/40')}
                >
                  <MemberAvatar name={i.member.fullName} photoUrl={i.member.photoUrl} className="size-8" />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{i.member.fullName}</span>
                  <span className="text-caption text-muted-foreground tabular-nums">
                    {i.branchName && data.byBranch.length > 1 ? `${i.branchName} · ` : ''}
                    {t('minutesIn', { minutes: i.minutesIn })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          {data.total > 5 ? (
            <Link
              href="/attendance"
              className="block border-t px-4 py-2.5 text-[0.8125rem] font-semibold text-link hover:underline sm:px-5"
            >
              {td('viewAll', { count: data.total })}
            </Link>
          ) : null}
        </>
      )}
    </ListCard>
  );
}

/** The next 7 days of memberships ending, a row per day with what renewing them would bring in. */
function RenewalsWeek({ today, currency }: { today: string; currency: string }) {
  const t = useTranslations('renewals.week');
  const { data } = useRenewalsCalendar({ from: today, to: addDays(today, 6) });
  const days = (data?.days ?? []).filter((d) => d.ending > 0);
  return (
    <ListCard
      title={t('title')}
      aside={
        data?.totals.ending ? (
          <span className="text-muted-foreground tabular-nums">
            {t('summary', { count: data.totals.ending })}
            {data.totals.expectedAmount ? ` · ${formatMoney(data.totals.expectedAmount, currency)}` : ''}
          </span>
        ) : (
          <Button asChild size="sm" variant="outline">
            <Link href="/members/renewals">{t('open')}</Link>
          </Button>
        )
      }
    >
      {!data ? (
        <Skeleton className="m-4 h-12" />
      ) : !days.length ? (
        <Empty>{t('none')}</Empty>
      ) : (
        <ul>
          {days.slice(0, 6).map((d) => (
            <li key={d.date}>
              <Link
                href="/members/renewals"
                className={cn(
                  rowCls,
                  'text-sm tabular-nums transition-colors hover:bg-muted/40',
                  d.date === today && 'bg-accent/50',
                )}
              >
                <span className={cn('w-24 shrink-0', d.date === today && 'font-bold')}>
                  {d.date === today ? t('today') : formatDayLabel(d.date)}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {t('dayMembers', { count: d.ending })}
                  {d.renewed ? (
                    <span className="text-muted-foreground"> · {t('dayRenewed', { count: d.renewed })}</span>
                  ) : null}
                </span>
                {d.expectedAmount ? (
                  <span className={cn('shrink-0', d.date === today && 'font-bold')}>
                    {formatMoney(d.expectedAmount, currency)}
                  </span>
                ) : null}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </ListCard>
  );
}

/** "Mon 23" for a calendar date. */
function formatDayLabel(date: string) {
  return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

function ExpiringCard({ data }: { data: DashboardResponse }) {
  const t = useTranslations('dashboard');
  const { expiring, expiringTotal } = data.alerts;
  return (
    <ListCard
      title={t('expiringTitle')}
      aside={
        expiringTotal > 4 ? (
          <Link href="/members?filter=expiring" className="font-semibold text-link hover:underline">
            {t('viewAll', { count: expiringTotal })}
          </Link>
        ) : null
      }
    >
      {expiring.length ? <MemberRows members={expiring.slice(0, 4)} /> : <Empty>{t('expiringEmpty')}</Empty>}
    </ListCard>
  );
}

function MemberRows({ members }: { members: DashboardMember[] }) {
  const t = useTranslations('dashboard');
  return (
    <ul>
      {members.map((m) => (
        <li key={m.id} className={rowCls}>
          <MemberAvatar name={m.fullName} className="size-8" />
          <Link href={`/members/${m.id}`} className="min-w-0 flex-1 hover:underline">
            <span className="block truncate text-sm font-semibold">{m.fullName}</span>
            <span className="flex items-center gap-1.5 truncate text-[0.8125rem] text-warning-soft-foreground">
              <Clock className="size-3.5 shrink-0" aria-hidden />
              <span className="truncate">
                {[m.membership.currentPlan, t('endsIn', { count: m.membership.daysLeft ?? 0 })]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </span>
          </Link>
          <Button asChild variant="outline" size="sm" className="max-sm:size-8 max-sm:px-0">
            <a href={`tel:${m.phone}`} aria-label={`${t('call')} ${m.fullName}`}>
              <Phone className="sm:hidden" />
              <span className="max-sm:hidden">{t('call')}</span>
            </a>
          </Button>
          <Button asChild variant="ink" size="sm">
            <Link href={`/members/${m.id}/sell`}>{t('renew')}</Link>
          </Button>
        </li>
      ))}
    </ul>
  );
}

function OwingCard({ ops }: { ops: DashboardOps }) {
  const t = useTranslations('dashboard');
  const { recordPayment } = useQuickActions();
  const canPay = useQuickPermissions().pay;
  return (
    <ListCard
      title={t('owingTitle')}
      aside={
        ops.outstanding.total ? (
          <span className="text-muted-foreground tabular-nums">
            {t('owingTotal', { amount: formatMoney(ops.outstanding.total, ops.currency) })}
          </span>
        ) : null
      }
    >
      {ops.owing.length ? (
        <ul>
          {ops.owing.slice(0, 5).map((m) => (
            <li key={m.id} className={rowCls}>
              <MemberAvatar name={m.fullName} className="size-8" />
              <Link href={`/members/${m.id}`} className="min-w-0 flex-1 hover:underline">
                <span className="block truncate text-sm font-semibold">{m.fullName}</span>
                <span className="block truncate text-[0.8125rem] text-muted-foreground tabular-nums">
                  {formatPhone(m.phone)}
                </span>
              </Link>
              <Money amount={m.balance} currency={ops.currency} className="shrink-0 text-sm font-bold" />
              {canPay ? (
                <Button
                  variant="outline"
                  size="sm"
                  className="max-sm:hidden"
                  onClick={() => recordPayment(m.id)}
                >
                  {t('takePayment')}
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      ) : (
        <Empty>{t('owingEmpty')}</Empty>
      )}
      {ops.owing.length > 5 ? (
        <Link
          href="/members?filter=unpaid"
          className="block border-t px-4 py-2.5 text-[0.8125rem] font-semibold text-link hover:underline sm:px-5"
        >
          {t('viewAll', { count: ops.outstanding.members })}
        </Link>
      ) : null}
    </ListCard>
  );
}

/** The latest payments taken today, as a table (time, member, method, status, amount). */
function TodayPaymentsCard({ ops, timezone }: { ops: DashboardOps; timezone: string }) {
  const t = useTranslations('dashboard');
  const paid = ops.recentPayments.filter((p) => p.status !== 'REVERSED');
  return (
    <ListCard
      title={t('todayTitle')}
      aside={
        <>
          {paid.length ? (
            <span className="text-muted-foreground tabular-nums max-sm:hidden">
              {t('todaySummary', {
                count: paid.length,
                amount: formatMoney(
                  paid.reduce((s, p) => s + p.amount, 0),
                  ops.currency,
                ),
              })}
            </span>
          ) : null}
          <Link href="/payments" className="font-semibold text-link hover:underline">
            {t('allPayments')}
          </Link>
        </>
      }
    >
      {ops.recentPayments.length ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[36rem] text-sm">
            <thead>
              <tr className="bg-muted/40 text-left text-xs text-muted-foreground">
                <th className="px-4 py-2.5 font-semibold sm:px-5">{t('cols.time')}</th>
                <th className="py-2.5 font-semibold">{t('cols.member')}</th>
                <th className="py-2.5 font-semibold">{t('cols.method')}</th>
                <th className="py-2.5 font-semibold">{t('cols.status')}</th>
                <th className="px-4 py-2.5 text-right font-semibold sm:px-5">{t('cols.amount')}</th>
              </tr>
            </thead>
            <tbody>
              {ops.recentPayments.map((p) => (
                <tr key={p.id} className="border-t transition-colors hover:bg-muted/30">
                  <td className="px-4 py-3 text-muted-foreground tabular-nums sm:px-5">
                    {formatDateTime(p.paidAt, timezone).split(', ')[1]}
                  </td>
                  <td className="max-w-48 truncate py-3">
                    {p.member ? (
                      <Link href={`/members/${p.member.id}`} className="hover:underline">
                        {p.member.fullName}
                      </Link>
                    ) : (
                      (p.billingAccount?.name ?? '—')
                    )}
                  </td>
                  <td className="py-3">{PAYMENT_METHOD_LABELS[p.method]}</td>
                  <td className="py-3">
                    <PaymentRecordBadge status={p.status} />
                  </td>
                  <td
                    className={cn(
                      'px-4 py-3 text-right font-semibold tabular-nums sm:px-5',
                      p.status === 'REVERSED' && 'line-through opacity-60',
                    )}
                  >
                    {digits(p.amount, ops.currency)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>{t('todayEmpty')}</Empty>
      )}
    </ListCard>
  );
}

function RecentMembersCard({ members }: { members: DashboardMember[] }) {
  const t = useTranslations('dashboard');
  if (!members.length) return null;
  return (
    <ListCard title={t('recentMembersTitle')}>
      <ul>
        {members.map((m) => (
          <li key={m.id}>
            <Link href={`/members/${m.id}`} className={cn(rowCls, 'transition-colors hover:bg-muted/40')}>
              <MemberAvatar name={m.fullName} className="size-8" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{m.fullName}</span>
                <span className="block text-[0.8125rem] text-muted-foreground">
                  {formatDate(m.createdAt)}
                </span>
              </span>
              <MembershipStatusBadge status={m.membership.status} />
            </Link>
          </li>
        ))}
      </ul>
    </ListCard>
  );
}

function PromotionsCard({ promotions }: { promotions: DashboardResponse['promotions'] }) {
  const t = useTranslations('dashboard');
  return (
    <ListCard title={t('promotionsTitle')}>
      <ul>
        {promotions.map((p) => (
          <li key={p.id} className={rowCls}>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <span className="truncate">{p.name}</span>
                {p.code ? <Badge variant="secondary">{p.code}</Badge> : null}
              </p>
              <p className="text-[0.8125rem] text-muted-foreground">
                {t('usage', { count: p.usageLimit ? `${p.usageCount}/${p.usageLimit}` : p.usageCount })}
                {p.validUntil ? ` · ${formatDate(p.validUntil)}` : null}
              </p>
            </div>
            {p.endsSoon ? <Badge variant="warning">{t('endsSoon')}</Badge> : null}
          </li>
        ))}
      </ul>
    </ListCard>
  );
}

/* ─── Insights ────────────────────────────────────────────────────────────── */

/**
 * How the period went: renewals, new members, visits, the busiest day; revenue by month; busy
 * hours; how people pay; revenue and members by plan.
 */
function InsightsView({
  data,
  range,
  periodKey,
}: {
  data: DashboardResponse;
  range: { from: string; to: string };
  periodKey: PeriodKey;
}) {
  const t = useTranslations('dashboard.insights');
  const tp = useTranslations('dashboard.periodsLower');
  const retention = useRetentionReport(range);
  const visits = useAttendanceReport(range);
  const r = retention.data?.totals;
  const v = visits.data;
  const busiestDay = v?.byWeekday.reduce<{ day: string; visits: number } | null>(
    (b, d) => (!b || d.visits > b.visits ? d : b),
    null,
  );
  if (!data.finance) return null;
  return (
    <>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(12rem,1fr))] sm:gap-4 max-sm:[&>:last-child:nth-child(odd)]:col-span-2">
        <Kpi
          label={t('renewed')}
          tone="success"
          icon={Repeat}
          value={r?.renewalRate != null ? `${Math.round(r.renewalRate)}%` : '—'}
          sub={
            r?.ended
              ? t('renewedSub', { days: retention.data!.graceDays })
              : retention.isPending
                ? '…'
                : t('noneEnded')
          }
          href="/reports"
        />
        <Kpi
          label={t('newMembers')}
          tone="upcoming"
          icon={UserPlus}
          value={data.counts.newThisPeriod}
          sub={tp(periodKey)}
          href="/members"
        />
        <Kpi
          label={t('visitsPerMember')}
          tone="info"
          icon={Activity}
          value={
            v?.totals.members ? (Math.round((v.totals.visits / v.totals.members) * 10) / 10).toString() : '—'
          }
          sub={v ? t('visitsSub', { visits: v.totals.visits, members: v.totals.members }) : '…'}
          href="/attendance"
        />
        <Kpi
          label={t('busiestDay')}
          tone="neutral"
          icon={CalendarDays}
          value={busiestDay?.visits ? busiestDay.day : '—'}
          sub={busiestDay?.visits ? t('busiestDaySub', { count: busiestDay.visits }) : t('noVisits')}
          href="/reports"
        />
      </div>
      <FinanceSection finance={data.finance} extra={<BusiestHours report={v} />} />
    </>
  );
}

/** Check-ins per hour over the period (05:00–22:00, widened if visits fall outside), CSS bars. */
function BusiestHours({ report }: { report: ReturnType<typeof useAttendanceReport>['data'] }) {
  const t = useTranslations('dashboard.insights');
  const hours = report?.byHour ?? [];
  const lo = Math.min(5, ...hours.filter((h) => h.visits).map((h) => h.hour));
  const hi = Math.max(22, ...hours.filter((h) => h.visits).map((h) => h.hour));
  const shown = hours.filter((h) => h.hour >= lo && h.hour <= hi);
  const max = Math.max(1, ...shown.map((h) => h.visits));
  const label = (h: number) => `${String(h).padStart(2, '0')}:00`;
  const top = [...shown]
    .sort((a, b) => b.visits - a.visits)
    .filter((h) => h.visits)
    .slice(0, 2)
    .sort((a, b) => a.hour - b.hour);
  return (
    <Card>
      <CardContent className="space-y-4">
        <div>
          <h2 className="text-[0.9375rem] font-bold">{t('busiestHours')}</h2>
          <p className="text-[0.8125rem] text-muted-foreground">
            {top.length
              ? t('busiestHoursSub', { hours: top.map((h) => label(h.hour)).join(' & ') })
              : t('busiestHoursNone')}
          </p>
        </div>
        {!report ? (
          <Skeleton className="h-40" />
        ) : (
          <div>
            <div
              role="img"
              aria-label={
                top.length
                  ? t('busiestHoursSub', { hours: top.map((h) => label(h.hour)).join(' & ') })
                  : t('busiestHoursNone')
              }
              className="flex h-40 items-end gap-1 border-b"
            >
              {shown.map((h) => (
                <div key={h.hour} className="group relative flex h-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-[3px] bg-chart-1 transition-opacity group-hover:opacity-80"
                    style={{ height: `${(h.visits / max) * 100}%` }}
                  />
                  <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 -translate-x-1/2 rounded-md bg-foreground px-2 py-1 text-xs whitespace-nowrap text-background opacity-0 transition-opacity group-hover:opacity-100">
                    {label(h.hour)} · {t('checkIns', { count: h.visits })}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-1.5 flex gap-1 text-[0.6875rem] text-muted-foreground tabular-nums">
              {shown.map((h) => (
                <span key={h.hour} className="flex-1 text-center">
                  {h.hour % 3 === 0 ? String(h.hour).padStart(2, '0') : ''}
                </span>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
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
    // the signed-in person's own email: not the gym's business during a GymPin support visit
    !me.support && {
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
    <section className="overflow-hidden rounded-xl border bg-card shadow-xs">
      {/* the whole header folds the list away (remembered on this device); it never disappears
          until every step is done */}
      <button
        type="button"
        aria-expanded={!collapsed}
        onClick={() => setFolded(collapsed ? '' : 'collapsed')}
        className="flex w-full items-center gap-3 px-4 py-3.5 text-left focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none sm:px-5"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[0.9375rem] font-bold">{t('setupTitle')}</span>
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
        <ul className="grid grid-cols-1 gap-x-6 border-t px-4 sm:grid-cols-2 sm:px-5">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <li
                key={s.title}
                className="flex min-w-0 items-center gap-3 border-b py-3 last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0"
              >
                <span
                  className={cn(
                    'grid size-8 shrink-0 place-items-center rounded-lg',
                    s.done ? 'bg-success-soft text-success-soft-foreground' : 'bg-muted text-foreground',
                  )}
                >
                  {s.done ? <CircleCheck className="size-4" /> : <Icon className="size-4" />}
                </span>
                <div className="min-w-0 flex-1">
                  <p
                    className={cn(
                      'text-sm font-semibold',
                      s.done && 'text-muted-foreground line-through decoration-2',
                    )}
                  >
                    {s.title}
                  </p>
                  <p className="truncate text-caption text-muted-foreground">{s.body}</p>
                </div>
                {s.done ? null : 'soon' in s && s.soon ? (
                  <ComingSoonBadge />
                ) : 'href' in s && s.href ? (
                  <Button asChild size="sm" variant="ink">
                    <Link href={s.href}>{t('start')}</Link>
                  </Button>
                ) : 'action' in s ? (
                  s.action
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] sm:gap-4 max-sm:[&>:last-child:nth-child(odd)]:col-span-2">
        {Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-xl" />
        <Skeleton className="h-72 rounded-xl" />
      </div>
    </div>
  );
}
