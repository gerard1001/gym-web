import type { AttendanceListQuery, DoorLookup } from './api';

export const attendanceKeys = {
  all: ['attendance'] as const,
  lists: () => [...attendanceKeys.all, 'list'] as const,
  list: (q: AttendanceListQuery) => [...attendanceKeys.lists(), q] as const,
  status: (who: DoorLookup | null) => [...attendanceKeys.all, 'status', who] as const,
  qr: (memberId: string) => [...attendanceKeys.all, 'qr', memberId] as const,
};
