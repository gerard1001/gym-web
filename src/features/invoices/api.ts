import { api } from '@/lib/api/client';
import type {
  InvoiceDeleted,
  InvoiceDetail,
  InvoiceDocument,
  InvoiceList,
  InvoicePaid,
  createInvoiceSchema,
  invoiceListQuerySchema,
  payInvoiceSchema,
  updateInvoiceSchema,
} from '@/shared';
import type { z } from 'zod';

export type InvoiceListQuery = Partial<z.input<typeof invoiceListQuerySchema>>;
export type InvoiceInput = z.input<typeof createInvoiceSchema>;
export type InvoiceUpdate = z.input<typeof updateInvoiceSchema>;
export type InvoicePayment = z.input<typeof payInvoiceSchema>;

export const invoicesApi = {
  list: (query: InvoiceListQuery) => api.get<InvoiceList>('/invoices', { query }),
  get: (id: string) => api.get<InvoiceDetail>(`/invoices/${id}`),
  document: (id: string) => api.get<InvoiceDocument>(`/invoices/${id}/document`),
  /** Bills the payer's unpaid memberships (optionally within a period); `issue: true` skips the draft. */
  create: (body: InvoiceInput) => api.post<InvoiceDetail>('/invoices', body),
  update: (id: string, body: InvoiceUpdate) => api.patch<InvoiceDetail>(`/invoices/${id}`, body),
  remove: (id: string) => api.delete<InvoiceDeleted>(`/invoices/${id}`),
  removeLine: (id: string, lineId: string) => api.delete<InvoiceDetail>(`/invoices/${id}/lines/${lineId}`),
  issue: (id: string, dueDate?: string) => api.post<InvoiceDetail>(`/invoices/${id}/issue`, { dueDate }),
  void: (id: string, reason: string) => api.post<InvoiceDetail>(`/invoices/${id}/void`, { reason }),
  pay: (id: string, body: InvoicePayment, idempotencyKey: string) =>
    api.post<InvoicePaid>(`/invoices/${id}/payments`, body, { idempotencyKey }),
};
