import { api } from '@/lib/api/client';
import type {
  ClassAttendResponse,
  ClassBooking,
  ClassBookingCreated,
  ClassSessionDetail,
  ClassSessionsCreated,
  ClassTimetable,
  GymClass,
  GymClassListItem,
  MemberClassBooking,
  attendBookingSchema,
  classSessionsQuerySchema,
  createClassSessionsSchema,
  gymClassSchema,
  updateClassSessionSchema,
  updateGymClassSchema,
} from '@/shared';
import type { z } from 'zod';

export type ClassInput = z.input<typeof gymClassSchema>;
export type ClassUpdate = z.input<typeof updateGymClassSchema>;
export type SessionsInput = z.input<typeof createClassSessionsSchema>;
export type SessionUpdate = z.input<typeof updateClassSessionSchema>;
export type AttendInput = z.input<typeof attendBookingSchema>;
/** Query strings are strings: `includeCancelled` is 'true' | 'false'. */
export type TimetableQuery = Partial<z.input<typeof classSessionsQuerySchema>>;

export const classesApi = {
  /** A plain array (not paginated). */
  list: (includeArchived = false) =>
    api.get<GymClassListItem[]>('/classes', { query: { includeArchived: includeArchived || undefined } }),
  get: (id: string) => api.get<GymClass>(`/classes/${id}`),
  create: (body: ClassInput) => api.post<GymClass>('/classes', body),
  update: (id: string, body: ClassUpdate) => api.patch<GymClass>(`/classes/${id}`, body),
  /** One session, or weekly ones with `repeat` (up to 100). */
  createSessions: (classId: string, body: SessionsInput) =>
    api.post<ClassSessionsCreated>(`/classes/${classId}/sessions`, body),

  timetable: (query: TimetableQuery) => api.get<ClassTimetable>('/class-sessions', { query }),
  session: (id: string) => api.get<ClassSessionDetail>(`/class-sessions/${id}`),
  updateSession: (id: string, body: SessionUpdate) =>
    api.patch<ClassSessionDetail>(`/class-sessions/${id}`, body),
  cancelSession: (id: string, reason: string) =>
    api.post<ClassSessionDetail>(`/class-sessions/${id}/cancel`, { reason }),

  book: (sessionId: string, memberId: string) =>
    api.post<ClassBookingCreated>(`/class-sessions/${sessionId}/bookings`, { memberId }),
  cancelBooking: (sessionId: string, bookingId: string) =>
    api.delete<ClassSessionDetail>(`/class-sessions/${sessionId}/bookings/${bookingId}`),
  /**
   * Marks attended and checks them in at the door (door rules apply). Refused → 200 with the
   * booking unchanged and checkIn.outcome REFUSED; resend with override.reason (attendance.override).
   */
  attend: (sessionId: string, bookingId: string, body: AttendInput = {}) =>
    api.post<ClassAttendResponse>(`/class-sessions/${sessionId}/bookings/${bookingId}/attend`, body),
  noShow: (sessionId: string, bookingId: string) =>
    api.post<ClassBooking>(`/class-sessions/${sessionId}/bookings/${bookingId}/no-show`),

  memberBookings: (memberId: string, past = false) =>
    api.get<MemberClassBooking[]>(`/members/${memberId}/class-bookings`, {
      query: { past: past || undefined },
    }),
};
