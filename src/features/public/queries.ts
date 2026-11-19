'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';

import { usePageLanguage } from '@/lib/page-language';
import type { ContactInput } from '@/shared';

import { type EventSignupInput, type PublicGymsQuery, publicApi } from './api';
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

export function useEventSignup(slug: string, eventId: string) {
  // the visitor's emails (signed up, place opened, cancelled) come in the page's language
  const language = usePageLanguage();
  return useMutation({
    mutationFn: (body: EventSignupInput) => publicApi.eventSignup(slug, eventId, { language, ...body }),
  });
}

export function useCancelEventSignup() {
  return useMutation({ mutationFn: (token: string) => publicApi.cancelEventSignup(token) });
}
