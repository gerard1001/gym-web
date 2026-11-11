'use client';

import {
  ArrowRight,
  CalendarClock,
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
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';

import { MemberAvatar } from '@/components/member-avatar';
import { Money } from '@/components/money';
import { PageHeader } from '@/components/page-header';
import { ComingSoonBadge, MembershipStatusBadge, PaymentRecordBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { type ChartConfig, ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMe, useRequestEmailVerification } from '@/features/auth/queries';
import type { DashboardPeriod } from '@/features/dashboard/api';
import { useDashboard } from '@/features/dashboard/queries';
import { useTenantSettings } from '@/features/tenant/queries';
import { formatDate, formatDateTime, formatMoney, formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  type DashboardFinance,
  type DashboardMember,
  type DashboardOps,
  type DashboardResponse,
  type MeResponse,
  PAYMENT_METHOD_LABELS,
  type PaymentMethod,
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
      soon: true,
    },
    canInvite && {
      icon: UserPlus,
      title: t('setupInvite'),
      body: t('setupInviteBody'),
      done: setup.hasStaff,
      soon: true,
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

  // Logo and staff invites come with gym settings; they don't keep the checklist open.
  if (steps.every((s) => s.done || ('soon' in s && s.soon))) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('setupTitle')}</CardTitle>
        <CardAction className="text-caption text-muted-foreground tabular-nums">
          {steps.filter((s) => s.done).length}/{steps.length}
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="grid gap-x-6 sm:grid-cols-2">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <li
                key={s.title}
                className="flex items-center gap-3 border-b py-3 last:border-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-0"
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
                  <p className={cn('font-bold', s.done && 'text-muted-foreground line-through decoration-2')}>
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
        <Kpi icon={UserX} label={t('kpi.expired')} value={counts.expired} href="/members?filter=expired" />
      )}
      {finance ? (
        <Kpi
          icon={TrendingUp}
          label={t('kpi.revenue')}
          value={<Money amount={finance.revenue.net} currency={finance.currency} />}
          sub={t('kpi.revenueSub', {
            received: formatMoney(finance.revenue.received, finance.currency),
            refunded: formatMoney(finance.revenue.refunded, finance.currency),
          })}
        />
      ) : (
        <Kpi icon={UserPlus} label={t('kpi.new')} value={counts.newThisPeriod} />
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
  tone = 'brand',
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: React.ReactNode;
  sub?: string;
  href?: Route;
  tone?: 'brand' | 'warning' | 'destructive';
}) {
  const tones = {
    brand: 'bg-accent text-accent-foreground',
    warning: 'bg-warning-soft text-warning-soft-foreground',
    destructive: 'bg-destructive-soft text-destructive-soft-foreground',
  };
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-caption font-semibold text-muted-foreground">{label}</p>
        <span className={cn('grid size-8 shrink-0 place-items-center rounded-lg', tones[tone])}>
          <Icon className="size-4" />
        </span>
      </div>
      <p className="mt-2 truncate text-h2 tabular-nums">{value}</p>
      {sub ? <p className="mt-0.5 truncate text-caption text-muted-foreground">{sub}</p> : null}
    </>
  );
  const cls = 'block rounded-2xl bg-card p-4 ring-1 ring-foreground/8';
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

/* ─── Revenue (reports.view only) ─────────────────────────────────────────── */

const revenueChart = { net: { label: 'Net revenue', color: 'var(--chart-1)' } } satisfies ChartConfig;

function FinanceSection({ finance }: { finance: DashboardFinance }) {
  const t = useTranslations('dashboard');
  const months = finance.revenueByMonth.map((m) => ({
    ...m,
    label: new Date(`${m.month}-01T00:00:00Z`).toLocaleString('en-GB', { month: 'short', timeZone: 'UTC' }),
  }));
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>{t('revenueTitle')}</CardTitle>
          <CardDescription>{t('revenueSubtitle')}</CardDescription>
        </CardHeader>
        <CardContent>
          {months.length ? (
            <>
              <ChartContainer config={revenueChart} className="aspect-auto h-64 w-full">
                <BarChart data={months} margin={{ left: 4, right: 4, top: 8 }}>
                  <CartesianGrid vertical={false} />
                  <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
                  <YAxis
                    tickLine={false}
                    axisLine={false}
                    width={44}
                    tickFormatter={(v: number) =>
                      Math.abs(v) >= 1_000_000
                        ? `${Math.round(v / 100_000) / 10}M`
                        : `${Math.round(v / 1000)}k`
                    }
                  />
                  <ChartTooltip
                    cursor={{ fill: 'var(--muted)' }}
                    content={
                      <ChartTooltipContent
                        hideIndicator
                        formatter={(value) => (
                          <span className="font-bold tabular-nums">
                            {formatMoney(Number(value), finance.currency)}
                          </span>
                        )}
                      />
                    }
                  />
                  <Bar dataKey="net" fill="var(--color-net)" radius={[4, 4, 0, 0]} maxBarSize={48} />
                </BarChart>
              </ChartContainer>
              {/* the same numbers as text, for screen readers */}
              <table className="sr-only">
                <caption>{t('revenueTitle')}</caption>
                <tbody>
                  {months.map((m) => (
                    <tr key={m.month}>
                      <th scope="row">{m.month}</th>
                      <td>{formatMoney(m.net, finance.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          ) : (
            <p className="text-body text-muted-foreground">{t('noData')}</p>
          )}
        </CardContent>
      </Card>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        <BarList
          title={t('methodsTitle')}
          rows={finance.paymentMethods.map((m) => ({
            label: PAYMENT_METHOD_LABELS[m.method as PaymentMethod] ?? m.method,
            value: m.amount,
            display: formatMoney(m.amount, finance.currency),
          }))}
        />
        <BarList
          title={t('byPlanTitle')}
          rows={finance.revenueByPlan.map((p) => ({
            label: p.planName,
            value: p.net,
            display: formatMoney(p.net, finance.currency),
          }))}
        />
        <BarList
          title={t('distributionTitle')}
          rows={finance.planDistribution.map((p) => ({
            label: p.planName,
            value: p.count,
            display: String(p.count),
          }))}
        />
      </div>
    </div>
  );
}

/** Ranked horizontal bars with direct labels: one hue (magnitude), values in text ink. */
function BarList({
  title,
  rows,
}: {
  title: string;
  rows: { label: string; value: number; display: string }[];
}) {
  const t = useTranslations('dashboard');
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const max = Math.max(...sorted.map((r) => r.value), 1);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {sorted.length ? (
          <ul className="space-y-3">
            {sorted.map((r) => (
              <li key={r.label} className="space-y-1">
                <div className="flex justify-between gap-3 text-caption">
                  <span className="truncate font-semibold">{r.label}</span>
                  <span className="shrink-0 font-bold tabular-nums">{r.display}</span>
                </div>
                <div className="h-2 rounded-full bg-muted">
                  <div
                    className="h-2 rounded-full bg-chart-1"
                    style={{ width: `${Math.max((r.value / max) * 100, 2)}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body text-muted-foreground">{t('noData')}</p>
        )}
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
