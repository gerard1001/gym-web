import type { ExpenseListQuery } from './api';

export const expenseKeys = {
  all: ['expenses'] as const,
  lists: () => [...expenseKeys.all, 'list'] as const,
  list: (q: ExpenseListQuery) => [...expenseKeys.lists(), q] as const,
  detail: (id: string) => [...expenseKeys.all, 'detail', id] as const,
  categories: (includeInactive: boolean) => [...expenseKeys.all, 'categories', { includeInactive }] as const,
};
