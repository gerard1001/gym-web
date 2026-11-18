'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { isApiError } from '@/lib/api/errors';

import { type PortalClaimInput, type PortalPreviewInput, portalApi } from './api';
import { portalKeys } from './keys';

export { portalKeys };
export { MEMBER_SESSION } from './api';

/** A dead link won't come back by retrying. */
/** A dead link or a signed-out member won't come back by retrying. */
const noRetryOnLink = (count: number, error: unknown) =>
  !(
    isApiError(error) &&
    [
      'LINK_INVALID',
      'LINK_EXPIRED',
      'MEMBER_UNAUTHENTICATED',
      'MEMBER_REQUIRED',
      'NOT_YOUR_MEMBERSHIP',
    ].includes(error.code)
  ) && count < 2;

export function usePortalMe(token: string) {
  return useQuery({
    queryKey: portalKeys.me(token),
    queryFn: () => portalApi.me(token),
    retry: noRetryOnLink,
    // logo / cover / photo links are signed for about an hour: refresh before they expire
    refetchInterval: 45 * 60 * 1000,
  });
}

export function usePortalCalendar(token: string, range: { from?: string; to?: string }) {
  return useQuery({
    queryKey: portalKeys.calendar(token, range),
    queryFn: () => portalApi.calendar(token, range),
    placeholderData: keepPreviousData,
    retry: noRetryOnLink,
  });
}

export function usePortalPosts(token: string) {
  return useQuery({
    queryKey: portalKeys.posts(token),
    queryFn: () => portalApi.posts(token),
    retry: noRetryOnLink,
  });
}

/** One whole post (null = none open). */
export function usePortalPost(token: string, id: string | null) {
  return useQuery({
    queryKey: portalKeys.post(token, id ?? ''),
    queryFn: () => portalApi.post(token, id!),
    enabled: !!id,
    retry: noRetryOnLink,
  });
}

export function usePortalPlans(token: string, enabled = true) {
  return useQuery({
    queryKey: portalKeys.plans(token),
    queryFn: () => portalApi.plans(token),
    enabled,
    staleTime: 5 * 60 * 1000,
    retry: noRetryOnLink,
  });
}

/** Price and dates for a chosen option (null = nothing chosen yet). */
export function usePortalPreview(token: string, input: PortalPreviewInput | null) {
  return useQuery({
    queryKey: portalKeys.preview(token, input ?? {}),
    queryFn: () => portalApi.preview(token, input!),
    enabled: !!input,
    placeholderData: keepPreviousData,
    retry: false,
  });
}

export function usePortalClaimMutations(token: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: portalKeys.me(token) });
  return {
    claim: useMutation({
      mutationFn: (body: PortalClaimInput) => portalApi.claim(token, body),
      onSuccess: refresh,
    }),
    cancel: useMutation({ mutationFn: (id: string) => portalApi.cancelClaim(token, id), onSuccess: refresh }),
  };
}

export function usePortalEvents(token: string) {
  return useQuery({
    queryKey: portalKeys.events(token),
    queryFn: () => portalApi.events(token),
    retry: noRetryOnLink,
  });
}

export function usePortalEventMutations(token: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: portalKeys.events(token) });
  return {
    signup: useMutation({
      mutationFn: ({ id, guests, note }: { id: string; guests: number; note?: string }) =>
        portalApi.eventSignup(token, id, { guests, note }),
      onSuccess: refresh,
    }),
    cancel: useMutation({ mutationFn: (id: string) => portalApi.eventCancel(token, id), onSuccess: refresh }),
  };
}

export function usePortalMessages(token: string) {
  return useQuery({
    queryKey: portalKeys.messages(token),
    queryFn: () => portalApi.messages(token),
    retry: noRetryOnLink,
  });
}
