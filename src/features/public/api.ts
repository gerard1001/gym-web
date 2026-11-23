import { api } from '@/lib/api/client';
import type {
  ContactInput,
  OkResponse,
  Paginated,
  PublicActivityCounts,
  PublicArea,
  PublicEventSignupResult,
  PublicGymDetail,
  PublicGymListItem,
  PublicPrices,
  PublicUpcomingClass,
  eventSignupSchema,
  publicGymsQuerySchema,
  reportListingSchema,
} from '@/shared';
import type { z } from 'zod';

export type EventSignupInput = z.input<typeof eventSignupSchema>;
export type ReportGymInput = z.input<typeof reportListingSchema>;

/** `near` is sent as "lat,lng" text. */
export type PublicGymsQuery = Omit<Partial<z.input<typeof publicGymsQuerySchema>>, 'near'> & {
  near?: string;
};

/** Filters shared by the location-aware lists: `near` is "lat,lng", radius in km. */
export type NearQuery = { near?: string; radiusKm?: number; city?: string };
export type UpcomingClassesQuery = NearQuery & { hours?: number; limit?: number };
export type PricesQuery = NearQuery & { activity?: string };

/** Public, unauthenticated: the gym directory and the GymPin contact form. */
export const publicApi = {
  gyms: (query: PublicGymsQuery, signal?: AbortSignal) =>
    api.get<Paginated<PublicGymListItem>>('/public/gyms', { query, signal }),
  /** One gym's public page data (the full map's directions panel). */
  gym: (slug: string, signal?: AbortSignal) => api.get<PublicGymDetail>(`/public/gyms/${slug}`, { signal }),
  /** Neighbourhoods with listed gyms; nearest first with `near`, else most gyms first. */
  areas: (query: { city?: string; near?: string }, signal?: AbortSignal) =>
    api.get<PublicArea[]>('/public/areas', { query, signal }),
  /** Classes starting in the next few hours at listed gyms. */
  upcomingClasses: (query: UpcomingClassesQuery, signal?: AbortSignal) =>
    api.get<PublicUpcomingClass[]>('/public/classes/upcoming', { query, signal }),
  /** How many gyms offer each activity / amenity. */
  activities: (query: NearQuery, signal?: AbortSignal) =>
    api.get<PublicActivityCounts>('/public/activities', { query, signal }),
  /** Prices compared across gyms that show them. */
  prices: (query: PricesQuery, signal?: AbortSignal) =>
    api.get<PublicPrices>('/public/prices', { query, signal }),
  /** A message to the GymPin team (rate limited: 5 a minute). */
  contact: (body: ContactInput) => api.post<OkResponse>('/public/contact', body),
  /** A visitor signs up for an event (`website` is the honeypot: always empty). */
  eventSignup: (slug: string, eventId: string, body: EventSignupInput) =>
    api.post<PublicEventSignupResult>(`/public/gyms/${slug}/events/${eventId}/signups`, body),
  /** The cancel link from the sign-up email. 404 LINK_INVALID, 409 EVENT_STARTED. */
  cancelEventSignup: (token: string) =>
    api.post<{ cancelled: boolean; event: { title: string; startsAt: string } }>('/public/events/cancel', {
      token,
    }),
  /** A visitor flags a post for GymPin to look at. */
  /** A visitor tells GymPin a gym page is fake, closed, wrong or offensive. */
  reportGym: (slug: string, body: ReportGymInput) =>
    api.post<OkResponse>(`/public/gyms/${slug}/report`, body),
  reportPost: (slug: string, postId: string, reason: string) =>
    api.post<OkResponse>(`/public/gyms/${slug}/posts/${postId}/report`, { reason }),
};
