import { api } from '@/lib/api/client';
import type {
  Expense,
  ExpenseCategory,
  ExpenseList,
  createExpenseSchema,
  expenseListQuerySchema,
  payExpenseSchema,
  updateExpenseCategorySchema,
  updateExpenseSchema,
} from '@/shared';
import type { z } from 'zod';

export type ExpenseListQuery = Partial<z.input<typeof expenseListQuerySchema>>;
export type ExpenseInput = z.input<typeof createExpenseSchema>;
export type ExpenseUpdate = z.input<typeof updateExpenseSchema>;
export type PayExpenseInput = z.input<typeof payExpenseSchema>;
export type CategoryUpdate = z.input<typeof updateExpenseCategorySchema>;

/**
 * Expenses: expenses.record to record (and see your own), expenses.manage to see all, approve,
 * pay, void and manage categories. Each Expense carries `can` for the viewer.
 */
export const expensesApi = {
  list: (query: ExpenseListQuery) => api.get<ExpenseList>('/expenses', { query }),
  get: (id: string) => api.get<Expense>(`/expenses/${id}`),
  create: (body: ExpenseInput) => api.post<Expense>('/expenses', body),
  update: (id: string, body: ExpenseUpdate) => api.patch<Expense>(`/expenses/${id}`, body),
  approve: (id: string) => api.post<Expense>(`/expenses/${id}/approve`),
  pay: (id: string, body: PayExpenseInput) => api.post<Expense>(`/expenses/${id}/pay`, body),
  void: (id: string, reason: string) => api.post<Expense>(`/expenses/${id}/void`, { reason }),
  /** JPEG, PNG or WebP photo of the receipt. */
  uploadReceipt: (id: string, file: File) => api.upload<Expense>(`/expenses/${id}/receipt`, file),

  categories: (includeInactive = false) =>
    api.get<ExpenseCategory[]>('/expense-categories', {
      query: { includeInactive: includeInactive || undefined },
    }),
  createCategory: (name: string) => api.post<ExpenseCategory>('/expense-categories', { name }),
  updateCategory: (id: string, body: CategoryUpdate) =>
    api.patch<ExpenseCategory>(`/expense-categories/${id}`, body),
  /** 9 common categories; only while the gym has none (409 CATEGORIES_EXIST). */
  starterCategories: () => api.post<ExpenseCategory[]>('/expense-categories/starter-set'),
};
