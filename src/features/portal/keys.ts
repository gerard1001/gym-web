import type { PortalPreviewInput } from './api';

export const portalKeys = {
  all: (token: string) => ['portal', token] as const,
  me: (token: string) => [...portalKeys.all(token), 'me'] as const,
  plans: (token: string) => [...portalKeys.all(token), 'plans'] as const,
  posts: (token: string) => [...portalKeys.all(token), 'posts'] as const,
  post: (token: string, id: string) => [...portalKeys.all(token), 'post', id] as const,
  messages: (token: string) => [...portalKeys.all(token), 'messages'] as const,
  events: (token: string) => [...portalKeys.all(token), 'events'] as const,
  calendar: (token: string, range: { from?: string; to?: string }) =>
    [...portalKeys.all(token), 'calendar', range] as const,
  preview: (token: string, q: PortalPreviewInput) => [...portalKeys.all(token), 'preview', q] as const,
};
