import { api } from '@/lib/api/client';
import type {
  Branch,
  BranchClosure,
  BranchDetail,
  BranchHoursDay,
  BranchListItem,
  OkResponse,
  branchSchema,
  closureSchema,
  operatingHoursSchema,
  updateBranchSchema,
} from '@/shared';
import type { z } from 'zod';

export type BranchInput = z.input<typeof branchSchema>;
export type BranchUpdate = z.input<typeof updateBranchSchema>;
export type HoursInput = z.input<typeof operatingHoursSchema>;
export type ClosureInput = z.input<typeof closureSchema>;

export const branchesApi = {
  list: (includeInactive = false) =>
    api.get<BranchListItem[]>('/branches', { query: { includeInactive: includeInactive || undefined } }),
  get: (id: string) => api.get<BranchDetail>(`/branches/${id}`),
  create: (body: BranchInput) => api.post<Branch>('/branches', body),
  update: (id: string, body: BranchUpdate) => api.patch<Branch>(`/branches/${id}`, body),
  setHours: (id: string, body: HoursInput) => api.put<BranchHoursDay[]>(`/branches/${id}/hours`, body),
  closures: (id: string) => api.get<BranchClosure[]>(`/branches/${id}/closures`),
  addClosure: (id: string, body: ClosureInput) => api.post<BranchClosure>(`/branches/${id}/closures`, body),
  removeClosure: (id: string, closureId: string) =>
    api.delete<OkResponse>(`/branches/${id}/closures/${closureId}`),
};
