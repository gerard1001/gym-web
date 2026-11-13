import type { GroupListQuery } from './api';

export const groupKeys = {
  all: ['groups'] as const,
  list: (q: GroupListQuery) => [...groupKeys.all, 'list', q] as const,
  detail: (id: string, includeFormer: boolean) =>
    [...groupKeys.all, 'detail', id, { includeFormer }] as const,
};
