import { api } from '@/lib/api/client';
import type { GlobalSearch } from '@/shared';

/** The top-bar search: members, payments, invoices, groups and payers (sections the caller can't see are null). */
export const searchApi = {
  global: (q: string, signal?: AbortSignal) => api.get<GlobalSearch>('/search', { query: { q }, signal }),
};
