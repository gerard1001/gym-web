'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { type DashboardPeriod, dashboardApi } from './api';
import { dashboardKeys } from './keys';

export { dashboardKeys };

/** The home screen's figures. What's included depends on permissions (ops / finance may be null). */
export function useDashboard(period: DashboardPeriod) {
  return useQuery({
    queryKey: dashboardKeys.period(period),
    queryFn: () => dashboardApi.get(period),
    placeholderData: keepPreviousData,
    // the desk leaves this open all day
    refetchInterval: 2 * 60 * 1000,
  });
}
