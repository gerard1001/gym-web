export const gymPageKeys = {
  all: ['gym-page'] as const,
  editor: () => [...gymPageKeys.all, 'editor'] as const,
  slugCheck: (slug: string) => [...gymPageKeys.all, 'slug-check', slug] as const,
  posts: (status: string) => [...gymPageKeys.all, 'posts', status] as const,
  post: (id: string) => [...gymPageKeys.all, 'post', id] as const,
  events: (when: string) => [...gymPageKeys.all, 'events', when] as const,
  event: (id: string) => [...gymPageKeys.all, 'event', id] as const,
};
