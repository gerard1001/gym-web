'use client';

import { useQuery } from '@tanstack/react-query';

import { useLiveConnected } from '@/features/live/queries';

import { attentionApi } from './api';
import { attentionKeys } from './keys';

export { attentionKeys };

const POLL_MS = 60_000;

/**
 * Sidebar badges. Live events keep it fresh; while the event stream is down it polls every minute.
 * Pass `poll` from one place only (the app shell), so there is a single timer.
 */
export function useAttention({ poll = false }: { poll?: boolean } = {}) {
  const live = useLiveConnected();
  return useQuery({
    queryKey: attentionKeys.all,
    queryFn: attentionApi.get,
    staleTime: 30_000,
    refetchInterval: poll && !live ? POLL_MS : false,
  });
}
