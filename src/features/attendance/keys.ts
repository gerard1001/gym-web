import type { AttendanceListQuery, DoorLookup } from './api';

export const attendanceKeys = {
  all: ['attendance'] as const,
  lists: () => [...attendanceKeys.all, 'list'] as const,
  list: (q: AttendanceListQuery) => [...attendanceKeys.lists(), q] as const,
  status: (who: DoorLookup | null, branchId?: string) =>
    [...attendanceKeys.all, 'status', who, branchId ?? null] as const,
  qr: (memberId: string) => [...attendanceKeys.all, 'qr', memberId] as const,
  now: (q: { hours?: number; branchId?: string }) => [...attendanceKeys.all, 'now', q] as const,
};
