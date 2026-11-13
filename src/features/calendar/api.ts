import { api } from '@/lib/api/client';
import type { RenewalsCalendar, renewalsCalendarQuerySchema } from '@/shared';
import type { z } from 'zod';

export type RenewalsQuery = Partial<z.input<typeof renewalsCalendarQuerySchema>>;

/** Who is due when: memberships ending per day (default next 30 days, at most 92). */
export const calendarApi = {
  renewals: (query: RenewalsQuery) => api.get<RenewalsCalendar>('/calendar/renewals', { query }),
};
