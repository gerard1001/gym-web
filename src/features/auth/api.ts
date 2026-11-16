import { api } from '@/lib/api/client';
import type {
  AcceptInvitationResponse,
  InvitationCodeSent,
  InvitationDescription,
  Language,
  LoginResponse,
  MeResponse,
  RegisterGymInput,
  RegisterGymResponse,
  SessionListItem,
} from '@/shared';

export type AcceptInvitationInput = { fullName?: string; password: string; code?: string };

/** Raw requests for the auth module. Components never import this file: use ./queries. */
export const authApi = {
  me: () => api.get<MeResponse>('/auth/me'),
  login: (body: { email: string; password: string; tenantId?: string }) =>
    api.post<LoginResponse>('/auth/login', body),
  registerGym: (body: RegisterGymInput) => api.post<RegisterGymResponse>('/auth/register-gym', body),
  logout: () => api.post<{ ok: true }>('/auth/logout'),
  switchGym: (tenantId: string) => api.post<{ ok: true }>('/auth/switch-tenant', { tenantId }),

  /** `language`: the page's, for the email when the account has none of its own. */
  forgotPassword: (email: string, language?: Language) =>
    api.post<{ ok: true; message: string }>('/auth/forgot-password', { email, language }),
  resetPassword: (body: { token: string; password: string }) =>
    api.post<{ ok: true; message: string }>('/auth/reset-password', body),
  verifyEmail: (token: string) => api.post<{ ok: true }>('/auth/verify-email', { token }),
  requestEmailVerification: () => api.post<{ ok: true }>('/auth/verify-email/request'),

  updateProfile: (body: { fullName?: string; phone?: string | null; language?: Language | null }) =>
    api.patch<MeResponse['user']>('/auth/me', body),
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    api.post<{ ok: true }>('/auth/change-password', body),
  sessions: () => api.get<SessionListItem[]>('/auth/sessions'),
  revokeSession: (id: string) => api.delete<{ ok: true; current: boolean }>(`/auth/sessions/${id}`),
  revokeOtherSessions: () => api.delete<{ ok: true; revoked: number }>('/auth/sessions'),

  describeInvitation: (token: string) =>
    api.get<InvitationDescription>(`/invitations/${encodeURIComponent(token)}`),
  /** New accounts: email a 6-digit code before accepting. */
  sendInvitationCode: (token: string) =>
    api.post<InvitationCodeSent>(`/invitations/${encodeURIComponent(token)}/send-code`),
  acceptInvitation: (token: string, body: AcceptInvitationInput) =>
    api.post<AcceptInvitationResponse>(`/invitations/${encodeURIComponent(token)}/accept`, body),
};
