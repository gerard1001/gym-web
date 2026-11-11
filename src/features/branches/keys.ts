export const branchKeys = {
  all: ['branches'] as const,
  list: (includeInactive: boolean) => [...branchKeys.all, 'list', { includeInactive }] as const,
  detail: (id: string) => [...branchKeys.all, 'detail', id] as const,
};
