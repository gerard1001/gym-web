import 'server-only';

import { cacheLife, cacheTag } from 'next/cache';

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

import { PUBLIC_CACHE_TAG } from './keys';

/**
 * Cached, cookie-less reads for the public site (part of the static shell, refreshed every few
 * minutes, or at once through `refreshPublicSite()` after a gym's listing changes). All return
 * null when the API is down, so pages still render.
 */

/**
 * Sets the cache entry's lifetime from what came back. A real answer keeps `profile`; null (the API
 * was down, or not found) is refreshed after about 10 seconds instead of minutes, so a short outage
 * or restart doesn't leave "0 cities" on the site. Same stale/expire as 'minutes' so pages keep
 * their prerender behaviour. Call it once, last, inside a 'use cache' function.
 */
function keep<T>(data: T | null, profile: 'minutes' | 'seconds'): T | null {
  if (profile === 'seconds') cacheLife('seconds');
  else if (data === null) cacheLife({ stale: 300, revalidate: 10, expire: 3600 });
  else cacheLife('minutes');
  cacheTag(PUBLIC_CACHE_TAG);
  return data;
}

export async function getPublicStats() {
  'use cache';
  return keep(await publicApi<{ listedGyms: number; cities: number }>('/public/stats'), 'minutes');
}

export async function getPublicCities() {
  'use cache';
  return keep(await publicApi<{ city: string; gyms: number }[]>('/public/cities'), 'minutes');
}

/** A first page of listed gyms for the home page. */
export async function getFeaturedGyms() {
  'use cache';
  return keep(await publicApi<Paginated<PublicGymListItem>>('/public/gyms', { pageSize: 6 }), 'minutes');
}

export async function getPublicGym(slug: string) {
  'use cache';
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  return keep(await publicApi<PublicGymDetail>(`/public/gyms/${slug}`), 'minutes');
}

export async function getPublicPromotions(slug: string) {
  'use cache';
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  return keep(await publicApi<PublicPromotion[]>(`/public/gyms/${slug}/promotions`), 'minutes');
}

/** GymPin's public plans for the pricing page. */
export async function getPublicSaasPlans() {
  'use cache';
  return keep(await publicApi<SaasPlanInfo[]>('/public/saas-plans'), 'minutes');
}

/** A gym's public posts, 10 a page (pinned first). */
export async function getPublicGymPosts(slug: string, page = 1) {
  'use cache';
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  return keep(await publicApi<PublicGymPosts>(`/public/gyms/${slug}/posts`, { page }), 'minutes');
}

/** One post (its share link). */
export async function getPublicGymPost(slug: string, id: string) {
  'use cache';
  if (!/^[a-z0-9-]{1,80}$/.test(slug) || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  return keep(await publicApi<PublicGymPost>(`/public/gyms/${slug}/posts/${id}`), 'minutes');
}

/** A gym's upcoming events. */
export async function getPublicGymEvents(slug: string) {
  'use cache';
  if (!/^[a-z0-9-]{1,80}$/.test(slug)) return null;
  return keep(await publicApi<PublicGymEvent[]>(`/public/gyms/${slug}/events`), 'seconds');
}

/** One event (places left change quickly: short cache). */
export async function getPublicGymEvent(slug: string, id: string) {
  'use cache';
  if (!/^[a-z0-9-]{1,80}$/.test(slug) || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  return keep(await publicApi<PublicGymEventDetail>(`/public/gyms/${slug}/events/${id}`), 'seconds');
}
