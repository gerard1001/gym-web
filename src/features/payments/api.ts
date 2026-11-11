import { api } from '@/lib/api/client';
import type {
  Paginated,
  Refund,
  RefundCreated,
  approveRefundSchema,
  refundListQuerySchema,
  refundPaymentSchema,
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
export type RefundInput = z.input<typeof refundPaymentSchema>;
export type RefundListQuery = Partial<z.input<typeof refundListQuerySchema>>;
export type ApproveRefundInput = z.input<typeof approveRefundSchema>;

export const paymentsApi = {
  list: (query: PaymentListQuery) => api.get<PaymentList>('/payments', { query }),
  get: (id: string) => api.get<PaymentDetail>(`/payments/${id}`),
  receipt: (id: string) => api.get<PaymentReceipt>(`/payments/${id}/receipt`),
  /** `idempotencyKey`: one per user action, so a double tap or a retry never records twice. */
  create: (body: PaymentInput, idempotencyKey: string) =>
    api.post<PaymentCreated>('/payments', body, { idempotencyKey }),
  reverse: (id: string, reason: string) => api.post<unknown>(`/payments/${id}/reverse`, { reason }),

  /** With payments.reverse it's done at once (COMPLETED); otherwise it waits for approval (REQUESTED). */
  refund: (paymentId: string, body: RefundInput, idempotencyKey: string) =>
    api.post<RefundCreated>(`/payments/${paymentId}/refunds`, body, { idempotencyKey }),
  refunds: (query: RefundListQuery) => api.get<Paginated<Refund>>('/refunds', { query }),
  approveRefund: (id: string, body: ApproveRefundInput) => api.post<Refund>(`/refunds/${id}/approve`, body),
  rejectRefund: (id: string, reason: string) => api.post<Refund>(`/refunds/${id}/reject`, { reason }),
};
