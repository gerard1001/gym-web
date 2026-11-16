'use client';

import { queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { usePageLanguage } from '@/lib/page-language';
import type { Permission } from '@/shared';

import { type AcceptInvitationInput, authApi } from './api';
import { authKeys } from './keys';

export { authKeys };

export const meQuery = () =>
  queryOptions({
    queryKey: authKeys.me(),
    queryFn: authApi.me,
    staleTime: 5 * 60 * 1000,
  });

/* ─── Session ─────────────────────────────────────────────────────────────── */

/** The signed-in user, their selected gym, role and permissions. */
export function useMe() {
  return useQuery(meQuery());
}

/** `useCan('payments.record')`: hide or disable what the user isn't allowed to do. */
export function useCan(...required: Permission[]) {
  const { data } = useMe();
  if (!data) return false;
  return required.every((p) => data.permissions.includes(p));
}

export function useLogin() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.login,
    // A different user may be signing in: drop everything cached for the previous one.
    onSuccess: () => qc.clear(),
  });
}

/** The sign-up page's language becomes the gym's default and the owner's own. */
export function useRegisterGym() {
  const qc = useQueryClient();
  const language = usePageLanguage();
  return useMutation({
    mutationFn: (body: Parameters<typeof authApi.registerGym>[0]) =>
      authApi.registerGym({ language, ...body }),
    onSuccess: () => qc.clear(),
  });
}

export function useLogout() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: authApi.logout, onSettled: () => qc.clear() });
}

/** Every cached query belongs to the previous gym, so clear them all after switching. */
export function useSwitchGym() {
  const qc = useQueryClient();
  return useMutation({ mutationFn: authApi.switchGym, onSuccess: () => qc.clear() });
}

/* ─── Password & email ────────────────────────────────────────────────────── */

export function useForgotPassword() {
  const language = usePageLanguage();
  return useMutation({ mutationFn: (email: string) => authApi.forgotPassword(email, language) });
}

export function useResetPassword() {
  return useMutation({ mutationFn: authApi.resetPassword });
}

export function useVerifyEmail() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.verifyEmail,
    onSuccess: () => qc.invalidateQueries({ queryKey: authKeys.me() }),
  });
}

export function useRequestEmailVerification() {
  return useMutation({ mutationFn: authApi.requestEmailVerification });
}

/* ─── Account ─────────────────────────────────────────────────────────────── */

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.updateProfile,
    onSuccess: () => qc.invalidateQueries({ queryKey: authKeys.me() }),
  });
}

export function useChangePassword() {
  return useMutation({ mutationFn: authApi.changePassword });
}

export function useSessions() {
  return useQuery({ queryKey: authKeys.sessions(), queryFn: authApi.sessions });
}

export function useRevokeSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.revokeSession,
    onSuccess: () => qc.invalidateQueries({ queryKey: authKeys.sessions() }),
  });
}

export function useRevokeOtherSessions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: authApi.revokeOtherSessions,
    onSuccess: () => qc.invalidateQueries({ queryKey: authKeys.sessions() }),
  });
}

/* ─── Invitations ─────────────────────────────────────────────────────────── */

export function useInvitation(token: string) {
  return useQuery({
    queryKey: authKeys.invitation(token),
    queryFn: () => authApi.describeInvitation(token),
    retry: false,
    staleTime: Infinity,
  });
}

export function useAcceptInvitation(token: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: AcceptInvitationInput) => authApi.acceptInvitation(token, body),
    onSuccess: () => qc.clear(),
  });
}

export function useSendInvitationCode(token: string) {
  return useMutation({ mutationFn: () => authApi.sendInvitationCode(token) });
}
