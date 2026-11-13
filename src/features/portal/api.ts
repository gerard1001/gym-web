import { api } from '@/lib/api/client';
import type {
  PortalClaim,
  PortalMe,
  PortalPlan,
  PortalPreview,
  portalClaimSchema,
  portalPreviewSchema,
} from '@/shared';
import type { z } from 'zod';

export type PortalPreviewInput = z.input<typeof portalPreviewSchema>;
export type PortalClaimInput = z.input<typeof portalClaimSchema>;

/**
 * The member page (/m/<token>): no login, the personal link's token goes in X-Member-Link on
 * every call. Errors are 404 LINK_INVALID / LINK_EXPIRED, never a sign-in redirect.
 */
const withToken = (token: string) => ({ headers: { 'X-Member-Link': token } });

export const portalApi = {
  me: (token: string) => api.get<PortalMe>('/portal/me', withToken(token)),
  plans: (token: string) => api.get<PortalPlan[]>('/portal/plans', withToken(token)),
  preview: (token: string, body: PortalPreviewInput) =>
    api.post<PortalPreview>('/portal/preview', body, withToken(token)),
  /** "I paid": the member paid the gym directly and sends the transaction ID. */
  claim: (token: string, body: PortalClaimInput) =>
    api.post<PortalClaim>('/portal/claims', body, withToken(token)),
  cancelClaim: (token: string, id: string) =>
    api.post<PortalClaim>(`/portal/claims/${id}/cancel`, undefined, withToken(token)),
};
