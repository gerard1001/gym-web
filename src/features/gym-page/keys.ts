export const gymPageKeys = {
  all: ['gym-page'] as const,
  editor: () => [...gymPageKeys.all, 'editor'] as const,
  posts: (status: string) => [...gymPageKeys.all, 'posts', status] as const,
};
