'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { type RenewalsQuery, calendarApi } from './api';
import { calendarKeys } from './keys';

export { calendarKeys };

export function useRenewalsCalendar(query: RenewalsQuery) {
  return useQuery({
    queryKey: calendarKeys.renewals(query),
    queryFn: () => calendarApi.renewals(query),
    placeholderData: keepPreviousData,
  });
}
