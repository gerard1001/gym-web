'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { postModerationApi } from './api';
import { postModerationKeys } from './keys';

export { postModerationKeys };

export function usePostReports(all = false) {
  return useQuery({
    queryKey: postModerationKeys.reports(all),
    queryFn: () => postModerationApi.reports(all),
  });
}

export function useModeration() {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: postModerationKeys.all });
  return {
    hide: useMutation({
      mutationFn: ({ postId, reason }: { postId: string; reason: string }) =>
        postModerationApi.hide(postId, reason),
      onSuccess: refresh,
    }),
    unhide: useMutation({
      mutationFn: (postId: string) => postModerationApi.unhide(postId),
      onSuccess: refresh,
    }),
    dismiss: useMutation({
      mutationFn: (reportId: string) => postModerationApi.dismiss(reportId),
      onSuccess: refresh,
    }),
  };
}
