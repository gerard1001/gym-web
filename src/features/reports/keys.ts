import type { AttendanceReportQuery, RetentionQuery, RevenueQuery } from './api';

export const reportKeys = {
  all: ['reports'] as const,
  revenue: (q: RevenueQuery) => [...reportKeys.all, 'revenue', q] as const,
  retention: (q: RetentionQuery) => [...reportKeys.all, 'retention', q] as const,
  attendance: (q: AttendanceReportQuery) => [...reportKeys.all, 'attendance', q] as const,
  inactive: (days: number) => [...reportKeys.all, 'inactive', days] as const,
};
