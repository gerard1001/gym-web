'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/features/dashboard/keys';
import { memberKeys } from '@/features/members/keys';

import {
  type ApproveRefundInput,
  type PaymentInput,
  type PaymentListQuery,
  type RefundInput,
  type RefundListQuery,
  paymentsApi,
} from './api';
import { paymentKeys } from './keys';

export { paymentKeys };

export function usePayments(query: PaymentListQuery) {
  return useQuery({
    queryKey: paymentKeys.list(query),
    queryFn: () => paymentsApi.list(query),
    placeholderData: keepPreviousData,
  });
}

export function usePayment(id: string | null) {
  return useQuery({
    queryKey: paymentKeys.detail(id ?? 'none'),
    queryFn: () => paymentsApi.get(id!),
    enabled: !!id,
  });
}

/** A reversal changes the payment, every list, and the member's balance. */
export function useReversePayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => paymentsApi.reverse(id, reason),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: paymentKeys.all }),
        qc.invalidateQueries({ queryKey: memberKeys.all }),
        qc.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]),
  });
}

export function useReceipt(id: string) {
  return useQuery({ queryKey: paymentKeys.receipt(id), queryFn: () => paymentsApi.receipt(id) });
}

/** Record money received. Pass the same idempotency key for retries of one action. */
export function useRecordPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ body, idempotencyKey }: { body: PaymentInput; idempotencyKey: string }) =>
      paymentsApi.create(body, idempotencyKey),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: paymentKeys.all }),
        qc.invalidateQueries({ queryKey: memberKeys.all }),
        qc.invalidateQueries({ queryKey: dashboardKeys.all }),
      ]),
  });
}

export function useRefunds(query: RefundListQuery, enabled = true) {
  return useQuery({
    queryKey: paymentKeys.refunds(query),
    queryFn: () => paymentsApi.refunds(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** Money given back changes payments, member balances and the dashboard (refund requests). */
function useInvalidateMoney() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: paymentKeys.all }),
      qc.invalidateQueries({ queryKey: memberKeys.all }),
      qc.invalidateQueries({ queryKey: dashboardKeys.all }),
    ]);
}

export function useRequestRefund() {
  const invalidate = useInvalidateMoney();
  return useMutation({
    mutationFn: ({
      paymentId,
      body,
      idempotencyKey,
    }: {
      paymentId: string;
      body: RefundInput;
      idempotencyKey: string;
    }) => paymentsApi.refund(paymentId, body, idempotencyKey),
    onSuccess: invalidate,
  });
}

export function useDecideRefund() {
  const invalidate = useInvalidateMoney();
  return {
    approve: useMutation({
      mutationFn: ({ id, body }: { id: string; body: ApproveRefundInput }) =>
        paymentsApi.approveRefund(id, body),
      onSuccess: invalidate,
    }),
    reject: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) => paymentsApi.rejectRefund(id, reason),
      onSuccess: invalidate,
    }),
  };
}
