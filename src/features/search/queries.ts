'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';

import { searchApi } from './api';
import { searchKeys } from './keys';

export { searchKeys };

/** Debounce `q` before passing it; nothing is fetched under 2 characters (the API needs 2). */
export function useGlobalSearch(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: searchKeys.global(term),
    queryFn: ({ signal }) => searchApi.global(term, signal),
    enabled: term.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}
