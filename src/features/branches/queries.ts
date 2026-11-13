'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type BranchInput, type BranchUpdate, type ClosureInput, type HoursInput, branchesApi } from './api';
import { branchKeys } from './keys';

export { branchKeys };

export function useBranches(includeInactive = false) {
  return useQuery({
    queryKey: branchKeys.list(includeInactive),
    queryFn: () => branchesApi.list(includeInactive),
    staleTime: 5 * 60 * 1000,
  });
}

export function useBranch(id: string | null) {
  return useQuery({
    queryKey: branchKeys.detail(id ?? 'none'),
    queryFn: () => branchesApi.get(id!),
    enabled: !!id,
  });
}

function useInvalidateBranches() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: branchKeys.all });
}

export function useCreateBranch() {
  const invalidate = useInvalidateBranches();
  return useMutation({ mutationFn: (body: BranchInput) => branchesApi.create(body), onSuccess: invalidate });
}

export function useUpdateBranch() {
  const invalidate = useInvalidateBranches();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: BranchUpdate }) => branchesApi.update(id, body),
    onSuccess: invalidate,
  });
}

export function useSetBranchHours() {
  const invalidate = useInvalidateBranches();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: HoursInput }) => branchesApi.setHours(id, body),
    onSuccess: invalidate,
  });
}

export function useClosureMutations(branchId: string) {
  const invalidate = useInvalidateBranches();
  return {
    add: useMutation({
      mutationFn: (body: ClosureInput) => branchesApi.addClosure(branchId, body),
      onSuccess: invalidate,
    }),
    remove: useMutation({
      mutationFn: (closureId: string) => branchesApi.removeClosure(branchId, closureId),
      onSuccess: invalidate,
    }),
  };
}
