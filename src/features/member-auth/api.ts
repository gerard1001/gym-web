import { api } from '@/lib/api/client';
import type {
  Language,
  MemberCodeSent,
  MemberDevice,
  MemberLogin,
  MemberMe,
  memberCodeRequestSchema,
  memberVerifySchema,
} from '@/shared';
import type { z } from 'zod';

export type MemberCodeInput = z.input<typeof memberCodeRequestSchema>;
export type MemberVerifyInput = z.input<typeof memberVerifySchema>;

/**
 * Member login by phone + 6-digit code. Browsers get an httpOnly `gym_member` cookie; after that
 * every /portal/* call works without a personal link.
 */
export const memberAuthApi = {
  /** Same answer whether or not the number is a member (no leak). 429 CODE_RECENTLY_SENT / TOO_MANY_CODES. */
  sendCode: (body: MemberCodeInput) => api.post<MemberCodeSent>('/member-auth/code', body),
  /** 400 CODE_WRONG (attemptsLeft) / CODE_EXPIRED; 403 NO_MEMBERSHIP. */
  verify: (body: MemberVerifyInput) => api.post<MemberLogin>('/member-auth/verify', body),
  me: () => api.get<MemberMe>('/member-auth/me'),
  /** The language of their messages, for every gym they belong to. */
  setLanguage: (language: Language) => api.patch<unknown>('/member-auth/me', { language }),
  /** Which gym to show by default (members of several gyms). */
  select: (memberId: string) => api.post<MemberMe>('/member-auth/select', { memberId }),
  devices: () => api.get<MemberDevice[]>('/member-auth/sessions'),
  signOutDevice: (id: string) => api.delete<unknown>(`/member-auth/sessions/${id}`),
  logout: () => api.post<unknown>('/member-auth/logout'),
};
