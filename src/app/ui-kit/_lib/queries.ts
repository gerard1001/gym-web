'use client';

import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query';

import { fetchDemoMembers, type MembersQuery } from './demo-data';

/**
 * Data layer for the UI-kit demos, shaped exactly like a real feature module
 * (src/features/<name>/queries.ts): keys + queryOptions + hooks. Components only call the hooks.
 */
export const demoKeys = {
  all: ['demo'] as const,
  members: (params: MembersQuery) => [...demoKeys.all, 'members', params] as const,
};

export const demoMembersQuery = (params: MembersQuery) =>
  queryOptions({
    queryKey: demoKeys.members(params),
    queryFn: () => fetchDemoMembers(params),
    // keep showing the current page while the next one loads
    placeholderData: keepPreviousData,
  });

export function useDemoMembers(params: MembersQuery) {
  return useQuery(demoMembersQuery(params));
}
