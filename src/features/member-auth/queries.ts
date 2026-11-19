'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { isApiError } from '@/lib/api/errors';
import type { Language } from '@/shared';

import { type MemberCodeInput, type MemberVerifyInput, memberAuthApi } from './api';
import { memberAuthKeys } from './keys';

export { memberAuthKeys };

/** null while signed out (401 MEMBER_UNAUTHENTICATED is an answer, not an error to retry). */
export function useMemberMe() {
  return useQuery({
    queryKey: memberAuthKeys.me(),
    queryFn: async () => {
      try {
        return await memberAuthApi.me();
      } catch (e) {
        if (isApiError(e) && e.status === 401) return null;
        throw e;
      }
    },
    retry: false,
  });
}

export function useMemberDevices(enabled: boolean) {
  return useQuery({ queryKey: memberAuthKeys.devices(), queryFn: memberAuthApi.devices, enabled });
}

/** Signing in / switching gym / signing out change everything the member page shows. */
export function useMemberAuth() {
  const qc = useQueryClient();
  // resetQueries (not removeQueries): pages already showing a gym refetch at once for the new one,
  // instead of keeping the previous gym's data until a reload
  const reset = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: memberAuthKeys.all }),
      qc.resetQueries({ queryKey: ['portal'] }),
    ]);
  return {
    sendCode: useMutation({ mutationFn: (b: MemberCodeInput) => memberAuthApi.sendCode(b) }),
    verify: useMutation({ mutationFn: (b: MemberVerifyInput) => memberAuthApi.verify(b), onSuccess: reset }),
    select: useMutation({
      mutationFn: (memberId: string) => memberAuthApi.select(memberId),
      onSuccess: reset,
    }),
    setLanguage: useMutation({
      mutationFn: (language: Language) => memberAuthApi.setLanguage(language),
      onSuccess: () => qc.invalidateQueries({ queryKey: memberAuthKeys.me() }),
    }),
    signOutDevice: useMutation({
      mutationFn: (id: string) => memberAuthApi.signOutDevice(id),
      onSuccess: () => qc.invalidateQueries({ queryKey: memberAuthKeys.devices() }),
    }),
    logout: useMutation({ mutationFn: memberAuthApi.logout, onSuccess: reset }),
  };
}
