import { api } from '@/lib/api/client';
import type { ContactInput, OkResponse, Paginated, PublicGymListItem, publicGymsQuerySchema } from '@/shared';
import type { z } from 'zod';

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
  /** A visitor flags a post for GymPin to look at. */
  reportPost: (slug: string, postId: string, reason: string) =>
    api.post<OkResponse>(`/public/gyms/${slug}/posts/${postId}/report`, { reason }),
};
