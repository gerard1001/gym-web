'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { attendanceKeys } from '@/features/attendance/keys';
import { memberKeys } from '@/features/members/keys';

import {
  type ClassInput,
  type ClassUpdate,
  type SessionUpdate,
  type SessionsInput,
  type TimetableQuery,
  classesApi,
} from './api';
import { classKeys } from './keys';

export { classKeys };

export function useClasses(includeArchived = false) {
  return useQuery({
    queryKey: classKeys.list(includeArchived),
    queryFn: () => classesApi.list(includeArchived),
  });
}

export function useTimetable(query: TimetableQuery) {
  return useQuery({
    queryKey: classKeys.timetable(query),
    queryFn: () => classesApi.timetable(query),
    placeholderData: keepPreviousData,
  });
}

export function useClassSession(id: string) {
  return useQuery({ queryKey: classKeys.session(id), queryFn: () => classesApi.session(id) });
}

export function useMemberClassBookings(memberId: string, past = false) {
  return useQuery({
    queryKey: classKeys.memberBookings(memberId, past),
    queryFn: () => classesApi.memberBookings(memberId, past),
  });
}

/** Classes, sessions and bookings all feed the timetable's counts, so refresh the lot. */
function useInvalidateClasses() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: classKeys.all });
}

export function useSaveClass() {
  const invalidate = useInvalidateClasses();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: ClassInput | ClassUpdate }) =>
      id ? classesApi.update(id, body) : classesApi.create(body as ClassInput),
    onSuccess: invalidate,
  });
}

export function useCreateSessions(classId: string) {
  const invalidate = useInvalidateClasses();
  return useMutation({
    mutationFn: (body: SessionsInput) => classesApi.createSessions(classId, body),
    onSuccess: invalidate,
  });
}

export function useSessionMutations(sessionId: string) {
  const qc = useQueryClient();
  const invalidate = useInvalidateClasses();
  /** Attending checks the member in at the door too. */
  const invalidateVisits = () =>
    Promise.all([
      invalidate(),
      qc.invalidateQueries({ queryKey: attendanceKeys.all }),
      qc.invalidateQueries({ queryKey: memberKeys.all }),
    ]);
  return {
    update: useMutation({
      mutationFn: (body: SessionUpdate) => classesApi.updateSession(sessionId, body),
      onSuccess: invalidate,
    }),
    cancel: useMutation({
      mutationFn: (reason: string) => classesApi.cancelSession(sessionId, reason),
      onSuccess: invalidate,
    }),
    book: useMutation({
      mutationFn: (memberId: string) => classesApi.book(sessionId, memberId),
      onSuccess: invalidate,
    }),
    cancelBooking: useMutation({
      mutationFn: (bookingId: string) => classesApi.cancelBooking(sessionId, bookingId),
      onSuccess: invalidate,
    }),
    attend: useMutation({
      mutationFn: ({ bookingId, override }: { bookingId: string; override?: { reason: string } }) =>
        classesApi.attend(sessionId, bookingId, override ? { override } : {}),
      onSuccess: invalidateVisits,
    }),
    noShow: useMutation({
      mutationFn: (bookingId: string) => classesApi.noShow(sessionId, bookingId),
      onSuccess: invalidate,
    }),
  };
}

/**
 * Booking actions when the session varies per row (the member calendar): Came, No-show, Cancel.
 * Came checks the member in too, so visits, the member and the calendar refresh.
 */
export function useBookingActions() {
  const qc = useQueryClient();
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: classKeys.all }),
      qc.invalidateQueries({ queryKey: attendanceKeys.all }),
      qc.invalidateQueries({ queryKey: memberKeys.all }),
    ]);
  type Ids = { sessionId: string; bookingId: string };
  return {
    attend: useMutation({
      mutationFn: ({ sessionId, bookingId, override }: Ids & { override?: { reason: string } }) =>
        classesApi.attend(sessionId, bookingId, override ? { override } : {}),
      onSuccess: refresh,
    }),
    noShow: useMutation({
      mutationFn: ({ sessionId, bookingId }: Ids) => classesApi.noShow(sessionId, bookingId),
      onSuccess: refresh,
    }),
    cancel: useMutation({
      mutationFn: ({ sessionId, bookingId }: Ids) => classesApi.cancelBooking(sessionId, bookingId),
      onSuccess: refresh,
    }),
  };
}
