import { api } from '@/lib/api/client';
import type {
  AttendanceItem,
  AttendanceList,
  AttendanceNow,
  CheckInResponse,
  DoorView,
  MemberQrIssued,
  MemberQrRevoked,
  MemberQrSent,
  MemberQrStatus,
  attendanceListQuerySchema,
  addPastVisitSchema,
  checkInSchema,
} from '@/shared';
import type { z } from 'zod';

export type AttendanceListQuery = Partial<z.input<typeof attendanceListQuerySchema>>;
export type CheckInInput = z.input<typeof checkInSchema>;
export type PastVisitInput = z.input<typeof addPastVisitSchema>;
/** Who is at the door: picked from search, or a scanned QR text. */
export type DoorLookup = { memberId: string } | { qr: string };

export const attendanceApi = {
  /** What the door would say, without recording anything. */
  /** `branchId` = the desk's branch, so opening hours match the check-in. */
  status: (who: DoorLookup, branchId?: string, signal?: AbortSignal) =>
    api.get<DoorView>('/attendance/status', { query: { ...who, branchId }, signal }),
  /** Always 200: CHECKED_IN, ALREADY_IN or REFUSED (a refusal is recorded too). */
  checkIn: (body: CheckInInput) => api.post<CheckInResponse>('/attendance/check-in', body),
  /** A visit that happened but wasn't recorded (up to 60 days back). 409 DUPLICATE_VISIT. */
  addPastVisit: (body: PastVisitInput) => api.post<AttendanceItem>('/attendance/manual', body),
  list: (query: AttendanceListQuery) => api.get<AttendanceList>('/attendance', { query }),
  /** Checked in within `hours` and not checked out. */
  now: (query: { hours?: number; branchId?: string }) => api.get<AttendanceNow>('/attendance/now', { query }),
  void: (id: string, reason: string) => api.post<AttendanceItem>(`/attendance/${id}/void`, { reason }),
  checkOut: (id: string) => api.post<AttendanceItem>(`/attendance/${id}/check-out`),
  qrStatus: (memberId: string) => api.get<MemberQrStatus>(`/members/${memberId}/qr-code`),
  /** Issues a new code (the old one stops working). The text is returned only now. */
  issueQr: (memberId: string) => api.post<MemberQrIssued>(`/members/${memberId}/qr-code`),
  revokeQr: (memberId: string) => api.delete<MemberQrRevoked>(`/members/${memberId}/qr-code`),
  /** Makes a NEW code (older cards stop working) and sends it as a WhatsApp image; `qr` is returned too. */
  sendQr: (memberId: string) => api.post<MemberQrSent>(`/members/${memberId}/qr-code/send`),
};
