'use client';

import {
  ArrowRight,
  Check,
  CircleCheck,
  CircleX,
  Clock,
  EyeOff,
  Flag,
  LifeBuoy,
  MailCheck,
  MailWarning,
  Search,
  X,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsInteger, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  useListingDecisions,
  useListingReports,
  useListingSummary,
  useListings,
} from '@/features/listings/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { errorMessage } from '@/lib/api/errors';
import { formatDate, formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type AdminListingReport, type AdminListingRow, LISTING_FILTERS, type ListingFilter } from '@/shared';

import { EnterGymDialog } from '../_components/enter-gym-dialog';
import { ReasonDialog } from '../_components/reason-dialog';

const TABS = [...LISTING_FILTERS, 'reports'] as const;
type Tab = (typeof TABS)[number];
const PAGE_SIZE = 20;

/**
 * GymPin approves a gym before it appears in the public directory. Admins work the queue here (oldest
 * request first), look back at approved / rejected / hidden gyms, and handle visitors' reports.
 */
export function Listings() {
  const t = useTranslations('admin.listings');
  const [params, setParams] = useQueryStates({
    tab: parseAsStringLiteral(TABS).withDefault('PENDING'),
    page: parseAsInteger.withDefault(1),
    handled: parseAsStringLiteral(['OPEN', 'RESOLVED'] as const).withDefault('OPEN'),
  });
  const [text, setText] = useState('');
  const q = useDebouncedValue(text.trim(), 300);
  const summary = useListingSummary().data;
  const counts: Partial<Record<Tab, number>> = summary
    ? {
        PENDING: summary.pending,
        REJECTED: summary.rejected,
        HIDDEN: summary.hidden,
        reports: summary.openReports,
      }
    : {};

  return (
    <div className="space-y-6">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <ToggleGroup
          type="single"
          variant="outline"
          className="flex-wrap"
          value={params.tab}
          onValueChange={(v) => v && void setParams({ tab: v === 'PENDING' ? null : (v as Tab), page: null })}
        >
          {TABS.map((k) => (
            <ToggleGroupItem key={k} value={k} className="gap-1.5 px-3">
              {t(`tabs.${k}`)}
              {counts[k] ? (
                <span
                  className={cn(
                    'grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-[0.6875rem] font-bold tabular-nums',
                    k === 'PENDING' || k === 'reports'
                      ? 'bg-warning-soft text-warning-soft-foreground'
                      : 'bg-muted text-muted-foreground',
                  )}
                >
                  {counts[k]}
                </span>
              ) : null}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        {params.tab !== 'reports' ? (
          <InputGroup className="sm:ml-auto sm:max-w-xs">
            <InputGroupAddon>
              <Search />
            </InputGroupAddon>
            <InputGroupInput
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                void setParams({ page: null });
              }}
              placeholder={t('search')}
              aria-label={t('search')}
            />
          </InputGroup>
        ) : (
          <ToggleGroup
            type="single"
            variant="outline"
            className="sm:ml-auto"
            value={params.handled}
            onValueChange={(v) =>
              v && void setParams({ handled: v === 'OPEN' ? null : 'RESOLVED', page: null })
            }
          >
            <ToggleGroupItem value="OPEN" className="px-3">
              {t('reports.open')}
            </ToggleGroupItem>
            <ToggleGroupItem value="RESOLVED" className="px-3">
              {t('reports.handled')}
            </ToggleGroupItem>
          </ToggleGroup>
        )}
      </div>

      {params.tab === 'reports' ? (
        <ReportList status={params.handled} page={params.page} onPage={(p) => void setParams({ page: p })} />
      ) : (
        <ListingList
          status={params.tab}
          q={q || undefined}
          page={params.page}
          onPage={(p) => void setParams({ page: p })}
        />
      )}
    </div>
  );
}

function ListingList({
  status,
  q,
  page,
  onPage,
}: {
  status: ListingFilter;
  q?: string;
  page: number;
  onPage: (page: number) => void;
}) {
  const t = useTranslations('admin.listings');
  const { data, isPending } = useListings({ status, q, page, pageSize: PAGE_SIZE });
  if (isPending) return <Skeleton className="h-64 rounded-2xl" />;
  if (!data?.items.length)
    return (
      <Empty className="rounded-2xl border">
        <EmptyHeader>
          <EmptyTitle>{t(`empty.${status}`)}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  return (
    <>
      <ul className="space-y-3">
        {data.items.map((g) => (
          <li key={g.tenantId}>
            <ListingCard gym={g} />
          </li>
        ))}
      </ul>
      <Pager page={page} total={data.total} onPage={onPage} />
    </>
  );
}

/** One gym: who asked, what its page has, where it stands, and what an admin can do now. */
export function ListingCard({ gym: g, reviewing = false }: { gym: AdminListingRow; reviewing?: boolean }) {
  const t = useTranslations('admin.listings');
  const place = [g.sector, g.district, g.city].filter(Boolean).join(', ');
  return (
    <article className="rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            {reviewing ? (
              <h1 className="font-heading text-h2 font-extrabold">{g.name}</h1>
            ) : (
              <Link href={`/admin/listings/${g.tenantId}` as Route} className="text-title hover:underline">
                {g.name}
              </Link>
            )}
            <ListingBadge gym={g} />
            {g.openReports ? (
              <Badge variant="warning">
                <Flag /> {t('openReports', { count: g.openReports })}
              </Badge>
            ) : null}
          </div>
          <p className="text-caption text-muted-foreground tabular-nums">
            {[
              place || null,
              t('joined', { date: formatDate(g.createdAt) }),
              g.review === 'PENDING' && g.submittedAt
                ? t('asked', { date: formatDateTime(g.submittedAt) })
                : null,
              g.reviewedAt && g.review !== 'PENDING'
                ? t('decided', { date: formatDate(g.reviewedAt), by: g.reviewedBy ?? '—' })
                : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
          {g.owner ? (
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
              <span className="font-semibold">{g.owner.fullName}</span>
              <span className="text-muted-foreground">{g.owner.email}</span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 text-caption',
                  g.owner.emailVerified ? 'text-success-soft-foreground' : 'text-warning-soft-foreground',
                )}
              >
                {g.owner.emailVerified ? (
                  <MailCheck className="size-3.5" />
                ) : (
                  <MailWarning className="size-3.5" />
                )}
                {g.owner.emailVerified ? t('verified') : t('notVerified')}
              </span>
              {g.owner.phone ? (
                <span className="text-muted-foreground tabular-nums">{g.owner.phone}</span>
              ) : null}
            </p>
          ) : null}
          {/* what the page has: a quick sense of whether the gym is real and ready */}
          <ul className="flex flex-wrap gap-1.5 pt-1" aria-label={t('checksLabel')}>
            <Check_ ok={g.hasLocation} label={t('checks.location')} />
            <Check_ ok={g.hasLogo} label={t('checks.logo')} />
            <Check_ ok={g.hasCover} label={t('checks.cover')} />
            <Check_ ok={g.plans > 0} label={t('checks.plans', { count: g.plans })} />
            <Check_ ok={g.photos > 0} label={t('checks.photos', { count: g.photos })} />
            {g.status !== 'ACTIVE' ? <Check_ ok={false} label={t('checks.stopped')} /> : null}
          </ul>
          {g.review === 'REJECTED' && g.reviewReason ? (
            <p className="rounded-lg bg-destructive-soft px-3 py-2 text-caption text-destructive-soft-foreground">
              {t('rejectedBecause', { reason: g.reviewReason })}
            </p>
          ) : null}
          {g.hiddenAt && g.hiddenReason ? (
            <p className="rounded-lg bg-destructive-soft px-3 py-2 text-caption text-destructive-soft-foreground">
              {t('hiddenBecause', { reason: g.hiddenReason, date: formatDate(g.hiddenAt) })}
            </p>
          ) : null}
        </div>
        <ListingActions gym={g} reviewing={reviewing} />
      </div>
    </article>
  );
}

