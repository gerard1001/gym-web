import type { MembershipStatus } from '@/shared';

/**
 * The label for selling a member a membership: "Renew membership" when they have had one (still
 * running, ending, expired, paused or starting later), "Add membership" otherwise or when no
 * member is known yet. Keys in `common`.
 */
export function membershipActionKey(status?: MembershipStatus | null): 'addMembership' | 'renewMembership' {
  return status && status !== 'NONE' ? 'renewMembership' : 'addMembership';
}
