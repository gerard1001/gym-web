import type { InvoiceListQuery } from './api';

export const invoiceKeys = {
  all: ['invoices'] as const,
  list: (q: InvoiceListQuery) => [...invoiceKeys.all, 'list', q] as const,
  detail: (id: string) => [...invoiceKeys.all, 'detail', id] as const,
  document: (id: string) => [...invoiceKeys.all, 'document', id] as const,
};