function Check_({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-caption',
        ok ? 'text-foreground' : 'border-dashed text-muted-foreground',
      )}
    >
      {ok ? (
        <Check className="size-3.5 text-success-soft-foreground" aria-hidden />
      ) : (
        <X className="size-3.5" aria-hidden />
      )}
      {label}
    </li>
  );
}

/** Where a gym stands with the directory: colour, icon and word. */
export function ListingBadge({ gym: g }: { gym: AdminListingRow }) {
  const t = useTranslations('admin.listings.state');
  if (g.hiddenAt)
    return (
      <Badge variant="destructive">
        <EyeOff /> {t('hidden')}
      </Badge>
    );
  if (g.review === 'PENDING')
    return (
      <Badge variant="warning">
        <Clock /> {t('pending')}
      </Badge>
    );
  if (g.review === 'REJECTED')
    return (
      <Badge variant="destructive">
        <CircleX /> {t('rejected')}
      </Badge>
    );
  if (g.live)
    return (
      <Badge variant="success">
        <CircleCheck /> {t('live')}
      </Badge>
    );
  if (g.review === 'APPROVED')
    return <Badge variant="secondary">{t(g.status !== 'ACTIVE' ? 'approvedStopped' : 'approvedOff')}</Badge>;
  return <Badge variant="secondary">{t('notAsked')}</Badge>;
}

