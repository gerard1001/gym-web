import { api } from '@/lib/api/client';
import type {
  AcceptInvitationResponse,
  InvitationDescription,
  LoginResponse,
  MeResponse,
  RegisterGymInput,
  RegisterGymResponse,
  SessionListItem,
} from '@/shared';

/** Raw requests for the auth module. Components never import this file: use ./queries. */
export const authApi = {
  me: () => api.get<MeResponse>('/auth/me'),
  login: (body: { email: string; password: string; tenantId?: string }) =>
    api.post<LoginResponse>('/auth/login', body),
  registerGym: (body: RegisterGymInput) => api.post<RegisterGymResponse>('/auth/register-gym', body),
  logout: () => api.post<{ ok: true }>('/auth/logout'),
  switchGym: (tenantId: string) => api.post<{ ok: true }>('/auth/switch-tenant', { tenantId }),

  forgotPassword: (email: string) =>
    api.post<{ ok: true; message: string }>('/auth/forgot-password', { email }),
  resetPassword: (body: { token: string; password: string }) =>
    api.post<{ ok: true; message: string }>('/auth/reset-password', body),
  verifyEmail: (token: string) => api.post<{ ok: true }>('/auth/verify-email', { token }),
  requestEmailVerification: () => api.post<{ ok: true }>('/auth/verify-email/request'),

  updateProfile: (body: { fullName?: string; phone?: string | null }) =>
    api.patch<MeResponse['user']>('/auth/me', body),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    api.post<{ ok: true }>('/auth/change-password', body),
  sessions: () => api.get<SessionListItem[]>('/auth/sessions'),
  revokeSession: (id: string) => api.delete<{ ok: true; current: boolean }>(`/auth/sessions/${id}`),
  revokeOtherSessions: () => api.delete<{ ok: true; revoked: number }>('/auth/sessions'),

  describeInvitation: (token: string) =>
    api.get<InvitationDescription>(`/invitations/${encodeURIComponent(token)}`),
  acceptInvitation: (token: string, body: { fullName?: string; password: string }) =>
    api.post<AcceptInvitationResponse>(`/invitations/${encodeURIComponent(token)}/accept`, body),
};
