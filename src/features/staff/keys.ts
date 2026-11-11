export const staffKeys = {
  all: ['staff'] as const,
  list: () => [...staffKeys.all, 'list'] as const,
  profile: (id: string) => [...staffKeys.all, 'profile', id] as const,
};
