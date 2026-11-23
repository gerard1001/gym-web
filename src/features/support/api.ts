import { api } from '@/lib/api/client';
import type { MeResponse } from '@/shared';

/**
 * GymPin support visits: a platform admin works inside any gym (owner-level, no member export,
 * read only while the gym is stopped), for up to SUPPORT_HOURS. Everything is in the gym's log.
 */
export const supportApi = {
  enter: (tenantId: string, reason?: string) =>
    api.post<MeResponse>(`/admin/tenants/${tenantId}/enter`, reason ? { reason } : {}),
  exit: () => api.post<MeResponse>('/admin/support/exit'),
};
