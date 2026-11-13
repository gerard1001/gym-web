export const saasKeys = {
  all: ['saas'] as const,
  overview: () => [...saasKeys.all, 'overview'] as const,
  plans: () => [...saasKeys.all, 'plans'] as const,
  invoice: (id: string) => [...saasKeys.all, 'invoice', id] as const,
};
