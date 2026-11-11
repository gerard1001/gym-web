import { api } from '@/lib/api/client';
import type { RetentionReport, RevenueReport, retentionReportQuerySchema, revenueReportQuerySchema } from '@/shared';
import type { z } from 'zod';

export type RevenueQuery = Partial<z.input<typeof revenueReportQuerySchema>>;
export type RetentionQuery = Partial<z.input<typeof retentionReportQuerySchema>>;

/** All need reports.view. */
export const reportsApi = {
  revenue: (query: RevenueQuery) => api.get<RevenueReport>('/reports/revenue', { query }),
  retention: (query: RetentionQuery) => api.get<RetentionReport>('/reports/retention', { query }),
};