type Pending = { kind: 'reject' | 'hide'; gym: AdminListingRow } | null;

function ListingActions({ gym: g, reviewing }: { gym: AdminListingRow; reviewing: boolean }) {
  const t = useTranslations('admin.listings');
  const d = useListingDecisions();
  const [dialog, setDialog] = useState<Pending>(null);
  const [entering, setEntering] = useState(false);
  const run = (p: Promise<unknown>, done: string) =>
    p.then(() => toast.success(done)).catch((e: unknown) => toast.error(errorMessage(e)));
  const canApprove = !g.hiddenAt && (g.review === 'PENDING' || g.review === 'REJECTED');
  const canReject = !g.hiddenAt && g.review === 'PENDING';
  const canHide = !g.hiddenAt && g.review === 'APPROVED';
  return (
    <div className="flex shrink-0 flex-wrap gap-2 lg:flex-col lg:items-stretch">
      {reviewing ? (
        g.live ? (
          <Button asChild variant="outline">
            <a href={`/gyms/${g.slug}`} target="_blank" rel="noreferrer">
              {t('openPublic')}
            </a>
          </Button>
        ) : null
      ) : (
        <Button asChild variant="outline">
          <Link href={`/admin/listings/${g.tenantId}` as Route}>
            {t('review')} <ArrowRight data-icon="inline-end" />
          </Link>
        </Button>
      )}
      {reviewing ? (
        <Button variant="outline" onClick={() => setEntering(true)}>
          <LifeBuoy data-icon="inline-start" /> {t('openGym')}
        </Button>
      ) : null}
      {entering ? (
        <EnterGymDialog
          gym={{ id: g.tenantId, name: g.name, status: g.status }}
          onClose={() => setEntering(false)}
        />
      ) : null}
      {canApprove ? (
        <Button
          variant="ink"
          loading={d.approve.isPending}
          onClick={() => run(d.approve.mutateAsync(g.tenantId), t('approved', { name: g.name }))}
        >
          <Check data-icon="inline-start" /> {t('approve')}
        </Button>
      ) : null}
      {canReject ? (
        <Button variant="outline" onClick={() => setDialog({ kind: 'reject', gym: g })}>
          {t('reject')}
        </Button>
      ) : null}
      {canHide ? (
        <Button variant="outline" onClick={() => setDialog({ kind: 'hide', gym: g })}>
          <EyeOff data-icon="inline-start" /> {t('hide')}
        </Button>
      ) : null}
      {g.hiddenAt ? (
        <Button
          variant="outline"
          loading={d.unhide.isPending}
          onClick={() => run(d.unhide.mutateAsync(g.tenantId), t('unhidden', { name: g.name }))}
        >
          {t('unhide')}
        </Button>
      ) : null}
      {dialog ? (
        <ReasonDialog
          title={t(`${dialog.kind}Title`, { name: dialog.gym.name })}
          description={t(`${dialog.kind}Body`)}
          action={t(dialog.kind)}
          onClose={() => setDialog(null)}
          run={async (reason) => {
            if (dialog.kind === 'reject')
              await d.reject.mutateAsync({ tenantId: dialog.gym.tenantId, reason });
            else await d.hide.mutateAsync({ tenantId: dialog.gym.tenantId, reason });
            toast.success(
              t(dialog.kind === 'reject' ? 'rejectedToast' : 'hiddenToast', { name: dialog.gym.name }),
            );
          }}
        />
      ) : null}
    </div>
  );
}

/* ─── Reports ─────────────────────────────────────────────────────────── */

