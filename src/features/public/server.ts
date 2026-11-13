import 'server-only';

import { cacheLife } from 'next/cache';

import { publicApi } from '@/lib/api/server';
import type { Paginated, PublicGymDetail, PublicGymListItem, PublicPromotion, SaasPlanInfo } from '@/shared';

/**
 * Cached, cookie-less reads for the public site (part of the static shell, refreshed every few
 * minutes). All return null when the API is down, so pages still render.
 */

export async function getPublicStats() {
  'use cache';
  cacheLife('minutes');
  return publicApi<{ listedGyms: number; cities: number }>('/public/stats');
}

export async function getPublicCities() {
  'use cache';
  cacheLife('minutes');
  return publicApi<{ city: string; gyms: number }[]>('/public/cities');
}

/** A first page of listed gyms for the home page. */
export async function getFeaturedGyms() {
  'use cache';
  cacheLife('minutes');
  return publicApi<Paginated<PublicGymListItem>>('/public/gyms', { pageSize: 6 });
}

export async function getPublicGym(slug: string) {
  'use cache';
  cacheLife('minutes');
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  return publicApi<PublicGymDetail>(`/public/gyms/${slug}`);
}

export async function getPublicPromotions(slug: string) {
  'use cache';
  cacheLife('minutes');
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  return publicApi<PublicPromotion[]>(`/public/gyms/${slug}/promotions`);
}

/** GymPin's public plans for the pricing page. */
export async function getPublicSaasPlans() {
  'use cache';
  cacheLife('minutes');
  return publicApi<SaasPlanInfo[]>('/public/saas-plans');
}
