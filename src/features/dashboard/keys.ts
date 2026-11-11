import type { DashboardPeriod } from './api';

export const dashboardKeys = {
  all: ['dashboard'] as const,
  period: (p: DashboardPeriod) => [...dashboardKeys.all, p] as const,
};
