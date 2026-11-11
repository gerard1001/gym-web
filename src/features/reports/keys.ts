import type { AttendanceReportQuery, ProfitQuery, RetentionQuery, RevenueQuery } from './api';

export const reportKeys = {
  all: ['reports'] as const,
  revenue: (q: RevenueQuery) => [...reportKeys.all, 'revenue', q] as const,
  retention: (q: RetentionQuery) => [...reportKeys.all, 'retention', q] as const,
  profit: (q: ProfitQuery) => [...reportKeys.all, 'profit', q] as const,
  attendance: (q: AttendanceReportQuery) => [...reportKeys.all, 'attendance', q] as const,
  inactive: (days: number) => [...reportKeys.all, 'inactive', days] as const,
};
