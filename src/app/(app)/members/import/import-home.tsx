'use client';

import { ArrowLeft, Download, FileSpreadsheet, Upload } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { PageHeader } from '@/components/page-header';
import { ImportStatusBadge } from '@/components/status-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useCan, useMe } from '@/features/auth/queries';
import { importDownloads } from '@/features/imports/api';
import { useImports, useUploadImport } from '@/features/imports/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/utils';

const ACCEPT = '.xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv';

/** Start an import (drop or pick a file) and see earlier ones. */
export function ImportHome() {
  const t = useTranslations('imports');
  const canImport = useCan('members.import');
  const router = useRouter();
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const { data: jobs, isPending } = useImports();
  const upload = useUploadImport();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const send = (file: File | undefined) => {
    if (!file) return;
    upload.mutate(file, { onSuccess: (job) => router.push(`/members/import/${job.id}`) });
  };
  const uploadError = upload.error
    ? isApiError(upload.error) && upload.error.fieldErrors.file
      ? upload.error.fieldErrors.file
      : errorMessage(upload.error)
    : null;

  if (!canImport) {
    return (
      <Alert variant="info">
        <AlertDescription>{t('noAccess')}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/members">
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Link>
      </Button>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Button asChild variant="outline">
            <a href={importDownloads.template} download>
              <Download data-icon="inline-start" /> {t('template')}
            </a>
          </Button>
        }
      />

      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          send(e.dataTransfer.files[0]);
        }}
        disabled={upload.isPending}
        className={cn(
          'flex w-full flex-col items-center gap-3 rounded-2xl border-2 border-dashed bg-card px-6 py-12 text-center transition-colors',
          dragging ? 'border-primary bg-accent' : 'hover:border-brand-300',
        )}
      >
        <span className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
          {upload.isPending ? (
            <Upload className="size-6 animate-pulse" />
          ) : (
            <FileSpreadsheet className="size-6" />
          )}
        </span>
        <span className="text-title">{upload.isPending ? t('uploading') : t('drop')}</span>
        <span className="text-caption text-muted-foreground">{t('dropHint')}</span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => {
          send(e.target.files?.[0]);
          e.target.value = '';
        }}
      />
      {uploadError ? (
        <Alert variant="destructive">
          <AlertDescription>{uploadError}</AlertDescription>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>{t('history')}</CardTitle>
        </CardHeader>
        <CardContent>
          {isPending ? (
            <Skeleton className="h-24" />
          ) : !jobs?.length ? (
            <p className="text-body text-muted-foreground">{t('noHistory')}</p>
          ) : (
            <ul className="divide-y">
              {jobs.map((j) => (
                <li key={j.id}>
                  <Link
                    href={`/members/import/${j.id}`}
                    className="flex items-center gap-3 py-2.5 hover:bg-muted/50"
                  >
                    <FileSpreadsheet className="size-5 shrink-0 text-muted-foreground" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{j.fileName}</span>
                      <span className="block truncate text-caption text-muted-foreground">
                        {formatDateTime(j.createdAt, timezone)} · {t('rowsCount', { count: j.counts.total })}
                        {j.counts.imported ? ` · ${t('importedCount', { count: j.counts.imported })}` : ''}
                      </span>
                    </span>
                    <ImportStatusBadge status={j.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
