'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { type AdminMessageFilter, platformAdminApi } from './api';
import { platformAdminKeys } from './keys';

export type { AdminMessageFilter } from './api';
export type { AdminContactMessage, AdminStats } from '@/shared';

export const useAdminStats = () =>
  useQuery({ queryKey: platformAdminKeys.stats(), queryFn: platformAdminApi.stats });

export const useAdminMessages = (status: AdminMessageFilter = 'all') =>
  useQuery({
    queryKey: platformAdminKeys.messages(status),
    queryFn: () => platformAdminApi.messages(status),
    placeholderData: keepPreviousData,
  });

export function useAdminMessageStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'NEW' | 'HANDLED' }) =>
      platformAdminApi.setMessageStatus(id, status),
    onSuccess: () => qc.invalidateQueries({ queryKey: platformAdminKeys.all }),
  });
}
