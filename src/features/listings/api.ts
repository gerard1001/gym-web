import type { z } from 'zod';

import { api } from '@/lib/api/client';
import type {
  AdminListingReport,
  AdminListingRow,
  AdminListingSummary,
  ListingFilter,
  Paginated,
  PublicGymDetail,
  resolveListingReportSchema,
} from '@/shared';

export type ListingQuery = { status?: ListingFilter; q?: string; page?: number; pageSize?: number };
export type ListingReportQuery = {
  status?: 'OPEN' | 'RESOLVED';
  tenantId?: string;
  page?: number;
  pageSize?: number;
};
export type ResolveReportInput = z.input<typeof resolveListingReportSchema>;

/** Platform admins: gyms asking to appear in the public directory, and what visitors reported. */
export const listingsApi = {
  list: (query: ListingQuery) => api.get<Paginated<AdminListingRow>>('/admin/listings', { query }),
  summary: () => api.get<AdminListingSummary>('/admin/listings/summary'),
  get: (tenantId: string) => api.get<AdminListingRow>(`/admin/listings/${tenantId}`),
  /** The gym page as visitors would see it (image links are signed for about an hour). */
  preview: (tenantId: string) => api.get<PublicGymDetail>(`/admin/listings/${tenantId}/preview`),
  approve: (tenantId: string) => api.post<AdminListingRow>(`/admin/listings/${tenantId}/approve`),
  reject: (tenantId: string, reason: string) =>
    api.post<AdminListingRow>(`/admin/listings/${tenantId}/reject`, { reason }),
  hide: (tenantId: string, reason: string) =>
    api.post<AdminListingRow>(`/admin/listings/${tenantId}/hide`, { reason }),
  unhide: (tenantId: string) => api.post<AdminListingRow>(`/admin/listings/${tenantId}/unhide`),
  reports: (query: ListingReportQuery) =>
    api.get<Paginated<AdminListingReport>>('/admin/listing-reports', { query }),
  resolveReport: (id: string, body: ResolveReportInput) =>
    api.post<AdminListingReport>(`/admin/listing-reports/${id}/resolve`, body),
};
