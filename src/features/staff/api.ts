import { api } from '@/lib/api/client';
import type {
  InvitationCreated,
  OkResponse,
  StaffListResponse,
  StaffProfile,
  StaffUpdated,
  inviteStaffSchema,
  staffProfileSchema,
  updateStaffSchema,
} from '@/shared';
import type { z } from 'zod';

export type InviteInput = z.input<typeof inviteStaffSchema>;
export type StaffUpdateInput = z.input<typeof updateStaffSchema>;
export type StaffProfileInput = z.input<typeof staffProfileSchema>;

export const staffApi = {
  list: () => api.get<StaffListResponse>('/staff'),
  invite: (body: InviteInput) => api.post<InvitationCreated>('/staff/invitations', body),
  revokeInvitation: (id: string) => api.delete<OkResponse>(`/staff/invitations/${id}`),
  update: (id: string, body: StaffUpdateInput) => api.patch<StaffUpdated>(`/staff/${id}`, body),
  profile: (id: string) => api.get<StaffProfile>(`/staff/${id}/profile`),
  saveProfile: (id: string, body: StaffProfileInput) => api.put<StaffProfile>(`/staff/${id}/profile`, body),
};
