'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/features/dashboard/keys';
import { memberKeys } from '@/features/members/keys';
import { paymentKeys } from '@/features/payments/keys';
import { planKeys } from '@/features/plans/keys';
import type { ImportField, ImportJobDetail } from '@/shared';

import { type ImportMappingInput, type ImportRowUpdate, type ImportRowsQuery, importsApi } from './api';
import { importKeys } from './keys';

export { importKeys };

export function useImports() {
  return useQuery({ queryKey: importKeys.list(), queryFn: importsApi.list });
}

/** Polls every 2 s while the import runs in the background. */
export function useImportJob(id: string) {
  return useQuery({
    queryKey: importKeys.detail(id),
    queryFn: () => importsApi.get(id),
    refetchInterval: (q) => (q.state.data?.status === 'IMPORTING' ? 2000 : false),
  });
}

/** The suggested columns from the upload (empty after a reload: then we guess from the job's mapping). */
export function useImportSuggestion(id: string) {
  return useQuery<Partial<Record<ImportField, string>>>({
    queryKey: importKeys.suggestion(id),
    queryFn: () => ({}),
    staleTime: Infinity,
    gcTime: Infinity,
  });
}

export function useImportRows(id: string, query: ImportRowsQuery, enabled = true) {
  return useQuery({
    queryKey: importKeys.rows(id, query),
    queryFn: () => importsApi.rows(id, query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useUploadImport() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => importsApi.upload(file),
    onSuccess: (job) => {
      const { suggestedMapping, sample: _sample, ...detail } = job;
      qc.setQueryData<ImportJobDetail>(importKeys.detail(job.id), detail);
      qc.setQueryData(importKeys.suggestion(job.id), suggestedMapping);
      return qc.invalidateQueries({ queryKey: importKeys.list() });
    },
  });
}

/** A new job state replaces the cached one; its rows are re-read. */
function useJobUpdated(id: string) {
  const qc = useQueryClient();
  return (job: ImportJobDetail) => {
    qc.setQueryData(importKeys.detail(id), job);
    return Promise.all([
      qc.invalidateQueries({ queryKey: importKeys.rows(id) }),
      qc.invalidateQueries({ queryKey: importKeys.list() }),
    ]);
  };
}

export function useSetImportMapping(id: string) {
  const updated = useJobUpdated(id);
  return useMutation({
    mutationFn: (body: ImportMappingInput) => importsApi.setMapping(id, body),
    onSuccess: updated,
  });
}

export function useUpdateImportRow(id: string) {
  const updated = useJobUpdated(id);
  return useMutation({
    mutationFn: ({ rowNumber, body }: { rowNumber: number; body: ImportRowUpdate }) =>
      importsApi.updateRow(id, rowNumber, body),
    onSuccess: (r) => updated(r.job),
  });
}

export function useRunImport(id: string) {
  const updated = useJobUpdated(id);
  return useMutation({ mutationFn: () => importsApi.run(id), onSuccess: updated });
}

export function useCancelImport(id: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => importsApi.cancel(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: importKeys.all }),
  });
}

/** Once an import finishes, members, payments, plans and the dashboard have new data. */
export function useInvalidateAfterImport() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: memberKeys.all }),
      qc.invalidateQueries({ queryKey: paymentKeys.all }),
      qc.invalidateQueries({ queryKey: planKeys.all }),
      qc.invalidateQueries({ queryKey: dashboardKeys.all }),
      qc.invalidateQueries({ queryKey: importKeys.list() }),
    ]);
}
