import { api, qs } from '@/lib/api/client';

import type { CalendarRange } from './keys';
import type {
  memberPrintQuerySchema,
  DuplicateCheckResponse,
  MemberCreated,
  MemberCalendar,
  MemberDetail,
  MemberIdResponse,
  MemberListItem,
  MemberSearchResult,
  MemberListQuery,
  MemberNote,
  OkResponse,
  Paginated,
  createMemberSchema,
  updateMemberSchema,
} from '@/shared';
import type { z } from 'zod';

export type MemberCreateInput = z.input<typeof createMemberSchema>;
export type MemberUpdateInput = z.input<typeof updateMemberSchema> & { confirmDuplicate?: boolean };

export const membersApi = {
  list: (query: Partial<MemberListQuery>) => api.get<Paginated<MemberListItem>>('/members', { query }),
  /** Quick search for ⌘K and pickers (max 8, archived excluded, balance always 0). */
  search: (q: string, signal?: AbortSignal) =>
    api.get<MemberSearchResult[]>('/members/search', { query: { q }, signal }),
  get: (id: string) => api.get<MemberDetail>(`/members/${id}`),
  /** Day by day: covered / frozen / none, visits, classes, payments (at most 400 days). */
  calendar: (id: string, range: CalendarRange) =>
    api.get<MemberCalendar>(`/members/${id}/calendar`, { query: range }),
  checkDuplicate: (phone: string, excludeId?: string) =>
    api.post<DuplicateCheckResponse>('/members/check-duplicate', { phone, excludeId }),
  create: (body: MemberCreateInput) => api.post<MemberCreated>('/members', body),
  update: (id: string, body: MemberUpdateInput) => api.patch<MemberIdResponse>(`/members/${id}`, body),
  archive: (id: string, reason?: string | null) =>
    api.post<MemberIdResponse>(`/members/${id}/archive`, { reason }),
  restore: (id: string) => api.post<MemberIdResponse>(`/members/${id}/restore`),
  uploadPhoto: (id: string, file: File) => api.upload<{ photoUrl: string }>(`/members/${id}/photo`, file),
  /** Merge `duplicateId` into the member `id` (kept): memberships, payments, notes and groups move over. */
  merge: (id: string, duplicateId: string, reason: string) =>
    api.post<MemberIdResponse>(`/members/${id}/merge`, { duplicateId, reason }),

  notes: (memberId: string, page = 1) =>
    api.get<Paginated<MemberNote>>(`/members/${memberId}/notes`, { query: { page, pageSize: 50 } }),
  addNote: (memberId: string, body: { note: string; isPrivate: boolean }) =>
    api.post<MemberNote>(`/members/${memberId}/notes`, body),
  updateNote: (memberId: string, noteId: string, body: { note?: string; isPrivate?: boolean }) =>
    api.patch<MemberNote>(`/members/${memberId}/notes/${noteId}`, body),
  deleteNote: (memberId: string, noteId: string) =>
    api.delete<OkResponse>(`/members/${memberId}/notes/${noteId}`),
};

export type MemberPrintQuery = Partial<z.input<typeof memberPrintQuerySchema>>;

/**
 * The printable member list (PDF) for the desk during power or internet cuts. A link, not a fetch:
 * the browser opens or downloads it through the same-origin /api proxy with the session cookie.
 */
export function memberPrintUrl(query: MemberPrintQuery) {
  return `/api/members/print.pdf${qs(query)}`;
}
