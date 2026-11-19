import { api } from '@/lib/api/client';
import type {
  MemberConsent,
  MessageTemplateList,
  OkResponse,
  ReminderRule,
  ReminderRunResult,
  TemplateKey,
  TemplatePreview,
  MessageList,
  MessageSent,
  MessagingStatus,
  OutboundMessage,
  memberConsentSchema,
  messageListQuerySchema,
  sendMemberMessageSchema,
  testMessageSchema,
  customTemplateSchema,
  reminderRuleSchema,
  runRemindersSchema,
  updateReminderRuleSchema,
  templatePreviewSchema,
  updateBuiltinTemplateSchema,
  updateCustomTemplateSchema,
  Language,
} from '@/shared';
import type { z } from 'zod';

export type SendMessageInput = z.input<typeof sendMemberMessageSchema>;
export type TestMessageInput = z.input<typeof testMessageSchema>;
export type ConsentInput = z.input<typeof memberConsentSchema>;
export type BuiltinTemplateUpdate = z.input<typeof updateBuiltinTemplateSchema>;
export type CustomTemplateInput = z.input<typeof customTemplateSchema>;
export type CustomTemplateUpdate = z.input<typeof updateCustomTemplateSchema>;
export type PreviewInput = z.input<typeof templatePreviewSchema>;
export type ReminderRuleInput = z.input<typeof reminderRuleSchema>;
export type ReminderRuleUpdate = z.input<typeof updateReminderRuleSchema>;
export type RunRemindersInput = z.input<typeof runRemindersSchema>;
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

  /** Built-ins (always all 8) and the gym's own. Editing needs settings.manage. */
  /** Built-ins in `language` (default: the gym's); `custom` has one entry per name and language. */
  templates: (language?: Language) =>
    api.get<MessageTemplateList>('/message-templates', { query: language ? { language } : undefined }),
  /** Fills a text or a saved template for a member (or with sample values). */
  preview: (body: PreviewInput, signal?: AbortSignal) =>
    api.post<TemplatePreview>('/message-templates/preview', body, { signal }),
  updateBuiltin: (key: Exclude<TemplateKey, 'CUSTOM'>, body: BuiltinTemplateUpdate) =>
    api.put<MessageTemplateList>(`/message-templates/${key}`, body),
  /** Back to GymPin's text in that language. */
  resetBuiltin: (key: Exclude<TemplateKey, 'CUSTOM'>, language: Language) =>
    api.delete<MessageTemplateList>(`/message-templates/${key}`, { query: { language } }),
  createCustom: (body: CustomTemplateInput) => api.post<OkResponse>('/message-templates', body),
  updateCustom: (id: string, body: CustomTemplateUpdate) =>
    api.patch<OkResponse>(`/message-templates/custom/${id}`, body),
  deleteCustom: (id: string) => api.delete<OkResponse>(`/message-templates/custom/${id}`),

  /** Automatic reminders; changing them needs settings.manage. */
  reminderRules: () => api.get<ReminderRule[]>('/reminder-rules'),
  createRule: (body: ReminderRuleInput) => api.post<ReminderRule>('/reminder-rules', body),
  updateRule: (id: string, body: ReminderRuleUpdate) =>
    api.patch<ReminderRule>(`/reminder-rules/${id}`, body),
  deleteRule: (id: string) => api.delete<OkResponse>(`/reminder-rules/${id}`),
  /** The recommended set (active); only while the gym has no rules (409 RULES_EXIST). */
  starterRules: (channel: 'WHATSAPP' | 'SMS') =>
    api.post<ReminderRule[]>('/reminder-rules/starter-set', { channel }),
  /** Send what is due now (ignores the send hour), or with dryRun only list it. Safe to repeat. */
  runReminders: (body: RunRemindersInput) => api.post<ReminderRunResult>('/reminders/run', body),
};
