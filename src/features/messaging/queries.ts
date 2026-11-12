'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  type ConsentInput,
  type MessageListQuery,
  type SendMessageInput,
  type TestMessageInput,
  messagingApi,
} from './api';
import { messagingKeys } from './keys';

export { messagingKeys };

export function useMessagingStatus(enabled = true) {
  return useQuery({
    queryKey: messagingKeys.status(),
    queryFn: messagingApi.status,
    staleTime: 60 * 1000,
    enabled,
  });
}

export function useMessages(query: MessageListQuery, enabled = true) {
  return useQuery({
    queryKey: messagingKeys.list(query),
    queryFn: () => messagingApi.list(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useMemberConsents(memberId: string) {
  return useQuery({
    queryKey: messagingKeys.consents(memberId),
    queryFn: () => messagingApi.consents(memberId),
  });
}

export function useSetConsent(memberId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: ConsentInput) => messagingApi.setConsent(memberId, body),
    onSuccess: (list) => qc.setQueryData(messagingKeys.consents(memberId), list),
  });
}

/** Sending changes the log and today's count. */
export function useSendMessage(memberId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ body, key }: { body: SendMessageInput; key: string }) =>
      messagingApi.send(memberId, body, key),
    onSuccess: () => qc.invalidateQueries({ queryKey: messagingKeys.all }),
  });
}

export function useTestMessage() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: TestMessageInput) => messagingApi.test(body),
    onSuccess: () => qc.invalidateQueries({ queryKey: messagingKeys.all }),
  });
}
