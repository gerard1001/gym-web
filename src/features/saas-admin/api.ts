import { api } from '@/lib/api/client';
import type {
  SaasAdminPlan,
  SaasAdminTenantDetail,
  SaasAdminTenantRow,
  SaasModeResult,
  SaasPaymentInfo,
  SaasPendingPayment,
  SaasSettingsInfo,
  saasAdminChangePlanSchema,
  saasCreditSchema,
  saasDealSchema,
  saasExtendTrialSchema,
  saasModeSchema,
  saasPlanSchema,
  saasRecordPaymentSchema,
  saasSettingsSchema,
  saasTenantListQuerySchema,
  updateSaasPlanSchema,
} from '@/shared';
import type { z } from 'zod';

export type SaasPlanInput = z.input<typeof saasPlanSchema>;
export type SaasPlanUpdate = z.input<typeof updateSaasPlanSchema>;
export type SaasSettingsInput = z.input<typeof saasSettingsSchema>;
export type SaasTenantQuery = Partial<z.input<typeof saasTenantListQuerySchema>>;
export type SaasCreditInput = z.input<typeof saasCreditSchema>;
export type SaasExtendTrialInput = z.input<typeof saasExtendTrialSchema>;
export type SaasAdminChangePlanInput = z.input<typeof saasAdminChangePlanSchema>;
export type SaasRecordPaymentInput = z.input<typeof saasRecordPaymentSchema>;
export type SaasModeInput = z.input<typeof saasModeSchema>;
export type SaasDealInput = z.input<typeof saasDealSchema>;

/** Platform admins: GymPin's own plans, settings, gyms and the payments they report. */
export const saasAdminApi = {
  plans: () => api.get<SaasAdminPlan[]>('/admin/saas/plans'),
  createPlan: (body: SaasPlanInput) => api.post<SaasAdminPlan>('/admin/saas/plans', body),
  updatePlan: (id: string, body: SaasPlanUpdate) => api.patch<SaasAdminPlan>(`/admin/saas/plans/${id}`, body),
  settings: () => api.get<SaasSettingsInfo>('/admin/saas/settings'),
  saveSettings: (body: SaasSettingsInput) => api.put<SaasSettingsInfo>('/admin/saas/settings', body),
  /** OFF / PREVIEW / ON. Turning ON starts a fresh trial for every gym that isn't free forever. */
  setMode: (body: SaasModeInput) => api.put<SaasModeResult>('/admin/saas/mode', body),
  tenants: (query: SaasTenantQuery) => api.get<SaasAdminTenantRow[]>('/admin/saas/tenants', { query }),
  tenant: (id: string) => api.get<SaasAdminTenantDetail>(`/admin/saas/tenants/${id}`),
  credit: (id: string, body: SaasCreditInput) =>
    api.post<SaasAdminTenantDetail>(`/admin/saas/tenants/${id}/credit`, body),
  /** Takes back credit (e.g. added by mistake), up to SaasAdminTenantDetail.removableCredit. 409 CREDIT_TOO_HIGH. */
  removeCredit: (id: string, body: SaasCreditInput) =>
    api.post<SaasAdminTenantDetail>(`/admin/saas/tenants/${id}/credit/remove`, body),
  extendTrial: (id: string, body: SaasExtendTrialInput) =>
    api.post<SaasAdminTenantDetail>(`/admin/saas/tenants/${id}/extend-trial`, body),
  changePlan: (id: string, body: SaasAdminChangePlanInput) =>
    api.post<SaasAdminTenantDetail>(`/admin/saas/tenants/${id}/change-plan`, body),
  /** Founding gym (free forever) and/or a lasting discount. */
  deal: (id: string, body: SaasDealInput) =>
    api.post<SaasAdminTenantDetail>(`/admin/saas/tenants/${id}/deal`, body),
  refresh: (id: string) => api.post<SaasAdminTenantDetail>(`/admin/saas/tenants/${id}/refresh`),
  payments: () => api.get<SaasPendingPayment[]>('/admin/saas/payments'),
  confirmPayment: (id: string) => api.post<SaasPaymentInfo>(`/admin/saas/payments/${id}/confirm`),
  rejectPayment: (id: string, reason: string) =>
    api.post<SaasPaymentInfo>(`/admin/saas/payments/${id}/reject`, { reason }),
  recordPayment: (invoiceId: string, body: SaasRecordPaymentInput) =>
    api.post<SaasPaymentInfo>(`/admin/saas/invoices/${invoiceId}/payments`, body),
  voidInvoice: (invoiceId: string, reason: string) =>
    api.post<unknown>(`/admin/saas/invoices/${invoiceId}/void`, { reason }),
  run: () => api.post<unknown>('/admin/saas/run'),
};
