'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authKeys } from '@/features/auth/keys';
import { useCan, useMe } from '@/features/auth/queries';
import type { Permission, SaasArea, SaasFeature } from '@/shared';

import { type SaasChangePlanInput, type SaasReportPaymentInput, saasApi } from './api';
import { saasKeys } from './keys';

export { saasKeys };

export function useSaasOverview() {
  return useQuery({ queryKey: saasKeys.overview(), queryFn: saasApi.overview });
}

export function useSaasPlans() {
  return useQuery({ queryKey: saasKeys.plans(), queryFn: saasApi.plans, staleTime: 5 * 60_000 });
}

export function useSaasInvoice(id: string) {
  return useQuery({ queryKey: saasKeys.invoice(id), queryFn: () => saasApi.invoice(id) });
}

/** Plan changes move the banner, features and limits on /auth/me too. */
export function useSaasMutations() {
  const qc = useQueryClient();
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: saasKeys.all }),
      qc.invalidateQueries({ queryKey: authKeys.me() }),
    ]);
  return {
    changePlan: useMutation({
      mutationFn: (body: SaasChangePlanInput) => saasApi.changePlan(body),
      onSuccess: refresh,
    }),
    cancel: useMutation({ mutationFn: saasApi.cancel, onSuccess: refresh }),
    resume: useMutation({ mutationFn: saasApi.resume, onSuccess: refresh }),
    reportPayment: useMutation({
      mutationFn: ({ invoiceId, body }: { invoiceId: string; body: SaasReportPaymentInput }) =>
        saasApi.reportPayment(invoiceId, body),
      onSuccess: refresh,
    }),
  };
}

/** The gym's plan from the session; no plan = nothing limited. */
export function useGymPlan() {
  return useMe().data?.gymPlan ?? null;
}

/** False only when the gym's plan leaves this feature out. */
export function useHasFeature(feature: SaasFeature) {
  const plan = useGymPlan();
  return !plan || plan.features.includes(feature);
}

/** True while this area is paused because GymPin isn't paid (changes there answer 402 GYM_RESTRICTED). */
export function usePaused(area: SaasArea) {
  return useGymPlan()?.paused.includes(area) ?? false;
}

/**
 * Permission + plan: the user may do this and its area isn't paused. Use for the buttons that
 * change things (sell, record a payment, check in…); a paused area hides them, and the banner
 * says why.
 */
export function useCanAct(area: SaasArea, ...required: Permission[]) {
  const allowed = useCan(...required);
  const paused = usePaused(area);
  return allowed && !paused;
}
