'use client';

import { useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { useDeviceSetting } from '@/hooks/use-device-setting';

/**
 * The branch this desk checks in at: a branch-locked receptionist's own branch; otherwise this
 * device's choice, else the staff member's branch, else the only branch. Shared by the
 * attendance page and the top bar (check-in and branch picker).
 */
export function useDeskBranch() {
  const { data: me } = useMe();
  const { data: branches = [] } = useBranches();
  const [stored, setStored] = useDeviceSetting(`gympin.deskBranch.${me?.tenant?.id ?? ''}`);
  const locked = !!me?.branchLocked && !!me.branch;
  const valid = (id: string | null | undefined) => (id && branches.some((b) => b.id === id) ? id : null);
  const deskBranch = locked
    ? me!.branch!.id
    : (valid(stored) ?? valid(me?.branch?.id) ?? (branches.length === 1 ? branches[0]!.id : null));
  return { branches, deskBranch, locked, setDeskBranch: setStored };
}
