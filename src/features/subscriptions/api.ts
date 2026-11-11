import { api } from '@/lib/api/client';
import type { SubscriptionCreated, SubscriptionPreview, createSubscriptionSchema } from '@/shared';
import type { z } from 'zod';

export type SaleInput = z.input<typeof createSubscriptionSchema>;

export const subscriptionsApi = {
  /** What a sale would look like: dates, price breakdown, discounts that do/don't apply. Saves nothing. */
  preview: (memberId: string, body: SaleInput, signal?: AbortSignal) =>
    api.post<SubscriptionPreview>(`/members/${memberId}/subscriptions/preview`, body, { signal }),
  create: (memberId: string, body: SaleInput) =>
    api.post<SubscriptionCreated>(`/members/${memberId}/subscriptions`, body),
};
