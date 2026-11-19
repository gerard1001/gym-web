export const memberAuthKeys = {
  all: ['member-auth'] as const,
  me: () => [...memberAuthKeys.all, 'me'] as const,
  devices: () => [...memberAuthKeys.all, 'devices'] as const,
};
