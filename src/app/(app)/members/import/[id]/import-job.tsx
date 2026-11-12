'use client';

import {
  ArrowLeft,
  Columns3,
  Download,
  FileSpreadsheet,
  Pencil,
  Play,
  SkipForward,
  TriangleAlert,
  Undo2,
  Users,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Money } from '@/components/money';
import { PageHeader } from '@/components/page-header';
import { ImportRowStatusBadge, ImportStatusBadge } from '@/components/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMe } from '@/features/auth/queries';
import { importDownloads } from '@/features/imports/api';
import {
  useCancelImport,
  useImportJob,
  useImportRows,
  useInvalidateAfterImport,
  useRunImport,
  useUpdateImportRow,
} from '@/features/imports/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate, formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ImportField, ImportJobDetail, ImportRowView } from '@/shared';

import { MappingStep } from './mapping-step';
import { PlanChoices } from './plan-choices';
import { cellValue, RowFixDialog } from './row-fix-dialog';

const FILTERS = ['PROBLEMS', 'VALID', 'DUPLICATE', 'SKIPPED', 'IMPORTED', 'all'] as const;
type Filter = (typeof FILTERS)[number];

/** How many rows a run would import with the current choices. */
const toImport = (job: ImportJobDetail) =>
  job.counts.valid + (job.options?.duplicates === 'IMPORT' ? job.counts.duplicate : 0);

