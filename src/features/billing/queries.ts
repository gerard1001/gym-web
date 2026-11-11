'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { groupKeys } from '@/features/groups/keys';

import {
  type BillingAccountInput,
  type BillingAccountListQuery,
  type BillingAccountUpdate,
  type StatementQuery,
  billingApi,
} from './api';
import { billingKeys } from './keys';

export { billingKeys };

export function useBillingAccounts(query: BillingAccountListQuery) {
  return useQuery({ queryKey: billingKeys.list(query), queryFn: () => billingApi.list(query) });
}

export function useBillingAccount(id: string | null) {
  return useQuery({
    queryKey: billingKeys.detail(id ?? 'none'),
    queryFn: () => billingApi.get(id!),
    enabled: !!id,
  });
}

export function useAccountStatement(id: string, query: StatementQuery) {
  return useQuery({
    queryKey: billingKeys.statement(id, query),
    queryFn: () => billingApi.statement(id, query),
  });
}

/** A group's paying account shows on the group page. */
export function useSaveBillingAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: BillingAccountInput | BillingAccountUpdate }) =>
      id
        ? billingApi.update(id, body as BillingAccountUpdate)
        : billingApi.create(body as BillingAccountInput),
    onSuccess: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: billingKeys.all }),
        qc.invalidateQueries({ queryKey: groupKeys.all }),
      ]),
  });
}
