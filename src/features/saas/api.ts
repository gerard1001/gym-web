import { api } from '@/lib/api/client';
import type {
  SaasChangePlanResult,
  SaasInvoiceDocument,
  SaasOverview,
  SaasPaymentInfo,
  SaasPlanInfo,
  saasChangePlanSchema,
  saasReportPaymentSchema,
} from '@/shared';
import type { z } from 'zod';

export type SaasChangePlanInput = z.input<typeof saasChangePlanSchema>;
export type SaasReportPaymentInput = z.input<typeof saasReportPaymentSchema>;

/** The gym's own GymPin plan and invoices (settings.manage; changing the plan is owner-only). */
export const saasApi = {
  overview: () => api.get<SaasOverview>('/saas'),
  plans: () => api.get<SaasPlanInfo[]>('/saas/plans'),
  changePlan: (body: SaasChangePlanInput) => api.post<SaasChangePlanResult>('/saas/change-plan', body),
  cancel: () => api.post<SaasOverview>('/saas/cancel'),
  resume: () => api.post<SaasOverview>('/saas/resume'),
  invoice: (id: string) => api.get<SaasInvoiceDocument>(`/saas/invoices/${id}`),
  /** "We paid GymPin": waits for a platform admin to confirm. */
  reportPayment: (invoiceId: string, body: SaasReportPaymentInput) =>
    api.post<SaasPaymentInfo>(`/saas/invoices/${invoiceId}/payments`, body),
};
