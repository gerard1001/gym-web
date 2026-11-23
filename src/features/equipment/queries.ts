'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/features/dashboard/keys';
import { expenseKeys } from '@/features/expenses/keys';
import { reportKeys } from '@/features/reports/keys';

import {
  type CompleteInput,
  type EquipmentInput,
  type EquipmentListQuery,
  type EquipmentUpdate,
  type FaultInput,
  type MaintenanceListQuery,
  type ScheduleInput,
  equipmentApi,
} from './api';
import { equipmentKeys } from './keys';

export { equipmentKeys };

/** Needs equipment.report; pass `enabled = false` for staff without it. */
export function useEquipmentList(query: EquipmentListQuery, enabled = true) {
  return useQuery({
    queryKey: equipmentKeys.list(query),
    queryFn: () => equipmentApi.list(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useEquipment(id: string) {
  return useQuery({ queryKey: equipmentKeys.detail(id), queryFn: () => equipmentApi.get(id) });
}

export function useMaintenanceList(query: MaintenanceListQuery) {
  return useQuery({
    queryKey: equipmentKeys.maintenance(query),
    queryFn: () => equipmentApi.maintenance(query),
    placeholderData: keepPreviousData,
  });
}

/** Status and open work show on the register, the detail and the dashboard. */
function useInvalidateEquipment() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: equipmentKeys.all }),
      qc.invalidateQueries({ queryKey: dashboardKeys.all }),
    ]);
}

export function useSaveEquipment() {
  const invalidate = useInvalidateEquipment();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: EquipmentInput | EquipmentUpdate }) =>
      id ? equipmentApi.update(id, body) : equipmentApi.create(body as EquipmentInput),
    onSuccess: invalidate,
  });
}

/** The photo of an item just created (its id only exists after saving). */
export function useUploadEquipmentPhoto() {
  const invalidate = useInvalidateEquipment();
  return useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) => equipmentApi.uploadPhoto(id, file),
    onSuccess: invalidate,
  });
}

export function useEquipmentActions(id: string) {
  const invalidate = useInvalidateEquipment();
  return {
    uploadPhoto: useMutation({
      mutationFn: (file: File) => equipmentApi.uploadPhoto(id, file),
      onSuccess: invalidate,
    }),
    reportFault: useMutation({
      mutationFn: (body: FaultInput) => equipmentApi.reportFault(id, body),
      onSuccess: invalidate,
    }),
    schedule: useMutation({
      mutationFn: (body: ScheduleInput) => equipmentApi.schedule(id, body),
      onSuccess: invalidate,
    }),
  };
}

export function useMaintenanceActions() {
  const qc = useQueryClient();
  const invalidate = useInvalidateEquipment();
  return {
    /** A cost recorded as an expense changes expenses and profit too. */
    complete: useMutation({
      mutationFn: ({ id, body }: { id: string; body: CompleteInput }) => equipmentApi.complete(id, body),
      onSuccess: (item) =>
        Promise.all([
          invalidate(),
          ...(item.expenseId
            ? [
                qc.invalidateQueries({ queryKey: expenseKeys.all }),
                qc.invalidateQueries({ queryKey: reportKeys.all }),
              ]
            : []),
        ]),
    }),
    cancel: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) => equipmentApi.cancel(id, reason),
      onSuccess: invalidate,
    }),
  };
}
