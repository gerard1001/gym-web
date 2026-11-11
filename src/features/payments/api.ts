import { api } from '@/lib/api/client';
import type {
  PaymentCreated,
  PaymentDetail,
  PaymentList,
  PaymentReceipt,
  createPaymentSchema,
  paymentListQuerySchema,
} from '@/shared';
import type { z } from 'zod';

export type PaymentListQuery = Partial<z.input<typeof paymentListQuerySchema>>;
export type PaymentInput = z.input<typeof createPaymentSchema>;

export const paymentsApi = {
  list: (query: PaymentListQuery) => api.get<PaymentList>('/payments', { query }),
  get: (id: string) => api.get<PaymentDetail>(`/payments/${id}`),
  receipt: (id: string) => api.get<PaymentReceipt>(`/payments/${id}/receipt`),
  /** `idempotencyKey`: one per user action, so a double tap or a retry never records twice. */
  create: (body: PaymentInput, idempotencyKey: string) =>
    api.post<PaymentCreated>('/payments', body, { idempotencyKey }),
  reverse: (id: string, reason: string) => api.post<unknown>(`/payments/${id}/reverse`, { reason }),
};
