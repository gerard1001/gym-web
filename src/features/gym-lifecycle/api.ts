import { api } from '@/lib/api/client';
import type {
  AdminGymLifecycle,
  AdminGymRow,
  adminScheduleDeletionSchema,
  adminTenantListQuerySchema,
  adminUpdateTenantSchema,
} from '@/shared';
import type { z } from 'zod';

export type AdminGymFilter = z.input<typeof adminTenantListQuerySchema>['status'] & string;
export type AdminGymStatusInput = z.input<typeof adminUpdateTenantSchema>;
export type AdminGymDeletionInput = z.input<typeof adminScheduleDeletionSchema>;

/** Platform admins: stop, archive, restore and delete gyms. */
export const gymLifecycleApi = {
  list: (status: AdminGymFilter) => api.get<AdminGymRow[]>('/admin/tenants', { query: { status } }),
  /** Now, or planned with a future `at` (≤ 90 days). ACTIVE restores and cancels plans/deletion. */
  setStatus: (id: string, body: AdminGymStatusInput) =>
    api.patch<AdminGymLifecycle>(`/admin/tenants/${id}`, body),
  cancelPlanned: (id: string) => api.delete<AdminGymLifecycle>(`/admin/tenants/${id}/planned-status`),
  /** Archived gyms only; deleted 30 days later unless cancelled. */
  scheduleDeletion: (id: string, body: AdminGymDeletionInput) =>
    api.post<AdminGymLifecycle>(`/admin/tenants/${id}/deletion`, body),
  cancelDeletion: (id: string) => api.delete<AdminGymLifecycle>(`/admin/tenants/${id}/deletion`),
};
