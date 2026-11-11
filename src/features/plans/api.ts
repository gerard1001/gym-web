import { api } from '@/lib/api/client';
import type { Plan, PriceOption, planSchema, priceOptionSchema, updatePriceOptionSchema } from '@/shared';
import type { z } from 'zod';

export type PlanInput = z.input<typeof planSchema>;
export type PriceOptionInput = z.input<typeof priceOptionSchema>;
export type PriceOptionUpdate = z.input<typeof updatePriceOptionSchema>;

export const plansApi = {
  list: (includeArchived = false) =>
    api.get<Plan[]>('/plans', { query: { includeArchived: includeArchived || undefined } }),
  get: (id: string) => api.get<Plan>(`/plans/${id}`),
  create: (body: PlanInput) => api.post<Plan>('/plans', body),
  update: (id: string, body: Partial<PlanInput>) => api.patch<Plan>(`/plans/${id}`, body),
  starterSet: () => api.post<Plan[]>('/plans/starter-set'),
  addOption: (planId: string, body: PriceOptionInput) =>
    api.post<PriceOption>(`/plans/${planId}/options`, body),
  updateOption: (planId: string, optionId: string, body: PriceOptionUpdate) =>
    api.patch<PriceOption>(`/plans/${planId}/options/${optionId}`, body),
};
