import { api } from '@/lib/api/client';
import type {
  EquipmentDetail,
  EquipmentItem,
  EquipmentList,
  MaintenanceItem,
  Paginated,
  completeMaintenanceSchema,
  equipmentListQuerySchema,
  equipmentSchema,
  maintenanceListQuerySchema,
  reportFaultSchema,
  scheduleMaintenanceSchema,
  updateEquipmentSchema,
} from '@/shared';
import type { z } from 'zod';

/** Query strings are strings: `serviceDue` is 'true' | 'false'. */
export type EquipmentListQuery = Partial<z.input<typeof equipmentListQuerySchema>>;
export type EquipmentInput = z.input<typeof equipmentSchema>;
export type EquipmentUpdate = z.input<typeof updateEquipmentSchema>;
export type FaultInput = z.input<typeof reportFaultSchema>;
export type ScheduleInput = z.input<typeof scheduleMaintenanceSchema>;
export type CompleteInput = z.input<typeof completeMaintenanceSchema>;
export type MaintenanceListQuery = Partial<z.input<typeof maintenanceListQuerySchema>>;

/** equipment.report: see, report faults. equipment.manage: register, edit, plan/complete/cancel work. */
export const equipmentApi = {
  list: (query: EquipmentListQuery) => api.get<EquipmentList>('/equipment', { query }),
  get: (id: string) => api.get<EquipmentDetail>(`/equipment/${id}`),
  create: (body: EquipmentInput) => api.post<EquipmentItem>('/equipment', body),
  update: (id: string, body: EquipmentUpdate) => api.patch<EquipmentItem>(`/equipment/${id}`, body),
  uploadPhoto: (id: string, file: File) => api.upload<EquipmentItem>(`/equipment/${id}/photo`, file),
  /** A REPAIR, OPEN; marks the machine out of order unless `outOfOrder: false`. */
  reportFault: (id: string, body: FaultInput) => api.post<MaintenanceItem>(`/equipment/${id}/faults`, body),
  schedule: (id: string, body: ScheduleInput) =>
    api.post<MaintenanceItem>(`/equipment/${id}/maintenance`, body),

  maintenance: (query: MaintenanceListQuery) =>
    api.get<Paginated<MaintenanceItem>>('/maintenance', { query }),
  /** Optionally records its cost as an expense in the same step. */
  complete: (id: string, body: CompleteInput) =>
    api.post<MaintenanceItem>(`/maintenance/${id}/complete`, body),
  cancel: (id: string, reason: string) => api.post<MaintenanceItem>(`/maintenance/${id}/cancel`, { reason }),
};
