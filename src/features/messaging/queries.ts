'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { MessageTemplateList, TemplateKey } from '@/shared';

import {
  type BuiltinTemplateUpdate,
  type ConsentInput,
  type CustomTemplateInput,
  type CustomTemplateUpdate,
  type MessageListQuery,
  type PreviewInput,
  type ReminderRuleInput,
  type ReminderRuleUpdate,
  type RunRemindersInput,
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

export function useMessageTemplates(enabled = true) {
  return useQuery({
    queryKey: messagingKeys.templates(),
    queryFn: messagingApi.templates,
    staleTime: 60 * 1000,
    enabled,
  });
}

/** Server-side fill for one member (pass null to stay idle). */
export function useTemplatePreview(input: PreviewInput | null) {
  return useQuery({
    queryKey: messagingKeys.preview(input ?? {}),
    queryFn: ({ signal }) => messagingApi.preview(input!, signal),
    enabled: !!input,
    placeholderData: keepPreviousData,
  });
}

type BuiltinKey = Exclude<TemplateKey, 'CUSTOM'>;

export function useTemplateMutations() {
  const qc = useQueryClient();
  const setList = (list: MessageTemplateList) => qc.setQueryData(messagingKeys.templates(), list);
  const refetch = () => qc.invalidateQueries({ queryKey: messagingKeys.templates() });
  return {
    updateBuiltin: useMutation({
      mutationFn: ({ key, body }: { key: BuiltinKey; body: BuiltinTemplateUpdate }) =>
        messagingApi.updateBuiltin(key, body),
      onSuccess: setList,
    }),
    resetBuiltin: useMutation({
      mutationFn: (key: BuiltinKey) => messagingApi.resetBuiltin(key),
      onSuccess: setList,
    }),
    createCustom: useMutation({
      mutationFn: (body: CustomTemplateInput) => messagingApi.createCustom(body),
      onSuccess: refetch,
    }),
    updateCustom: useMutation({
      mutationFn: ({ id, body }: { id: string; body: CustomTemplateUpdate }) =>
        messagingApi.updateCustom(id, body),
      onSuccess: refetch,
    }),
    deleteCustom: useMutation({
      mutationFn: (id: string) => messagingApi.deleteCustom(id),
      onSuccess: refetch,
    }),
  };
}

export function useReminderRules() {
  return useQuery({ queryKey: messagingKeys.reminders(), queryFn: messagingApi.reminderRules });
}

export function useReminderMutations() {
  const qc = useQueryClient();
  const refetch = () => qc.invalidateQueries({ queryKey: messagingKeys.reminders() });
  return {
    create: useMutation({
      mutationFn: (body: ReminderRuleInput) => messagingApi.createRule(body),
      onSuccess: refetch,
    }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: ReminderRuleUpdate }) =>
        messagingApi.updateRule(id, body),
      onSuccess: refetch,
    }),
    remove: useMutation({ mutationFn: (id: string) => messagingApi.deleteRule(id), onSuccess: refetch }),
    starter: useMutation({
      mutationFn: (channel: 'WHATSAPP' | 'SMS') => messagingApi.starterRules(channel),
      onSuccess: refetch,
    }),
    /** A real run sends messages: refresh the log and the rules' "last sent". */
    run: useMutation({
      mutationFn: (body: RunRemindersInput) => messagingApi.runReminders(body),
      onSuccess: (r) => (r.dryRun ? undefined : qc.invalidateQueries({ queryKey: messagingKeys.all })),
    }),
  };
}
