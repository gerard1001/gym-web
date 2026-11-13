'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';

import type { ContactInput } from '@/shared';

import { type PublicGymsQuery, publicApi } from './api';
import { publicKeys } from './keys';

export { publicKeys };

export function usePublicGyms(query: PublicGymsQuery) {
  return useQuery({
    queryKey: publicKeys.gyms(query),
    queryFn: ({ signal }) => publicApi.gyms(query, signal),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
}

export function useSendContact() {
  return useMutation({ mutationFn: (body: ContactInput) => publicApi.contact(body) });
}

export function useReportPost(slug: string) {
  return useMutation({
    mutationFn: ({ postId, reason }: { postId: string; reason: string }) =>
      publicApi.reportPost(slug, postId, reason),
  });
}
