'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/features/dashboard/keys';
import { memberKeys } from '@/features/members/keys';
import { paymentKeys } from '@/features/payments/keys';

import {
  type AdjustInput,
  type EndFreezeInput,
  type ExtendInput,
  type FreezeInput,
  type SaleInput,
  subscriptionsApi,
  type UnfreezeDaysInput,
} from './api';

export const subscriptionKeys = {
  all: ['subscriptions'] as const,
  preview: (memberId: string, body: SaleInput) =>
    [...subscriptionKeys.all, 'preview', memberId, body] as const,
  overlaps: (q: { currentOnly: boolean; includeStacked: boolean }) =>
    [...subscriptionKeys.all, 'overlaps', q] as const,
};

/** The overlap clean-up report. Refreshed by every membership change (shares the subscriptions key). */
export function useOverlapReport(q: { currentOnly: boolean; includeStacked: boolean }) {
  return useQuery({
    queryKey: subscriptionKeys.overlaps(q),
    queryFn: () => subscriptionsApi.overlaps(q),
    placeholderData: keepPreviousData,
  });
}

/** Live price/dates preview while the sale form changes (pass debounced input). */
export function useSalePreview(memberId: string, body: SaleInput | null) {
  return useQuery({
    queryKey: subscriptionKeys.preview(memberId, body ?? {}),
    queryFn: ({ signal }) => subscriptionsApi.preview(memberId, body!, signal),
    enabled: !!body && !!(body.planId || body.priceOptionId),
    placeholderData: keepPreviousData,
    retry: false,
  });
}

/** Membership dates, status and balances show on members, the dashboard and payments. */
function useInvalidateMembership() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: memberKeys.all }),
      qc.invalidateQueries({ queryKey: dashboardKeys.all }),
      qc.invalidateQueries({ queryKey: paymentKeys.all }),
      qc.invalidateQueries({ queryKey: subscriptionKeys.all }),
    ]);
}

export function useSellMembership(memberId: string) {
  const invalidate = useInvalidateMembership();
  return useMutation({
    mutationFn: (body: SaleInput) => subscriptionsApi.create(memberId, body),
    onSuccess: invalidate,
  });
}

/** Every change to an existing membership, in one hook: `mutate({ action: 'extend', id, body })`. */
export type MembershipChange =
  | { action: 'extend'; id: string; body: ExtendInput }
  | { action: 'adjust'; id: string; body: AdjustInput }
  | { action: 'cancel'; id: string; reason: string }
  | { action: 'suspend'; id: string; reason: string }
  | { action: 'resume'; id: string }
  | { action: 'freeze'; id: string; body: FreezeInput }
  | { action: 'endFreeze'; id: string; freezeId: string; body: EndFreezeInput }
  | { action: 'cancelFreeze'; id: string; freezeId: string; reason: string };

export function useChangeMembership() {
  const invalidate = useInvalidateMembership();
  return useMutation({
    mutationFn: (change: MembershipChange): Promise<unknown> => {
      switch (change.action) {
        case 'extend':
          return subscriptionsApi.extend(change.id, change.body);
        case 'adjust':
          return subscriptionsApi.adjust(change.id, change.body);
        case 'cancel':
          return subscriptionsApi.cancel(change.id, change.reason);
        case 'suspend':
          return subscriptionsApi.suspend(change.id, change.reason);
        case 'resume':
          return subscriptionsApi.resume(change.id);
        case 'freeze':
          return subscriptionsApi.freeze(change.id, change.body);
        case 'endFreeze':
          return subscriptionsApi.endFreeze(change.id, change.freezeId, change.body);
        case 'cancelFreeze':
          return subscriptionsApi.cancelFreeze(change.id, change.freezeId, change.reason);
      }
    },
    onSuccess: invalidate,
  });
}

/** Give back some frozen days (calendar selection). */
export function useUnfreezeDays() {
  const invalidate = useInvalidateMembership();
  return useMutation({
    mutationFn: ({ id, freezeId, body }: { id: string; freezeId: string; body: UnfreezeDaysInput }) =>
      subscriptionsApi.unfreezeDays(id, freezeId, body),
    onSuccess: invalidate,
  });
}
