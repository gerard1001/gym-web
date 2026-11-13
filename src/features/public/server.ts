import 'server-only';

import { cacheLife } from 'next/cache';

import { publicApi } from '@/lib/api/server';
import type {
  Paginated,
  PublicGymDetail,
  PublicGymEvent,
  PublicGymEventDetail,
  PublicGymListItem,
  PublicPromotion,
  PublicGymPost,
  PublicGymPosts,
  SaasPlanInfo,
} from '@/shared';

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

/** A gym's public posts, 10 a page (pinned first). */
export async function getPublicGymPosts(slug: string, page = 1) {
  'use cache';
  cacheLife('minutes');
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  return publicApi<PublicGymPosts>(`/public/gyms/${slug}/posts`, { page });
}

/** One post (its share link). */
export async function getPublicGymPost(slug: string, id: string) {
  'use cache';
  cacheLife('minutes');
  if (!/^[a-z0-9-]{1,80}$/.test(slug) || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  return publicApi<PublicGymPost>(`/public/gyms/${slug}/posts/${id}`);
}

/** A gym's upcoming events. */
export async function getPublicGymEvents(slug: string) {
  'use cache';
  cacheLife('seconds');
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  return publicApi<PublicGymEvent[]>(`/public/gyms/${slug}/events`);
}

/** One event (places left change quickly: short cache). */
export async function getPublicGymEvent(slug: string, id: string) {
  'use cache';
  cacheLife('seconds');
  if (!/^[a-z0-9-]{1,80}$/.test(slug) || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  return publicApi<PublicGymEventDetail>(`/public/gyms/${slug}/events/${id}`);
}
