import { api } from '@/lib/api/client';
import type { ContactInput, OkResponse, Paginated, PublicGymListItem, publicGymsQuerySchema } from '@/shared';
import type { z } from 'zod';

/** `near` is sent as "lat,lng" text. */
export type PublicGymsQuery = Omit<Partial<z.input<typeof publicGymsQuerySchema>>, 'near'> & {
  near?: string;
};

/** Public, unauthenticated: the gym directory and the GymDesk contact form. */
export const publicApi = {
  gyms: (query: PublicGymsQuery, signal?: AbortSignal) =>
    api.get<Paginated<PublicGymListItem>>('/public/gyms', { query, signal }),
  /** A message to the GymDesk team (rate limited: 5 a minute). */
  contact: (body: ContactInput) => api.post<OkResponse>('/public/contact', body),
};
