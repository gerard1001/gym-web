import type { MemberListQuery } from '@/shared';

export const memberKeys = {
  all: ['members'] as const,
  lists: () => [...memberKeys.all, 'list'] as const,
  list: (query: Partial<MemberListQuery>) => [...memberKeys.lists(), query] as const,
  search: (q: string) => [...memberKeys.all, 'search', q] as const,
  detail: (id: string) => [...memberKeys.all, 'detail', id] as const,
  notes: (id: string) => [...memberKeys.all, 'notes', id] as const,
};
