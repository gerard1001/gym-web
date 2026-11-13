import type { TimetableQuery } from './api';

export const classKeys = {
  all: ['classes'] as const,
  list: (includeArchived: boolean) => [...classKeys.all, 'list', { includeArchived }] as const,
  detail: (id: string) => [...classKeys.all, 'detail', id] as const,
  timetable: (q: TimetableQuery) => [...classKeys.all, 'timetable', q] as const,
  session: (id: string) => [...classKeys.all, 'session', id] as const,
  memberBookings: (memberId: string, past: boolean) =>
    [...classKeys.all, 'member', memberId, { past }] as const,
};
