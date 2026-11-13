import { api } from '@/lib/api/client';
import type {
  AttendanceReport,
  InactiveMembersReport,
  ProfitReport,
  RetentionReport,
  RevenueReport,
  attendanceReportQuerySchema,
  profitReportQuerySchema,
  retentionReportQuerySchema,
  revenueReportQuerySchema,
} from '@/shared';
import type { z } from 'zod';

export type RevenueQuery = Partial<z.input<typeof revenueReportQuerySchema>>;
export type RetentionQuery = Partial<z.input<typeof retentionReportQuerySchema>>;
export type ProfitQuery = Partial<z.input<typeof profitReportQuerySchema>>;
export type AttendanceReportQuery = Partial<z.input<typeof attendanceReportQuerySchema>>;

/** All need reports.view, except inactive members (members.view). */
export const reportsApi = {
  revenue: (query: RevenueQuery) => api.get<RevenueReport>('/reports/revenue', { query }),
  retention: (query: RetentionQuery) => api.get<RetentionReport>('/reports/retention', { query }),
  /** Cash basis: revenue when paid − expenses when paid. */
  profit: (query: ProfitQuery) => api.get<ProfitReport>('/reports/profit', { query }),
  attendance: (query: AttendanceReportQuery) => api.get<AttendanceReport>('/reports/attendance', { query }),
  /** Covered today but no visit for `days` days (or never). */
  inactiveMembers: (days: number) =>
    api.get<InactiveMembersReport>('/reports/inactive-members', { query: { days } }),
};
