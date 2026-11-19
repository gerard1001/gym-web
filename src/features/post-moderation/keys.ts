export const postModerationKeys = {
  all: ['post-moderation'] as const,
  reports: (all: boolean) => [...postModerationKeys.all, 'reports', all] as const,
};
