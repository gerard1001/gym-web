import { api } from '@/lib/api/client';
import type {
  MemberPageLink,
  MemberPageLinksRevoked,
  MessageSent,
  MessageChannel,
  PaymentClaim,
  PaymentClaimList,
  claimListQuerySchema,
  confirmClaimSchema,
  rejectClaimSchema,
} from '@/shared';
import type { z } from 'zod';

export type ClaimListQuery = Partial<z.input<typeof claimListQuerySchema>>;
export type ConfirmClaimInput = z.input<typeof confirmClaimSchema>;
export type RejectClaimInput = z.input<typeof rejectClaimSchema>;

/** Staff side of the member page: personal links, and "I paid" claims to confirm or reject. */
export const claimsApi = {
  list: (query: ClaimListQuery) => api.get<PaymentClaimList>('/payment-claims', { query }),
  /** Renewals are sold as the desk would; balance claims become a payment. */
  confirm: (id: string, body: ConfirmClaimInput) =>
    api.post<PaymentClaim>(`/payment-claims/${id}/confirm`, body),
  reject: (id: string, body: RejectClaimInput) =>
    api.post<PaymentClaim>(`/payment-claims/${id}/reject`, body),

  /** A new personal link (30 days) to copy. */
  pageLink: (memberId: string) => api.post<MemberPageLink>(`/members/${memberId}/page-link`),
  sendPageLink: (memberId: string, channel: MessageChannel) =>
    api.post<MessageSent>(`/members/${memberId}/page-link/send`, { channel }),
  /** Stops every link the member has. */
  revokePageLinks: (memberId: string) =>
    api.delete<MemberPageLinksRevoked>(`/members/${memberId}/page-links`),
};
