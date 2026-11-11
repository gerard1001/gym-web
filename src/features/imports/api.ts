import { api } from '@/lib/api/client';
import type {
  ImportJobDetail,
  ImportJobView,
  ImportRowUpdated,
  ImportRowView,
  ImportUploaded,
  OkResponse,
  Paginated,
  importMappingSchema,
  importRowUpdateSchema,
  importRowsQuerySchema,
} from '@/shared';
import type { z } from 'zod';

export type ImportMappingInput = z.input<typeof importMappingSchema>;
export type ImportRowsQuery = Partial<z.input<typeof importRowsQuerySchema>>;
export type ImportRowUpdate = z.input<typeof importRowUpdateSchema>;

/** Member import from a spreadsheet: upload → map → review → run. All need members.import. */
export const importsApi = {
  /** The last 100 jobs, newest first. */
  list: () => api.get<ImportJobView[]>('/imports'),
  get: (id: string) => api.get<ImportJobDetail>(`/imports/${id}`),
  /** .xlsx or .csv, up to 10 MB / 20,000 rows. 400 BAD_FILE (fieldErrors.file) when unreadable. */
  upload: (file: File) => api.upload<ImportUploaded>('/imports', file),
  /** Checks every row; can be sent again to change choices (typed-in fixes are kept). */
  setMapping: (id: string, body: ImportMappingInput) =>
    api.put<ImportJobDetail>(`/imports/${id}/mapping`, body),
  rows: (id: string, query: ImportRowsQuery) =>
    api.get<Paginated<ImportRowView>>(`/imports/${id}/rows`, { query }),
  updateRow: (id: string, rowNumber: number, body: ImportRowUpdate) =>
    api.patch<ImportRowUpdated>(`/imports/${id}/rows/${rowNumber}`, body),
  /** 202: runs in the background; poll `get` until it finishes. */
  run: (id: string) => api.post<ImportJobDetail>(`/imports/${id}/run`),
  /** Cancels a job that hasn't imported anything yet. */
  cancel: (id: string) => api.delete<OkResponse>(`/imports/${id}`),
};

/** Plain downloads through the same-origin /api proxy (the session cookie authenticates them). */
export const importDownloads = {
  template: '/api/imports/template.csv',
  problems: (id: string) => `/api/imports/${id}/problems.csv`,
};
