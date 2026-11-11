import { api } from '@/lib/api/client';
import type { Discount, discountListQuerySchema } from '@/shared';
import type { z } from 'zod';

export type DiscountListQuery = Partial<z.input<typeof discountListQuerySchema>>;

export const discountsApi = {
  /** A plain array (not paginated). `forSale: 'true'` = usable today; `planId` drops ones for other plans. */
  list: (query: DiscountListQuery) => api.get<Discount[]>('/discounts', { query }),
};
