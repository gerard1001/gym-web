export const platformAdminKeys = {
  all: ['platform-admin'] as const,
  stats: () => [...platformAdminKeys.all, 'stats'] as const,
  messages: (status: string) => [...platformAdminKeys.all, 'messages', status] as const,
};
