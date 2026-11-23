'use client';

import { ArrowLeft, Eye } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Skeleton } from '@/components/ui/skeleton';
import { useListing, useListingPreview, useListingReports } from '@/features/listings/queries';
import { errorMessage } from '@/lib/api/errors';

import { GymPage } from '../../../(site)/(pages)/gyms/[slug]/gym-page';
import { ListingCard, ReportCard } from '../listings';

/**
 * One gym's listing: who asked and what its page has, the decision buttons, any open reports, then
 * the gym page exactly as visitors would see it once approved.
 */
export function ListingReview({ tenantId }: { tenantId: string }) {
  const t = useTranslations('admin.listings');
  const row = useListing(tenantId);
  const preview = useListingPreview(tenantId);
  const reports = useListingReports({ status: 'OPEN', tenantId, pageSize: 20 });

  return (
    <div className="space-y-6">
      <Link
        href="/admin/listings"
        className="inline-flex items-center gap-1.5 text-caption font-semibold text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> {t('back')}
      </Link>

      {row.isPending ? (
        <Skeleton className="h-44 rounded-2xl" />
      ) : row.error || !row.data ? (
        <p className="rounded-2xl border bg-card p-5 text-body text-muted-foreground">
          {row.error ? errorMessage(row.error) : t('notFound')}
        </p>
      ) : (
        <ListingCard gym={row.data} reviewing />
      )}

      {reports.data?.items.length ? (
        <section className="space-y-3" aria-labelledby="open-reports">
          <h2 id="open-reports" className="text-title">
            {t('openReports', { count: reports.data.total })}
          </h2>
          <ul className="space-y-3">
            {reports.data.items.map((r) => (
              <li key={r.id}>
                <ReportCard report={r} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="preview" className="overflow-hidden rounded-2xl border bg-background">
        <h2
          id="preview"
          className="flex items-center gap-2 border-b bg-card px-4 py-3 text-caption font-semibold text-muted-foreground sm:px-5"
        >
          <Eye className="size-4" aria-hidden /> {row.data?.live ? t('previewLive') : t('previewTitle')}
        </h2>
        {preview.isPending ? (
          <Skeleton className="m-4 h-96 rounded-2xl" />
        ) : preview.data ? (
          <div className="pb-8">
            <GymPage gym={preview.data} promotions={[]} preview />
          </div>
        ) : (
          <p className="p-5 text-body text-muted-foreground">
            {preview.error ? errorMessage(preview.error) : t('noPreview')}
          </p>
        )}
      </section>
    </div>
  );
}
