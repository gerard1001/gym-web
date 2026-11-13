import type { ImportRowsQuery } from './api';

export const importKeys = {
  all: ['imports'] as const,
  list: () => [...importKeys.all, 'list'] as const,
  detail: (id: string) => [...importKeys.all, 'detail', id] as const,
  /** The column guess from the upload answer (only sent once, kept for the mapping step). */
  suggestion: (id: string) => [...importKeys.all, 'suggestion', id] as const,
  rows: (id: string, q?: ImportRowsQuery) => [...importKeys.all, 'rows', id, ...(q ? [q] : [])] as const,
};
