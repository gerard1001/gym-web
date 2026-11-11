'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { authKeys } from '@/features/auth/keys';

import { type InviteInput, type StaffProfileInput, type StaffUpdateInput, staffApi } from './api';
import { staffKeys } from './keys';

export { staffKeys };

/** Needs staff.manage; pass `enabled = false` for staff without it. */
export function useStaff(enabled = true) {
  return useQuery({ queryKey: staffKeys.list(), queryFn: staffApi.list, enabled });
}

/** Staff changes can change the signed-in user's own role/permissions too. */
function useInvalidateStaff() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: staffKeys.all }),
      qc.invalidateQueries({ queryKey: authKeys.me() }),
    ]);
}

export function useInviteStaff() {
  const invalidate = useInvalidateStaff();
  return useMutation({ mutationFn: (body: InviteInput) => staffApi.invite(body), onSuccess: invalidate });
}

export function useRevokeInvitation() {
  const invalidate = useInvalidateStaff();
  return useMutation({ mutationFn: staffApi.revokeInvitation, onSuccess: invalidate });
}

export function useUpdateStaff() {
  const invalidate = useInvalidateStaff();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: StaffUpdateInput }) => staffApi.update(id, body),
    onSuccess: invalidate,
  });
}

export function useStaffProfile(id: string | null) {
  return useQuery({
    queryKey: staffKeys.profile(id ?? 'none'),
    queryFn: () => staffApi.profile(id!),
    enabled: !!id,
  });
}

export function useSaveStaffProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: StaffProfileInput }) => staffApi.saveProfile(id, body),
    onSuccess: (_p, { id }) =>
      Promise.all([
        qc.invalidateQueries({ queryKey: staffKeys.profile(id) }),
        qc.invalidateQueries({ queryKey: staffKeys.list() }),
      ]),
  });
}
