'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { gymLifecycleKeys } from '@/features/gym-lifecycle/keys';
import { refreshPublicSite } from '@/features/public/actions';

import { type ListingQuery, type ListingReportQuery, type ResolveReportInput, listingsApi } from './api';
import { listingKeys } from './keys';

export { listingKeys };
export type { ListingQuery, ListingReportQuery } from './api';

export const useListings = (query: ListingQuery) =>
  useQuery({
    queryKey: listingKeys.list(query),
    queryFn: () => listingsApi.list(query),
    placeholderData: keepPreviousData,
  });

/** Counts for the tabs and the admin nav (to review = pending + open reports). */
export const useListingSummary = () =>
  useQuery({ queryKey: listingKeys.summary(), queryFn: listingsApi.summary, refetchInterval: 60_000 });

export const useListing = (tenantId: string) =>
  useQuery({ queryKey: listingKeys.one(tenantId), queryFn: () => listingsApi.get(tenantId) });

/** The gym page to review. Its image links expire after about an hour, so it is refetched before then. */
export const useListingPreview = (tenantId: string) =>
  useQuery({
    queryKey: listingKeys.preview(tenantId),
    queryFn: () => listingsApi.preview(tenantId),
    staleTime: 20 * 60_000,
    gcTime: 30 * 60_000,
  });

export const useListingReports = (query: ListingReportQuery) =>
  useQuery({
    queryKey: listingKeys.reports(query),
    queryFn: () => listingsApi.reports(query),
    placeholderData: keepPreviousData,
  });

/** Approve, reject, hide, unhide, resolve a report: every list and count refreshes, and so does the public site. */
export function useListingDecisions() {
  const qc = useQueryClient();
  const onSuccess = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: listingKeys.all }),
      qc.invalidateQueries({ queryKey: gymLifecycleKeys.all }),
      refreshPublicSite(),
    ]);
  return {
    approve: useMutation({ mutationFn: listingsApi.approve, onSuccess }),
    reject: useMutation({
      mutationFn: ({ tenantId, reason }: { tenantId: string; reason: string }) =>
        listingsApi.reject(tenantId, reason),
      onSuccess,
    }),
    hide: useMutation({
      mutationFn: ({ tenantId, reason }: { tenantId: string; reason: string }) =>
        listingsApi.hide(tenantId, reason),
      onSuccess,
    }),
    unhide: useMutation({ mutationFn: listingsApi.unhide, onSuccess }),
    resolveReport: useMutation({
      mutationFn: ({ id, body }: { id: string; body: ResolveReportInput }) =>
        listingsApi.resolveReport(id, body),
      onSuccess,
    }),
  };
}
