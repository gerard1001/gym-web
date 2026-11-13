'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/features/dashboard/keys';

import {
  type DiscountInput,
  type DiscountListQuery,
  type DiscountUpdate,
  type PromotionInput,
  type PromotionListQuery,
  type PromotionUpdate,
  discountsApi,
  promotionsApi,
} from './api';

export const discountKeys = {
  all: ['discounts'] as const,
  list: (q: DiscountListQuery) => [...discountKeys.all, 'list', q] as const,
  detail: (id: string) => [...discountKeys.all, 'detail', id] as const,
  promotions: (q: PromotionListQuery) => [...discountKeys.all, 'promotions', q] as const,
  promotion: (id: string) => [...discountKeys.all, 'promotion', id] as const,
};

/** Discounts staff can apply to a sale of this plan today. */
export function useSaleDiscounts(planId: string | null, enabled = true) {
  const query: DiscountListQuery = { forSale: 'true', planId: planId ?? undefined };
  return useQuery({
    queryKey: discountKeys.list(query),
    queryFn: () => discountsApi.list(query),
    enabled: enabled && !!planId,
    staleTime: 5 * 60 * 1000,
  });
}

export function useDiscounts(query: DiscountListQuery, enabled = true) {
  return useQuery({ queryKey: discountKeys.list(query), queryFn: () => discountsApi.list(query), enabled });
}

export function useDiscount(id: string | null) {
  return useQuery({
    queryKey: discountKeys.detail(id ?? 'none'),
    queryFn: () => discountsApi.get(id!),
    enabled: !!id,
  });
}

export function usePromotions(query: PromotionListQuery) {
  return useQuery({ queryKey: discountKeys.promotions(query), queryFn: () => promotionsApi.list(query) });
}

export function usePromotion(id: string | null) {
  return useQuery({
    queryKey: discountKeys.promotion(id ?? 'none'),
    queryFn: () => promotionsApi.get(id!),
    enabled: !!id,
  });
}

/** Discounts and promotions show in sales and on the dashboard ("running promotions"). */
function useInvalidate() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: discountKeys.all }),
      qc.invalidateQueries({ queryKey: dashboardKeys.all }),
    ]);
}

export function useSaveDiscount() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: DiscountInput | DiscountUpdate }) =>
      id ? discountsApi.update(id, body as DiscountUpdate) : discountsApi.create(body as DiscountInput),
    onSuccess: invalidate,
  });
}

export function useSavePromotion() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: PromotionInput | PromotionUpdate }) =>
      id ? promotionsApi.update(id, body as PromotionUpdate) : promotionsApi.create(body as PromotionInput),
    onSuccess: invalidate,
  });
}
