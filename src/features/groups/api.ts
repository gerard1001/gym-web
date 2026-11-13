import { api } from '@/lib/api/client';
import type {
  Group,
  GroupDetail,
  GroupMembersAdded,
  GroupSaleResponse,
  GroupUpdated,
  OkResponse,
  groupListQuerySchema,
  groupSchema,
  groupSubscriptionsSchema,
  updateGroupSchema,
} from '@/shared';
import type { z } from 'zod';

export type GroupListQuery = Partial<z.input<typeof groupListQuerySchema>>;
export type GroupInput = z.input<typeof groupSchema>;
export type GroupUpdate = z.input<typeof updateGroupSchema>;
export type GroupSaleInput = z.input<typeof groupSubscriptionsSchema>;

export const groupsApi = {
  /** A plain array (not paginated). */
  list: (query: GroupListQuery) => api.get<Group[]>('/groups', { query }),
  get: (id: string, includeFormer = false) =>
    api.get<GroupDetail>(`/groups/${id}`, { query: { includeFormer: includeFormer || undefined } }),
  create: (body: GroupInput) => api.post<Group>('/groups', body),
  update: (id: string, body: GroupUpdate) => api.patch<GroupUpdated>(`/groups/${id}`, body),
  addMembers: (id: string, memberIds: string[]) =>
    api.post<GroupMembersAdded>(`/groups/${id}/members`, { memberIds }),
  removeMember: (id: string, memberId: string) => api.delete<OkResponse>(`/groups/${id}/members/${memberId}`),
  /** Sell (or with `dryRun: true`, preview) memberships for the group's members in one go. */
  sell: (id: string, body: GroupSaleInput) =>
    api.post<GroupSaleResponse>(`/groups/${id}/subscriptions`, body),
};
