import { api } from '@/lib/api/client';
import type {
  MemberConsent,
  MessageList,
  MessageSent,
  MessagingStatus,
  OutboundMessage,
  memberConsentSchema,
  messageListQuerySchema,
  sendMemberMessageSchema,
  testMessageSchema,
} from '@/shared';
import type { z } from 'zod';

export type SendMessageInput = z.input<typeof sendMemberMessageSchema>;
export type TestMessageInput = z.input<typeof testMessageSchema>;
export type ConsentInput = z.input<typeof memberConsentSchema>;
export type MessageListQuery = Partial<z.input<typeof messageListQuerySchema>>;

/** WhatsApp and SMS to members. A provider error comes back as a FAILED message, not an HTTP error. */
export const messagingApi = {
  status: () => api.get<MessagingStatus>('/messaging/status'),
  /** One key per send action: a retry with the same key never sends twice (`replayed`). */
  send: (memberId: string, body: SendMessageInput, idempotencyKey: string) =>
    api.post<MessageSent>(`/members/${memberId}/messages`, body, { idempotencyKey }),
  /** settings.manage: send to any number to check the setup. */
  test: (body: TestMessageInput) => api.post<OutboundMessage>('/messaging/test', body),
  list: (query: MessageListQuery) => api.get<MessageList>('/messages', { query }),
  consents: (memberId: string) => api.get<MemberConsent[]>(`/members/${memberId}/consents`),
  setConsent: (memberId: string, body: ConsentInput) =>
    api.put<MemberConsent[]>(`/members/${memberId}/consents`, body),
};
