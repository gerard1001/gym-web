import { api } from '@/lib/api/client';
import type {
  Freeze,
  MembershipOverlapReport,
  FreezeChange,
  SubscriptionCancelled,
  SubscriptionChanged,
  SubscriptionCreated,
  SubscriptionPreview,
  adjustSubscriptionSchema,
  createFreezeSchema,
  createSubscriptionSchema,
  endFreezeSchema,
  extendSubscriptionSchema,
  unfreezeDaysSchema,
} from '@/shared';
import type { z } from 'zod';

export type SaleInput = z.input<typeof createSubscriptionSchema>;
export type ExtendInput = z.input<typeof extendSubscriptionSchema>;
export type AdjustInput = z.input<typeof adjustSubscriptionSchema>;
export type FreezeInput = z.input<typeof createFreezeSchema>;
export type EndFreezeInput = z.input<typeof endFreezeSchema>;
export type UnfreezeDaysInput = z.input<typeof unfreezeDaysSchema>;

export const subscriptionsApi = {
  /** What a sale would look like: dates, price breakdown, discounts that do/don't apply. Saves nothing. */
  preview: (memberId: string, body: SaleInput, signal?: AbortSignal) =>
    api.post<SubscriptionPreview>(`/members/${memberId}/subscriptions/preview`, body, { signal }),
  create: (memberId: string, body: SaleInput) =>
    api.post<SubscriptionCreated>(`/members/${memberId}/subscriptions`, body),

  extend: (id: string, body: ExtendInput) =>
    api.post<SubscriptionChanged>(`/subscriptions/${id}/extend`, body),
  adjust: (id: string, body: AdjustInput) =>
    api.post<SubscriptionChanged>(`/subscriptions/${id}/adjust`, body),
  cancel: (id: string, reason: string) =>
    api.post<SubscriptionCancelled>(`/subscriptions/${id}/cancel`, { reason }),
  suspend: (id: string, reason: string) => api.post<FreezeChange>(`/subscriptions/${id}/suspend`, { reason }),
  resume: (id: string) => api.post<FreezeChange>(`/subscriptions/${id}/resume`),
  freeze: (id: string, body: FreezeInput) => api.post<FreezeChange>(`/subscriptions/${id}/freezes`, body),
  endFreeze: (id: string, freezeId: string, body: EndFreezeInput) =>
    api.post<FreezeChange>(`/subscriptions/${id}/freezes/${freezeId}/end`, body),
  freezes: (id: string) => api.get<Freeze[]>(`/subscriptions/${id}/freezes`),
  /** Members whose live memberships overlap (read-only report for clean-up). */
  overlaps: (query: { currentOnly?: boolean; includeStacked?: boolean }) =>
    api.get<MembershipOverlapReport>('/subscriptions/overlaps', {
      query: {
        currentOnly: query.currentOnly || undefined,
        includeStacked: query.includeStacked || undefined,
      },
    }),
  /** Give back some frozen days: shortens or splits the freeze (or removes it); the end moves back. */
  unfreezeDays: (id: string, freezeId: string, body: UnfreezeDaysInput) =>
    api.post<FreezeChange>(`/subscriptions/${id}/freezes/${freezeId}/unfreeze-days`, body),
  cancelFreeze: (id: string, freezeId: string, reason: string) =>
    api.post<FreezeChange>(`/subscriptions/${id}/freezes/${freezeId}/cancel`, { reason }),
};
