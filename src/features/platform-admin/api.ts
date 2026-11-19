import { api } from '@/lib/api/client';

import type { AdminContactMessage, AdminContactMessageList, AdminStats } from '@/shared';

export type AdminMessageFilter = 'NEW' | 'HANDLED' | 'all';

/** Platform admins: the overview numbers and the contact form's inbox. */
export const platformAdminApi = {
  stats: () => api.get<AdminStats>('/admin/stats'),
  messages: (status: AdminMessageFilter) =>
    api.get<AdminContactMessageList>('/admin/messages', {
      query: { status: status === 'all' ? undefined : status },
    }),
  setMessageStatus: (id: string, status: 'NEW' | 'HANDLED') =>
    api.patch<AdminContactMessage>(`/admin/messages/${id}`, { status }),
};
