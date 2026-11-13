'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authKeys } from '@/features/auth/keys';
import { saasKeys } from '@/features/saas/keys';

import {
  type SaasAdminChangePlanInput,
  type SaasCreditInput,
  type SaasDealInput,
  type SaasExtendTrialInput,
  type SaasModeInput,
  type SaasPlanInput,
  type SaasPlanUpdate,
  type SaasRecordPaymentInput,
  type SaasSettingsInput,
  type SaasTenantQuery,
  saasAdminApi,
} from './api';
import { saasAdminKeys } from './keys';

export { saasAdminKeys };

export const useAdminSaasPlans = () =>
  useQuery({ queryKey: saasAdminKeys.plans(), queryFn: saasAdminApi.plans });
export const useAdminSaasSettings = () =>
  useQuery({ queryKey: saasAdminKeys.settings(), queryFn: saasAdminApi.settings });
export const useAdminSaasTenants = (q: SaasTenantQuery) =>
  useQuery({
    queryKey: saasAdminKeys.tenants(q),
    queryFn: () => saasAdminApi.tenants(q),
    placeholderData: keepPreviousData,
  });
export const useAdminSaasTenant = (id: string | null) =>
  useQuery({
    queryKey: saasAdminKeys.tenant(id ?? ''),
    queryFn: () => saasAdminApi.tenant(id!),
    enabled: !!id,
  });
export const useAdminSaasPayments = () =>
  useQuery({ queryKey: saasAdminKeys.payments(), queryFn: saasAdminApi.payments });

/** Every admin action can change any gym's plan state (including the admin's own gym). */
export function useAdminSaasMutations() {
  const qc = useQueryClient();
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: saasAdminKeys.all }),
      qc.invalidateQueries({ queryKey: saasKeys.all }),
      qc.invalidateQueries({ queryKey: authKeys.me() }),
    ]);
  const m = <A, R>(fn: (a: A) => Promise<R>) => ({ mutationFn: fn, onSuccess: refresh });
  return {
    createPlan: useMutation(m((b: SaasPlanInput) => saasAdminApi.createPlan(b))),
    updatePlan: useMutation(
      m(({ id, body }: { id: string; body: SaasPlanUpdate }) => saasAdminApi.updatePlan(id, body)),
    ),
    saveSettings: useMutation(m((b: SaasSettingsInput) => saasAdminApi.saveSettings(b))),
    setMode: useMutation(m((b: SaasModeInput) => saasAdminApi.setMode(b))),
    deal: useMutation(m(({ id, body }: { id: string; body: SaasDealInput }) => saasAdminApi.deal(id, body))),
    removeCredit: useMutation(
      m(({ id, body }: { id: string; body: SaasCreditInput }) => saasAdminApi.removeCredit(id, body)),
    ),
    credit: useMutation(
      m(({ id, body }: { id: string; body: SaasCreditInput }) => saasAdminApi.credit(id, body)),
    ),
    extendTrial: useMutation(
      m(({ id, body }: { id: string; body: SaasExtendTrialInput }) => saasAdminApi.extendTrial(id, body)),
    ),
    changePlan: useMutation(
      m(({ id, body }: { id: string; body: SaasAdminChangePlanInput }) => saasAdminApi.changePlan(id, body)),
    ),
    refreshTenant: useMutation(m((id: string) => saasAdminApi.refresh(id))),
    confirmPayment: useMutation(m((id: string) => saasAdminApi.confirmPayment(id))),
    rejectPayment: useMutation(
      m(({ id, reason }: { id: string; reason: string }) => saasAdminApi.rejectPayment(id, reason)),
    ),
    recordPayment: useMutation(
      m(({ invoiceId, body }: { invoiceId: string; body: SaasRecordPaymentInput }) =>
        saasAdminApi.recordPayment(invoiceId, body),
      ),
    ),
    voidInvoice: useMutation(
      m(({ invoiceId, reason }: { invoiceId: string; reason: string }) =>
        saasAdminApi.voidInvoice(invoiceId, reason),
      ),
    ),
    run: useMutation(m(() => saasAdminApi.run())),
  };
}
