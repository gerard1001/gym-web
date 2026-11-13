'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/features/dashboard/keys';
import { memberKeys } from '@/features/members/keys';
import { paymentKeys } from '@/features/payments/keys';

import {
  type GroupInput,
  type GroupListQuery,
  type GroupSaleInput,
  type GroupUpdate,
  groupsApi,
} from './api';
import { groupKeys } from './keys';

export { groupKeys };

export function useGroups(query: GroupListQuery) {
  return useQuery({ queryKey: groupKeys.list(query), queryFn: () => groupsApi.list(query) });
}

export function useGroup(id: string, includeFormer = false) {
  return useQuery({
    queryKey: groupKeys.detail(id, includeFormer),
    queryFn: () => groupsApi.get(id, includeFormer),
  });
}

/** Group membership shows on member pages too (their groups list). */
function useInvalidate() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: groupKeys.all }),
      qc.invalidateQueries({ queryKey: memberKeys.all }),
    ]);
}

export function useSaveGroup() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: GroupInput | GroupUpdate }) =>
      id ? groupsApi.update(id, body) : groupsApi.create(body as GroupInput),
    onSuccess: invalidate,
  });
}

export function useAddGroupMembers(groupId: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (memberIds: string[]) => groupsApi.addMembers(groupId, memberIds),
    onSuccess: invalidate,
  });
}

export function useRemoveGroupMember(groupId: string) {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (memberId: string) => groupsApi.removeMember(groupId, memberId),
    onSuccess: invalidate,
  });
}

/** Dry run = preview only: nothing is saved, so nothing is invalidated. */
export function useGroupSale(groupId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (body: GroupSaleInput) => groupsApi.sell(groupId, body),
    onSuccess: (result) =>
      result.dryRun
        ? undefined
        : Promise.all([
            qc.invalidateQueries({ queryKey: groupKeys.all }),
            qc.invalidateQueries({ queryKey: memberKeys.all }),
            qc.invalidateQueries({ queryKey: paymentKeys.all }),
            qc.invalidateQueries({ queryKey: dashboardKeys.all }),
          ]),
  });
}
