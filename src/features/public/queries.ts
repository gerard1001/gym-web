'use client';

import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query';

import { usePageLanguage } from '@/lib/page-language';
import type { ContactInput } from '@/shared';

import {
  type EventSignupInput,
  type ReportGymInput,
  type NearQuery,
  type PricesQuery,
  type PublicGymsQuery,
  type UpcomingClassesQuery,
  publicApi,
} from './api';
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

export function usePublicGym(slug: string | null) {
  return useQuery({
    queryKey: slug ? publicKeys.gym(slug) : [...publicKeys.all, 'gym', 'none'],
    queryFn: ({ signal }) => publicApi.gym(slug!, signal),
    enabled: !!slug,
    staleTime: 5 * 60 * 1000,
  });
}

export function usePublicAreas(query: { city?: string; near?: string }) {
  return useQuery({
    queryKey: publicKeys.areas(query),
    queryFn: ({ signal }) => publicApi.areas(query, signal),
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpcomingClasses(query: UpcomingClassesQuery) {
  return useQuery({
    queryKey: publicKeys.upcomingClasses(query),
    queryFn: ({ signal }) => publicApi.upcomingClasses(query, signal),
    placeholderData: keepPreviousData,
    staleTime: 60 * 1000,
  });
}

export function usePublicActivities(query: NearQuery) {
  return useQuery({
    queryKey: publicKeys.activities(query),
    queryFn: ({ signal }) => publicApi.activities(query, signal),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  });
}

export function usePublicPrices(query: PricesQuery) {
  return useQuery({
    queryKey: publicKeys.prices(query),
    queryFn: ({ signal }) => publicApi.prices(query, signal),
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
  });
}

export function useSendContact() {
  return useMutation({ mutationFn: (body: ContactInput) => publicApi.contact(body) });
}

export function useReportGym(slug: string) {
  return useMutation({ mutationFn: (body: ReportGymInput) => publicApi.reportGym(slug, body) });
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
