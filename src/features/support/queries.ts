'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { authKeys } from '@/features/auth/keys';
import type { MeResponse } from '@/shared';

import { supportApi } from './api';

/** Entering or leaving a gym changes everything the cache knows: start clean with the new session. */
function useResetTo() {
  const qc = useQueryClient();
  return (me: MeResponse) => {
    qc.clear();
    qc.setQueryData(authKeys.me(), me);
  };
}

export function useEnterGym() {
  const resetTo = useResetTo();
  return useMutation({
    mutationFn: ({ tenantId, reason }: { tenantId: string; reason?: string }) =>
      supportApi.enter(tenantId, reason),
    onSuccess: resetTo,
  });
}

export function useExitSupport() {
  const resetTo = useResetTo();
  return useMutation({ mutationFn: supportApi.exit, onSuccess: resetTo });
}

export { SUPPORT_ENDED_FLAG } from './flag';
