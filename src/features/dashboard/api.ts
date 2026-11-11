import { api } from '@/lib/api/client';
import type { CalendarDate, DashboardResponse } from '@/shared';

export type DashboardPeriod = { from?: CalendarDate; to?: CalendarDate };

export const dashboardApi = {
  /** Without from/to the backend uses the current month (gym timezone). */
  get: (period: DashboardPeriod) => api.get<DashboardResponse>('/dashboard', { query: period }),
};
