import { api } from '@/lib/api/client';
import type { TenantSettings, updateTenantSchema } from '@/shared';
import type { z } from 'zod';

export type TenantUpdate = z.input<typeof updateTenantSchema>;

export const tenantApi = {
  get: () => api.get<TenantSettings>('/tenant'),
  update: (body: TenantUpdate) => api.patch<TenantSettings>('/tenant', body),
  uploadLogo: (file: File) => api.upload<TenantSettings>('/tenant/logo', file),
  removeLogo: () => api.delete<TenantSettings>('/tenant/logo'),
  uploadCover: (file: File) => api.upload<TenantSettings>('/tenant/cover', file),
  removeCover: () => api.delete<TenantSettings>('/tenant/cover'),
};
