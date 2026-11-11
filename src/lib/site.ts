export const site = {
  name: 'GymDesk',
  description: 'Members, memberships and payments for gyms in Rwanda: one calm system for the front desk.',
  url: process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3100',
  timeZone: 'Africa/Kigali',
  currency: 'RWF',
} as const;
