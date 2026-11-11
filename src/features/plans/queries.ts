'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type PlanInput, type PriceOptionInput, type PriceOptionUpdate, plansApi } from './api';
import { planKeys } from './keys';

export { planKeys };

export function usePlans(includeArchived = false) {
  return useQuery({
    queryKey: planKeys.list(includeArchived),
    queryFn: () => plansApi.list(includeArchived),
    // plans change rarely and are used in every sale
    staleTime: 5 * 60 * 1000,
  });
}

function useInvalidatePlans() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: planKeys.all });
}

export function useCreatePlan() {
  const invalidate = useInvalidatePlans();
  return useMutation({ mutationFn: plansApi.create, onSuccess: invalidate });
}

export function useUpdatePlan() {
  const invalidate = useInvalidatePlans();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<PlanInput> }) => plansApi.update(id, body),
    onSuccess: invalidate,
  });
}

export function useStarterPlans() {
  const invalidate = useInvalidatePlans();
  return useMutation({ mutationFn: plansApi.starterSet, onSuccess: invalidate });
}

export function useAddPriceOption() {
  const invalidate = useInvalidatePlans();
  return useMutation({
    mutationFn: ({ planId, body }: { planId: string; body: PriceOptionInput }) =>
      plansApi.addOption(planId, body),
    onSuccess: invalidate,
  });
}

export function useUpdatePriceOption() {
  const invalidate = useInvalidatePlans();
  return useMutation({
    mutationFn: ({ planId, optionId, body }: { planId: string; optionId: string; body: PriceOptionUpdate }) =>
      plansApi.updateOption(planId, optionId, body),
    onSuccess: invalidate,
  });
}