function ReportList({
  status,
  page,
  onPage,
}: {
  status: 'OPEN' | 'RESOLVED';
  page: number;
  onPage: (page: number) => void;
}) {
  const t = useTranslations('admin.listings.reports');
  const { data, isPending } = useListingReports({ status, page, pageSize: PAGE_SIZE });
  if (isPending) return <Skeleton className="h-64 rounded-2xl" />;
  if (!data?.items.length)
    return (
      <Empty className="rounded-2xl border">
        <EmptyHeader>
          <EmptyTitle>{status === 'OPEN' ? t('emptyOpen') : t('emptyHandled')}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  return (
    <>
      <ul className="space-y-3">
        {data.items.map((r) => (
          <li key={r.id}>
            <ReportCard report={r} />
          </li>
        ))}
      </ul>
      <Pager page={page} total={data.total} onPage={onPage} />
    </>
  );
}

export function ReportCard({ report: r }: { report: AdminListingReport }) {
  const t = useTranslations('admin.listings.reports');
  const tr = useTranslations('site.gym.reportGym.reasons');
  const d = useListingDecisions();
  const [hiding, setHiding] = useState(false);
  return (
    <article className="space-y-3 rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/admin/listings/${r.gym.id}` as Route} className="font-semibold hover:underline">
          {r.gym.name}
        </Link>
        {r.gym.hidden ? (
          <Badge variant="destructive">
            <EyeOff /> {t('gymHidden')}
          </Badge>
        ) : r.gym.live ? (
          <Badge variant="success">
            <CircleCheck /> {t('gymLive')}
          </Badge>
        ) : null}
        <span className="ml-auto text-caption text-muted-foreground tabular-nums">
          {formatDateTime(r.createdAt)}
        </span>
      </div>
      <p className="rounded-lg bg-warning-soft px-3 py-2 text-sm text-warning-soft-foreground">
        <b>{tr(r.reason)}</b>
        {r.details ? ` · “${r.details}”` : ''}
      </p>
      {r.contact ? (
        <p className="text-caption text-muted-foreground">{t('contact', { contact: r.contact })}</p>
      ) : null}
      {r.resolvedAt ? (
        <p className="text-caption text-muted-foreground">
          {t(r.resolution === 'HIDE' ? 'resolvedHide' : 'resolvedDismiss', {
            by: r.resolvedBy ?? '—',
            date: formatDate(r.resolvedAt),
          })}
          {r.resolutionNote ? ` · ${r.resolutionNote}` : ''}
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            size="sm"
            loading={d.resolveReport.isPending}
            onClick={() =>
              d.resolveReport
                .mutateAsync({ id: r.id, body: { action: 'DISMISS' } })
                .then(() => toast.success(t('dismissed')))
                .catch((e: unknown) => toast.error(errorMessage(e)))
            }
          >
            {t('dismiss')}
          </Button>
          <Button variant="outline" size="sm" onClick={() => setHiding(true)}>
            <EyeOff data-icon="inline-start" /> {r.gym.hidden ? t('resolveHidden') : t('hideGym')}
          </Button>
          {r.gym.openReports > 1 ? (
            <span className="self-center text-caption text-muted-foreground">
              {t('moreOpen', { count: r.gym.openReports - 1 })}
            </span>
          ) : null}
        </div>
      )}
      {hiding ? (
        <ReasonDialog
          title={t('hideTitle', { name: r.gym.name })}
          description={t('hideBody')}
          action={t('hideGym')}
          onClose={() => setHiding(false)}
          run={async (reason) => {
            await d.resolveReport.mutateAsync({ id: r.id, body: { action: 'HIDE', reason } });
            toast.success(t('hiddenToast', { name: r.gym.name }));
          }}
        />
      ) : null}
    </article>
  );
}

function Pager({ page, total, onPage }: { page: number; total: number; onPage: (page: number) => void }) {
  const t = useTranslations('admin.listings');
  const pages = Math.ceil(total / PAGE_SIZE);
  if (pages <= 1) return null;
  return (
    <div className="flex items-center justify-between gap-3 text-caption text-muted-foreground">
      <span className="tabular-nums">{t('pageOf', { page, pages })}</span>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          {t('prev')}
        </Button>
        <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onPage(page + 1)}>
          {t('next')}
        </Button>
      </div>
    </div>
  );
}
