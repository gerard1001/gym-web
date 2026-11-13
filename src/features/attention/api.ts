import { api } from '@/lib/api/client';
import type { Attention } from '@/shared';

/** What staff should act on, filtered by the caller's permissions (null = not theirs to act on). */
export const attentionApi = {
  get: () => api.get<Attention>('/attention'),
};
