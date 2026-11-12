import type { MessageListQuery } from './api';

export const messagingKeys = {
  all: ['messaging'] as const,
  status: () => [...messagingKeys.all, 'status'] as const,
  list: (q: MessageListQuery) => [...messagingKeys.all, 'list', q] as const,
  consents: (memberId: string) => [...messagingKeys.all, 'consents', memberId] as const,
  templates: () => [...messagingKeys.all, 'templates'] as const,
  reminders: () => [...messagingKeys.all, 'reminders'] as const,
  preview: (q: object) => [...messagingKeys.all, 'preview', q] as const,
};
