import { api } from '@/lib/api/client';
import type { GymPostInfo, GymPostReportInfo } from '@/shared';

/** Platform admins: posts visitors reported, and taking posts down (or back up). */
export const postModerationApi = {
  reports: (all = false) =>
    api.get<GymPostReportInfo[]>('/admin/post-reports', { query: { status: all ? 'all' : undefined } }),
  hide: (postId: string, reason: string) => api.post<GymPostInfo>(`/admin/posts/${postId}/hide`, { reason }),
  unhide: (postId: string) => api.post<GymPostInfo>(`/admin/posts/${postId}/unhide`),
  dismiss: (reportId: string) => api.post<unknown>(`/admin/post-reports/${reportId}/dismiss`),
};
