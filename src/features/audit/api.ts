import { api } from '@/lib/api/client';
import type { AuditEntry, Paginated, auditListQuerySchema } from '@/shared';
import type { z } from 'zod';

export type AuditQuery = Partial<z.input<typeof auditListQuerySchema>>;

export const auditApi = {
  list: (query: AuditQuery) => api.get<Paginated<AuditEntry>>('/audit', { query }),
};
