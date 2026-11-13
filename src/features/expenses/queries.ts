'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/features/dashboard/keys';
import { reportKeys } from '@/features/reports/keys';

import {
  type CategoryUpdate,
  type ExpenseInput,
  type ExpenseListQuery,
  type ExpenseUpdate,
  type PayExpenseInput,
  expensesApi,
} from './api';
import { expenseKeys } from './keys';

export { expenseKeys };

export function useExpenses(query: ExpenseListQuery) {
  return useQuery({
    queryKey: expenseKeys.list(query),
    queryFn: () => expensesApi.list(query),
    placeholderData: keepPreviousData,
  });
}

export function useExpenseCategories(includeInactive = false, enabled = true) {
  return useQuery({
    queryKey: expenseKeys.categories(includeInactive),
    queryFn: () => expensesApi.categories(includeInactive),
    staleTime: 5 * 60 * 1000,
    enabled,
  });
}

/** Paid expenses feed profit on the dashboard and in reports. */
function useInvalidateExpenses() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: expenseKeys.lists() }),
      qc.invalidateQueries({ queryKey: expenseKeys.all }),
      qc.invalidateQueries({ queryKey: reportKeys.all }),
      qc.invalidateQueries({ queryKey: dashboardKeys.all }),
    ]);
}

export function useSaveExpense() {
  const invalidate = useInvalidateExpenses();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: ExpenseInput | ExpenseUpdate }) =>
      id ? expensesApi.update(id, body as ExpenseUpdate) : expensesApi.create(body as ExpenseInput),
    onSuccess: invalidate,
  });
}

export function useExpenseActions() {
  const invalidate = useInvalidateExpenses();
  return {
    approve: useMutation({ mutationFn: (id: string) => expensesApi.approve(id), onSuccess: invalidate }),
    pay: useMutation({
      mutationFn: ({ id, body }: { id: string; body: PayExpenseInput }) => expensesApi.pay(id, body),
      onSuccess: invalidate,
    }),
    void: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) => expensesApi.void(id, reason),
      onSuccess: invalidate,
    }),
    uploadReceipt: useMutation({
      mutationFn: ({ id, file }: { id: string; file: File }) => expensesApi.uploadReceipt(id, file),
      onSuccess: invalidate,
    }),
  };
}

export function useCategoryMutations() {
  const qc = useQueryClient();
  const onSuccess = () => qc.invalidateQueries({ queryKey: [...expenseKeys.all, 'categories'] });
  return {
    create: useMutation({ mutationFn: (name: string) => expensesApi.createCategory(name), onSuccess }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: CategoryUpdate }) =>
        expensesApi.updateCategory(id, body),
      onSuccess,
    }),
    starter: useMutation({ mutationFn: () => expensesApi.starterCategories(), onSuccess }),
  };
}
