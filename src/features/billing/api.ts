import { api } from '@/lib/api/client';
import type {
  AccountStatement,
  BillingAccount,
  BillingAccountDetail,
  BillingAccountListItem,
  billingAccountListQuerySchema,
  billingAccountSchema,
  statementQuerySchema,
  updateBillingAccountSchema,
} from '@/shared';
import type { z } from 'zod';

export type BillingAccountListQuery = Partial<z.input<typeof billingAccountListQuerySchema>>;
export type BillingAccountInput = z.input<typeof billingAccountSchema>;
export type BillingAccountUpdate = z.input<typeof updateBillingAccountSchema>;
export type StatementQuery = Partial<z.input<typeof statementQuerySchema>>;

export const billingApi = {
  /** A plain array, each with money totals. */
  list: (query: BillingAccountListQuery) => api.get<BillingAccountListItem[]>('/billing-accounts', { query }),
  get: (id: string) => api.get<BillingAccountDetail>(`/billing-accounts/${id}`),
  create: (body: BillingAccountInput) => api.post<BillingAccount>('/billing-accounts', body),
  update: (id: string, body: BillingAccountUpdate) =>
    api.patch<BillingAccount>(`/billing-accounts/${id}`, body),
  statement: (id: string, query: StatementQuery) =>
    api.get<AccountStatement>(`/billing-accounts/${id}/statement`, { query }),
};
