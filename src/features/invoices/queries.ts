'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { billingKeys } from '@/features/billing/keys';
import { dashboardKeys } from '@/features/dashboard/keys';
import { memberKeys } from '@/features/members/keys';
import { paymentKeys } from '@/features/payments/keys';

import {
  type InvoiceInput,
  type InvoiceListQuery,
  type InvoicePayment,
  type InvoiceUpdate,
  invoicesApi,
} from './api';
import { invoiceKeys } from './keys';

export { invoiceKeys };

export function useInvoices(query: InvoiceListQuery) {
  return useQuery({
    queryKey: invoiceKeys.list(query),
    queryFn: () => invoicesApi.list(query),
    placeholderData: keepPreviousData,
  });
}

export function useInvoice(id: string | null) {
  return useQuery({
    queryKey: invoiceKeys.detail(id ?? 'none'),
    queryFn: () => invoicesApi.get(id!),
    enabled: !!id,
  });
}

export function useInvoiceDocument(id: string) {
  return useQuery({ queryKey: invoiceKeys.document(id), queryFn: () => invoicesApi.document(id) });
}

/** Invoices touch billing accounts, members' balances, payments and the dashboard ops block. */
function useInvalidate() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: invoiceKeys.all }),
      qc.invalidateQueries({ queryKey: billingKeys.all }),
      qc.invalidateQueries({ queryKey: memberKeys.all }),
      qc.invalidateQueries({ queryKey: paymentKeys.all }),
      qc.invalidateQueries({ queryKey: dashboardKeys.all }),
    ]);
}

export function useInvoiceMutations() {
  const invalidate = useInvalidate();
  return {
    create: useMutation({
      mutationFn: (body: InvoiceInput) => invoicesApi.create(body),
      onSuccess: invalidate,
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: InvoiceUpdate }) => invoicesApi.update(id, body),
      onSuccess: invalidate,
    }),
    remove: useMutation({ mutationFn: (id: string) => invoicesApi.remove(id), onSuccess: invalidate }),
    removeLine: useMutation({
      mutationFn: ({ id, lineId }: { id: string; lineId: string }) => invoicesApi.removeLine(id, lineId),
      onSuccess: invalidate,
    }),
    issue: useMutation({
      mutationFn: ({ id, dueDate }: { id: string; dueDate?: string }) => invoicesApi.issue(id, dueDate),
      onSuccess: invalidate,
    }),
    void: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) => invoicesApi.void(id, reason),
      onSuccess: invalidate,
    }),
    pay: useMutation({
      mutationFn: ({
        id,
        body,
        idempotencyKey,
      }: {
        id: string;
        body: InvoicePayment;
        idempotencyKey: string;
      }) => invoicesApi.pay(id, body, idempotencyKey),
      onSuccess: invalidate,
    }),
  };
}