export function ImportJob() {
  const t = useTranslations('imports.job');
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: job, isPending } = useImportJob(id);
  const [remap, setRemap] = useState(false);
  const run = useRunImport(id);
  const cancel = useCancelImport(id);
  const invalidateAfter = useInvalidateAfterImport();
  const lastStatus = useRef(job?.status);

  // when a background run finishes, everything it created shows up elsewhere
  useEffect(() => {
    if (!job) return;
    if (lastStatus.current === 'IMPORTING' && job.status !== 'IMPORTING') {
      void invalidateAfter();
      if (job.status === 'COMPLETED') toast.success(t('doneToast', { count: job.counts.imported }));
    }
    lastStatus.current = job.status;
  }, [job, invalidateAfter, t]);

  if (isPending || !job) return <Skeleton className="h-[32rem] rounded-2xl" />;

  const status = job.status;
  const mapping = status === 'UPLOADED' || remap;
  const finished = status === 'COMPLETED' || status === 'COMPLETED_WITH_ERRORS';
  const editable = status === 'VALIDATED' || status === 'COMPLETED_WITH_ERRORS';
  const canCancel = (status === 'UPLOADED' || status === 'VALIDATED') && job.counts.imported === 0;
  const count = toImport(job);
  const problems = job.counts.invalid + job.counts.failed + job.counts.duplicate + job.counts.skipped;

  const start = () =>
    run.mutate(undefined, {
      onSuccess: () => toast.info(t('started')),
      onError: (err) => toast.error(errorMessage(err)),
    });

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/members/import">
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Link>
      </Button>
      <PageHeader
        eyebrow={<ImportStatusBadge status={status} />}
        title={job.fileName}
        description={t('rows', { count: job.counts.total, columns: job.headers.length })}
        actions={
          <>
            {editable && !remap && job.counts.imported === 0 ? (
              <Button variant="outline" onClick={() => setRemap(true)}>
                <Columns3 data-icon="inline-start" /> {t('changeColumns')}
              </Button>
            ) : null}
            {canCancel ? (
              <Button
                variant="ghost"
                loading={cancel.isPending}
                onClick={() =>
                  cancel.mutate(undefined, {
                    onSuccess: () => {
                      toast.success(t('cancelled'));
                      router.push('/members/import');
                    },
                    onError: (err) => toast.error(errorMessage(err)),
                  })
                }
              >
                {cancel.isPending ? null : <X data-icon="inline-start" />} {t('cancel')}
              </Button>
            ) : null}
          </>
        }
      />

      {status === 'CANCELLED' ? (
        <Alert variant="neutral">
          <AlertTitle>{t('cancelledTitle')}</AlertTitle>
        </Alert>
      ) : status === 'FAILED' ? (
        <Alert variant="destructive">
          <AlertTitle>{t('failedTitle')}</AlertTitle>
          <AlertDescription>
            {job.error ? <p>{job.error}</p> : null}
            <Button size="sm" variant="outline" className="mt-2" loading={run.isPending} onClick={start}>
              {run.isPending ? null : <Play data-icon="inline-start" />} {t('tryAgain')}
            </Button>
          </AlertDescription>
        </Alert>
      ) : mapping ? (
        <MappingStep job={job} onDone={() => setRemap(false)} />
      ) : (
        <>
          {status === 'IMPORTING' ? <Running job={job} /> : null}
          {finished ? (
            <Alert variant={status === 'COMPLETED' ? 'success' : 'warning'}>
              <Users />
              <AlertTitle>{t('doneTitle', { count: job.counts.imported })}</AlertTitle>
              <AlertDescription>
                <p>
                  {status === 'COMPLETED_WITH_ERRORS'
                    ? t('doneWithErrors', { failed: job.counts.failed })
                    : t('doneBody')}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link href="/members">{t('seeMembers')}</Link>
                  </Button>
                  {problems ? (
                    <Button asChild size="sm" variant="outline">
                      <a href={importDownloads.problems(job.id)} download>
                        <Download data-icon="inline-start" /> {t('problemsCsv')}
                      </a>
                    </Button>
                  ) : null}
                </div>
              </AlertDescription>
            </Alert>
          ) : null}

          <Counts job={job} />
          <PlanChoices
            key={JSON.stringify(job.plans)}
            job={job}
            disabled={!editable || job.counts.imported > 0}
          />
          <Rows job={job} editable={editable} />

          {editable ? (
            <div className="sticky bottom-20 z-10 flex flex-wrap items-center justify-end gap-3 rounded-2xl bg-card/95 p-3 ring-1 ring-foreground/8 backdrop-blur lg:bottom-4">
              {status === 'VALIDATED' && problems ? (
                <Button asChild variant="ghost">
                  <a href={importDownloads.problems(job.id)} download>
                    <Download data-icon="inline-start" /> {t('problemsCsv')}
                  </a>
                </Button>
              ) : null}
              {job.counts.invalid ? (
                <span className="flex items-center gap-1.5 text-caption font-semibold text-warning-soft-foreground">
                  <TriangleAlert className="size-4 shrink-0" />{' '}
                  {t('invalidLeft', { count: job.counts.invalid })}
                </span>
              ) : (
                <span className="text-caption text-muted-foreground">{t('allChecked')}</span>
              )}
              <Button size="lg" variant="pop" disabled={count === 0} loading={run.isPending} onClick={start}>
                {run.isPending ? null : <Play data-icon="inline-start" />}
                {status === 'COMPLETED_WITH_ERRORS' ? t('runAgain', { count }) : t('run', { count })}
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function Running({ job }: { job: ImportJobDetail }) {
  const t = useTranslations('imports.job');
  const target = Math.max(toImport(job) + job.counts.imported, 1);
  const done = job.counts.imported + job.counts.failed;
  return (
    <Card>
      <CardContent className="space-y-3">
        <p className="flex items-center gap-2 font-semibold">
          <FileSpreadsheet className="size-5 animate-pulse" /> {t('running', { done, total: target })}
        </p>
        <Progress value={Math.min(100, (done / target) * 100)} />
        <p className="text-caption text-muted-foreground">{t('runningHint')}</p>
      </CardContent>
    </Card>
  );
}

function Counts({ job }: { job: ImportJobDetail }) {
  const t = useTranslations('imports.counts');
  const c = job.counts;
  return (
    <div className="flex flex-wrap gap-2">
      <Badge variant="success" className="h-7">
        {t('valid', { count: c.valid })}
      </Badge>
      {c.invalid ? (
        <Badge variant="destructive" className="h-7">
          {t('invalid', { count: c.invalid })}
        </Badge>
      ) : null}
      {c.duplicate ? (
        <Badge variant="warning" className="h-7">
          {t('duplicate', { count: c.duplicate })}
        </Badge>
      ) : null}
      {c.skipped ? (
        <Badge variant="neutral" className="h-7">
          {t('skipped', { count: c.skipped })}
        </Badge>
      ) : null}
      {c.imported ? (
        <Badge variant="info" className="h-7">
          {t('imported', { count: c.imported })}
        </Badge>
      ) : null}
      {c.failed ? (
        <Badge variant="destructive" className="h-7">
          {t('failed', { count: c.failed })}
        </Badge>
      ) : null}
    </div>
  );
}

function Rows({ job, editable }: { job: ImportJobDetail; editable: boolean }) {
  const t = useTranslations('imports.rows');
  const tf = useTranslations('imports.fields');
  const fieldLabel = (field: string) => (tf.has(field as ImportField) ? tf(field as ImportField) : field);
  const { data: me } = useMe();
  const currency = me?.tenant?.currency ?? 'RWF';
  const hasProblems = job.counts.invalid + job.counts.failed + job.counts.duplicate > 0;
  const [filter, setFilter] = useState<Filter>(
    hasProblems ? 'PROBLEMS' : job.counts.imported ? 'IMPORTED' : 'VALID',
  );
  const [page, setPage] = useState(1);
  const { data, isPending, isFetching } = useImportRows(job.id, {
    status: filter === 'all' ? undefined : filter,
    page,
    pageSize: 50,
  });
  const update = useUpdateImportRow(job.id);
  const [fixing, setFixing] = useState<ImportRowView | null>(null);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  const skip = (row: ImportRowView, on: boolean) =>
    update.mutate(
      { rowNumber: row.rowNumber, body: { skip: on } },
      { onError: (err) => toast.error(errorMessage(err)) },
    );

  return (
    <Card>
      <CardHeader className="flex flex-wrap items-center justify-between gap-3">
        <CardTitle>{t('title')}</CardTitle>
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          className="flex-wrap"
          value={filter}
          onValueChange={(v) => {
            if (!v) return;
            setFilter(v as Filter);
            setPage(1);
          }}
        >
          {FILTERS.map((f) => (
            <ToggleGroupItem key={f} value={f} className="px-2.5">
              {t(`filters.${f}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CardHeader>
      <CardContent className={cn('transition-opacity', isFetching && 'opacity-60')}>
        {isPending || !data ? (
          <Skeleton className="h-48" />
        ) : !data.items.length ? (
          <p className="text-body text-muted-foreground">{t('empty')}</p>
        ) : (
          <>
            <ul className="divide-y">
              {data.items.map((row) => {
                const n = row.normalized;
                const name = n?.fullName ?? cellValue(row, 'fullName', job);
                const phone = n?.phone ? formatPhone(n.phone) : cellValue(row, 'phone', job);
                const problems = Object.entries(row.errors ?? {});
                const busy = update.isPending && update.variables?.rowNumber === row.rowNumber;
                return (
                  <li key={row.rowNumber} className="flex flex-wrap items-start gap-3 py-3 sm:flex-nowrap">
                    <span className="w-10 shrink-0 pt-0.5 text-right text-caption text-muted-foreground tabular-nums">
                      {row.rowNumber}
                    </span>
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="truncate font-semibold">
                        {row.memberId ? (
                          <Link href={`/members/${row.memberId}`} className="hover:underline">
                            {name || '—'}
                          </Link>
                        ) : (
                          name || '—'
                        )}
                        <span className="ml-2 font-normal text-muted-foreground tabular-nums">{phone}</span>
                      </p>
                      {n?.membership ? (
                        <p className="truncate text-caption text-muted-foreground">
                          {n.membership.planName} · {formatDate(n.membership.startDate)} –{' '}
                          {formatDate(n.membership.endDate)}
                          {n.payment ? (
                            <>
                              {' · '}
                              {t('paid')} <Money amount={n.payment.amount} currency={currency} />
                            </>
                          ) : null}
                        </p>
                      ) : null}
                      {row.duplicateOf ? (
                        <p className="text-caption text-warning-soft-foreground">
                          {t('duplicateOf', { of: row.duplicateOf })}
                        </p>
                      ) : null}
                      {problems.map(([field, msg]) => (
                        <p key={field} className="text-caption text-destructive-soft-foreground">
                          {field === '_' ? msg : t('problem', { field: fieldLabel(field), message: msg })}
                        </p>
                      ))}
                    </div>
                    <ImportRowStatusBadge status={row.status} className="shrink-0" />
                    {editable && row.status !== 'IMPORTED' ? (
                      <div className="flex shrink-0 gap-1">
                        {row.status !== 'SKIPPED' ? (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t('fix')}
                            onClick={() => setFixing(row)}
                          >
                            <Pencil />
                          </Button>
                        ) : null}
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          loading={busy}
                          aria-label={row.status === 'SKIPPED' ? t('include') : t('skip')}
                          onClick={() => skip(row, row.status !== 'SKIPPED')}
                        >
                          {busy ? null : row.status === 'SKIPPED' ? <Undo2 /> : <SkipForward />}
                        </Button>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {pages > 1 ? (
              <div className="mt-3 flex items-center justify-end gap-2 text-caption">
                <span className="text-muted-foreground">{t('page', { page, pages })}</span>
                <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  {t('previous')}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pages}
                  onClick={() => setPage(page + 1)}
                >
                  {t('next')}
                </Button>
              </div>
            ) : null}
          </>
        )}
      </CardContent>
      {fixing ? <RowFixDialog job={job} row={fixing} onClose={() => setFixing(null)} /> : null}
    </Card>
  );
}
