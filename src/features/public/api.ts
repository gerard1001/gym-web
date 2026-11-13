import { api } from '@/lib/api/client';
import type {
  ContactInput,
  OkResponse,
  Paginated,
  PublicEventSignupResult,
  PublicGymListItem,
  eventSignupSchema,
  publicGymsQuerySchema,
} from '@/shared';
import type { z } from 'zod';

export type EventSignupInput = z.input<typeof eventSignupSchema>;

/** `near` is sent as "lat,lng" text. */
export type PublicGymsQuery = Omit<Partial<z.input<typeof publicGymsQuerySchema>>, 'near'> & {
  near?: string;
};

/** Public, unauthenticated: the gym directory and the GymPin contact form. */
export const publicApi = {
  gyms: (query: PublicGymsQuery, signal?: AbortSignal) =>
    api.get<Paginated<PublicGymListItem>>('/public/gyms', { query, signal }),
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
  reportPost: (slug: string, postId: string, reason: string) =>
    api.post<OkResponse>(`/public/gyms/${slug}/posts/${postId}/report`, { reason }),
};
