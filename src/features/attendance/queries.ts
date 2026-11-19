'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/features/dashboard/keys';
import { memberKeys } from '@/features/members/keys';
import { messagingKeys } from '@/features/messaging/keys';
import { reportKeys } from '@/features/reports/keys';

import {
  type AttendanceListQuery,
  type CheckInInput,
  type DoorLookup,
  type PastVisitInput,
  attendanceApi,
} from './api';
import { attendanceKeys } from './keys';

export { attendanceKeys };

export function useAttendance(query: AttendanceListQuery) {
  return useQuery({
    queryKey: attendanceKeys.list(query),
    queryFn: () => attendanceApi.list(query),
    placeholderData: keepPreviousData,
  });
}

/** Who is in the gym now. Live events (topic 'attendance') refresh it; the minutes tick every minute. */
export function useAttendanceNow(query: { hours?: number; branchId?: string } = {}) {
  return useQuery({
    queryKey: attendanceKeys.now(query),
    queryFn: () => attendanceApi.now(query),
    refetchInterval: 60_000,
  });
}

/** The door's answer for one member (nothing is recorded). Pass null to stay idle. */
export function useDoorStatus(who: DoorLookup | null, branchId?: string) {
  return useQuery({
    queryKey: attendanceKeys.status(who, branchId),
    queryFn: ({ signal }) => attendanceApi.status(who!, branchId, signal),
    enabled: !!who,
    retry: false,
    staleTime: 0,
  });
}

/** A visit changes the log, the member's last visit and visit-pack count, and the reports. */
function useInvalidateVisits() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: attendanceKeys.all }),
      qc.invalidateQueries({ queryKey: memberKeys.all }),
      qc.invalidateQueries({ queryKey: reportKeys.all }),
      qc.invalidateQueries({ queryKey: dashboardKeys.all }),
    ]);
}

export function useCheckIn() {
  const invalidate = useInvalidateVisits();
  return useMutation({
    mutationFn: (body: CheckInInput) => attendanceApi.checkIn(body),
    onSuccess: invalidate,
  });
}

export function useAddPastVisit() {
  const invalidate = useInvalidateVisits();
  return useMutation({
    mutationFn: (body: PastVisitInput) => attendanceApi.addPastVisit(body),
    onSuccess: invalidate,
  });
}

export function useVoidVisit() {
  const invalidate = useInvalidateVisits();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => attendanceApi.void(id, reason),
    onSuccess: invalidate,
  });
}

export function useCheckOut() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => attendanceApi.checkOut(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: attendanceKeys.lists() }),
  });
}

export function useMemberQr(memberId: string, enabled = true) {
  return useQuery({
    queryKey: attendanceKeys.qr(memberId),
    queryFn: () => attendanceApi.qrStatus(memberId),
    enabled,
  });
}

export function useQrMutations(memberId: string) {
  const qc = useQueryClient();
  const onSuccess = () => qc.invalidateQueries({ queryKey: attendanceKeys.qr(memberId) });
  return {
    issue: useMutation({ mutationFn: () => attendanceApi.issueQr(memberId), onSuccess }),
    revoke: useMutation({ mutationFn: () => attendanceApi.revokeQr(memberId), onSuccess }),
    /** The message shows in the log; the code is replaced either way. */
    send: useMutation({
      mutationFn: () => attendanceApi.sendQr(memberId),
      onSuccess: () => Promise.all([onSuccess(), qc.invalidateQueries({ queryKey: messagingKeys.all })]),
    }),
  };
}
