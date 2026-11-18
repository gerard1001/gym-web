import { api } from '@/lib/api/client';
import type {
  GymPostCard,
  GymPostInfo,
  MemberCalendar,
  MemberGymEvent,
  PortalMessage,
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
 * The member page: by personal link (/m/<token>, the token goes in X-Member-Link) or signed in by
 * phone (/m, cookie; pass MEMBER_SESSION as the token). Errors are 404 LINK_INVALID / LINK_EXPIRED, never a sign-in redirect.
 */
/** Empty token = the signed-in member (cookie from /member-auth); the selected gym is used. */
export const MEMBER_SESSION = '';
const withToken = (token: string) => (token ? { headers: { 'X-Member-Link': token } } : {});

export const portalApi = {
  me: (token: string) => api.get<PortalMe>('/portal/me', withToken(token)),
  plans: (token: string) => api.get<PortalPlan[]>('/portal/plans', withToken(token)),
  /** Upcoming events (public + members-only) with my sign-up. */
  events: (token: string) => api.get<MemberGymEvent[]>('/portal/events', withToken(token)),
  eventSignup: (token: string, id: string, body: { guests: number; note?: string }) =>
    api.post<{ status: string }>(`/portal/events/${id}/signup`, body, withToken(token)),
  eventCancel: (token: string, id: string) =>
    api.post<unknown>(`/portal/events/${id}/cancel`, undefined, withToken(token)),
  /** What the gym sent this member (app, WhatsApp, SMS), newest first, 90 days. */
  messages: (token: string) => api.get<PortalMessage[]>('/portal/messages', withToken(token)),
  /** The gym's posts for members (public + members-only). */
  posts: (token: string) => api.get<GymPostCard[]>('/portal/posts', withToken(token)),
  /** One post, public or members-only, while it's live. */
  post: (token: string, id: string) => api.get<GymPostInfo>(`/portal/posts/${id}`, withToken(token)),
  /** "My days": the member's own calendar (same shape as staff see). */
  calendar: (token: string, range: { from?: string; to?: string }) =>
    api.get<MemberCalendar>('/portal/calendar', { ...withToken(token), query: range }),
  preview: (token: string, body: PortalPreviewInput) =>
    api.post<PortalPreview>('/portal/preview', body, withToken(token)),
  /** "I paid": the member paid the gym directly and sends the transaction ID. */
  claim: (token: string, body: PortalClaimInput) =>
    api.post<PortalClaim>('/portal/claims', body, withToken(token)),
  cancelClaim: (token: string, id: string) =>
    api.post<PortalClaim>(`/portal/claims/${id}/cancel`, undefined, withToken(token)),
};
