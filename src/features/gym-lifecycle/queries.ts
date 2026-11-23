'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { refreshPublicSite } from '@/features/public/actions';
import { saasAdminKeys } from '@/features/saas-admin/keys';

import {
  type AdminGymDeletionInput,
  type AdminGymFilter,
  type AdminGymStatusInput,
  gymLifecycleApi,
} from './api';
import { gymLifecycleKeys } from './keys';

export type { AdminGymFilter } from './api';
export type { AdminGymLifecycle, AdminGymRow } from '@/shared';

export const useAdminGyms = (status: AdminGymFilter) =>
  useQuery({
    queryKey: gymLifecycleKeys.list(status),
    queryFn: () => gymLifecycleApi.list(status),
    placeholderData: keepPreviousData,
  });

export function useGymLifecycleMutations() {
  const qc = useQueryClient();
  const onSuccess = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: gymLifecycleKeys.all }),
      qc.invalidateQueries({ queryKey: saasAdminKeys.all }),
      // a stopped or archived gym leaves the public site now, not after its cache runs out
      refreshPublicSite(),
    ]);
  return {
    setStatus: useMutation({
      mutationFn: ({ id, body }: { id: string; body: AdminGymStatusInput }) =>
        gymLifecycleApi.setStatus(id, body),
      onSuccess,
    }),
    cancelPlanned: useMutation({ mutationFn: gymLifecycleApi.cancelPlanned, onSuccess }),
    scheduleDeletion: useMutation({
      mutationFn: ({ id, body }: { id: string; body: AdminGymDeletionInput }) =>
        gymLifecycleApi.scheduleDeletion(id, body),
      onSuccess,
    }),
    cancelDeletion: useMutation({ mutationFn: gymLifecycleApi.cancelDeletion, onSuccess }),
  };
}
