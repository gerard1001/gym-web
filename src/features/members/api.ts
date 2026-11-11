import { api } from '@/lib/api/client';
import type {
  DuplicateCheckResponse,
  MemberCreated,
  MemberDetail,
  MemberIdResponse,
  MemberListItem,
  MemberSearchResult,
  MemberListQuery,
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
  checkDuplicate: (phone: string, excludeId?: string) =>
    api.post<DuplicateCheckResponse>('/members/check-duplicate', { phone, excludeId }),
  create: (body: MemberCreateInput) => api.post<MemberCreated>('/members', body),
  update: (id: string, body: MemberUpdateInput) => api.patch<MemberIdResponse>(`/members/${id}`, body),
  archive: (id: string, reason?: string | null) =>
    api.post<MemberIdResponse>(`/members/${id}/archive`, { reason }),
  restore: (id: string) => api.post<MemberIdResponse>(`/members/${id}/restore`),
  uploadPhoto: (id: string, file: File) => api.upload<{ photoUrl: string }>(`/members/${id}/photo`, file),
};
