import { api } from '@/lib/api/client';
import type {
  Discount,
  DiscountDetail,
  Promotion,
  PromotionDetail,
  discountListQuerySchema,
  discountSchema,
  promotionListQuerySchema,
  promotionSchema,
  updateDiscountSchema,
  updatePromotionSchema,
} from '@/shared';
import type { z } from 'zod';

export type DiscountListQuery = Partial<z.input<typeof discountListQuerySchema>>;
export type DiscountInput = z.input<typeof discountSchema>;
export type DiscountUpdate = z.input<typeof updateDiscountSchema>;
export type PromotionListQuery = Partial<z.input<typeof promotionListQuerySchema>>;
export type PromotionInput = z.input<typeof promotionSchema>;
export type PromotionUpdate = z.input<typeof updatePromotionSchema>;

export const discountsApi = {
  /** A plain array (not paginated). `forSale: 'true'` = usable today; `planId` drops ones for other plans. */
  list: (query: DiscountListQuery) => api.get<Discount[]>('/discounts', { query }),
  get: (id: string) => api.get<DiscountDetail>(`/discounts/${id}`),
  create: (body: DiscountInput) => api.post<Discount>('/discounts', body),
  update: (id: string, body: DiscountUpdate) => api.patch<Discount>(`/discounts/${id}`, body),
};

export const promotionsApi = {
  list: (query: PromotionListQuery) => api.get<Promotion[]>('/promotions', { query }),
  get: (id: string) => api.get<PromotionDetail>(`/promotions/${id}`),
  create: (body: PromotionInput) => api.post<Promotion>('/promotions', body),
  update: (id: string, body: PromotionUpdate) => api.patch<Promotion>(`/promotions/${id}`, body),
};
