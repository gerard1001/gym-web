'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { type RetentionQuery, type RevenueQuery, reportsApi } from './api';
import { reportKeys } from './keys';

export { reportKeys };

export function useRevenueReport(query: RevenueQuery, enabled = true) {
  return useQuery({
    queryKey: reportKeys.revenue(query),
    queryFn: () => reportsApi.revenue(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useRetentionReport(query: RetentionQuery, enabled = true) {
  return useQuery({
    queryKey: reportKeys.retention(query),
    queryFn: () => reportsApi.retention(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}
