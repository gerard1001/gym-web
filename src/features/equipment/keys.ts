import type { EquipmentListQuery, MaintenanceListQuery } from './api';

export const equipmentKeys = {
  all: ['equipment'] as const,
  list: (q: EquipmentListQuery) => [...equipmentKeys.all, 'list', q] as const,
  detail: (id: string) => [...equipmentKeys.all, 'detail', id] as const,
  maintenance: (q: MaintenanceListQuery) => [...equipmentKeys.all, 'maintenance', q] as const,
};
