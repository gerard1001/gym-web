'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/features/dashboard/keys';
import { memberKeys } from '@/features/members/keys';
import { messagingKeys } from '@/features/messaging/keys';
import { paymentKeys } from '@/features/payments/keys';
import type { MessageChannel } from '@/shared';

import { type ClaimListQuery, type ConfirmClaimInput, type RejectClaimInput, claimsApi } from './api';
import { claimKeys } from './keys';

export { claimKeys };

export function usePaymentClaims(query: ClaimListQuery, enabled = true) {
  return useQuery({
    queryKey: claimKeys.list(query),
    queryFn: () => claimsApi.list(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Confirming sells a membership / records a payment: members, payments and the dashboard change. */
export function useClaimDecisions() {
  const qc = useQueryClient();
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: claimKeys.all }),
      qc.invalidateQueries({ queryKey: memberKeys.all }),
      qc.invalidateQueries({ queryKey: paymentKeys.all }),
      qc.invalidateQueries({ queryKey: dashboardKeys.all }),
      qc.invalidateQueries({ queryKey: messagingKeys.all }),
    ]);
  return {
    confirm: useMutation({
      mutationFn: ({ id, body }: { id: string; body: ConfirmClaimInput }) => claimsApi.confirm(id, body),
      onSuccess: refresh,
    }),
    reject: useMutation({
      mutationFn: ({ id, body }: { id: string; body: RejectClaimInput }) => claimsApi.reject(id, body),
      onSuccess: refresh,
    }),
  };
}

export function useMemberPageLinks(memberId: string) {
  const qc = useQueryClient();
  return {
    create: useMutation({ mutationFn: () => claimsApi.pageLink(memberId) }),
    send: useMutation({
      mutationFn: (channel: MessageChannel) => claimsApi.sendPageLink(memberId, channel),
      onSuccess: () => qc.invalidateQueries({ queryKey: messagingKeys.all }),
    }),
    revoke: useMutation({ mutationFn: () => claimsApi.revokePageLinks(memberId) }),
  };
}
