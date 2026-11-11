export const planKeys = {
  all: ['plans'] as const,
  list: (includeArchived: boolean) => [...planKeys.all, 'list', { includeArchived }] as const,
  detail: (id: string) => [...planKeys.all, 'detail', id] as const,
};
