export const saasAdminKeys = {
  all: ['saas-admin'] as const,
  plans: () => [...saasAdminKeys.all, 'plans'] as const,
  settings: () => [...saasAdminKeys.all, 'settings'] as const,
  tenants: (q: object) => [...saasAdminKeys.all, 'tenants', q] as const,
  tenant: (id: string) => [...saasAdminKeys.all, 'tenant', id] as const,
  payments: () => [...saasAdminKeys.all, 'payments'] as const,
};
