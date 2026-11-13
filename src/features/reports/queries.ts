'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import {
  type AttendanceReportQuery,
  type ProfitQuery,
  type RetentionQuery,
  type RevenueQuery,
  reportsApi,
} from './api';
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

export function useAttendanceReport(query: AttendanceReportQuery, enabled = true) {
  return useQuery({
    queryKey: reportKeys.attendance(query),
    queryFn: () => reportsApi.attendance(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useInactiveMembers(days: number) {
  return useQuery({
    queryKey: reportKeys.inactive(days),
    queryFn: () => reportsApi.inactiveMembers(days),
    placeholderData: keepPreviousData,
  });
}

export function useProfitReport(query: ProfitQuery, enabled = true) {
  return useQuery({
    queryKey: reportKeys.profit(query),
    queryFn: () => reportsApi.profit(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}
