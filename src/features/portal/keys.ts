import type { PortalPreviewInput } from './api';

export const portalKeys = {
  all: (token: string) => ['portal', token] as const,
  me: (token: string) => [...portalKeys.all(token), 'me'] as const,
  plans: (token: string) => [...portalKeys.all(token), 'plans'] as const,
  preview: (token: string, q: PortalPreviewInput) => [...portalKeys.all(token), 'preview', q] as const,
};
