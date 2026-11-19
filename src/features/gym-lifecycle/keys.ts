export const gymLifecycleKeys = {
  all: ['gym-lifecycle'] as const,
  list: (status: string) => [...gymLifecycleKeys.all, 'list', status] as const,
};
