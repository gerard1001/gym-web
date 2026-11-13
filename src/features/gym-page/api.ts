import { api } from '@/lib/api/client';
import type {
  GymPageEditor,
  GymPostInfo,
  GymPostList,
  gymPageSchema,
  gymPostListQuerySchema,
  gymPostSchema,
  staffPageProfileSchema,
  updateGymPostSchema,
} from '@/shared';
import type { z } from 'zod';

export type GymPageInput = z.input<typeof gymPageSchema>;
export type GymPostInput = z.input<typeof gymPostSchema>;
export type GymPostUpdate = z.input<typeof updateGymPostSchema>;
export type GymPostStatusFilter = z.input<typeof gymPostListQuerySchema>['status'];
export type TrainerCardInput = z.input<typeof staffPageProfileSchema>;

/**
 * "My gym page" (page.manage): the public page's extras, photos, team cards and posts. Uploads
 * accept images up to 10 MB (stored as WebP, GPS data removed). Most calls return the whole editor.
 */
export const gymPageApi = {
  get: () => api.get<GymPageEditor>('/page'),
  update: (body: GymPageInput) => api.patch<GymPageEditor>('/page', body),

  addPhoto: (file: File) => api.upload<GymPageEditor>('/page/gallery', file),
  orderPhotos: (ids: string[]) => api.put<GymPageEditor>('/page/gallery/order', { ids }),
  captionPhoto: (id: string, caption: string | null) =>
    api.patch<GymPageEditor>(`/page/gallery/${id}`, { caption }),
  removePhoto: (id: string) => api.delete<GymPageEditor>(`/page/gallery/${id}`),

  updateTrainer: (staffId: string, body: TrainerCardInput) =>
    api.patch<GymPageEditor>(`/page/trainers/${staffId}`, body),
  trainerPhoto: (staffId: string, file: File) =>
    api.upload<GymPageEditor>(`/page/trainers/${staffId}/photo`, file),
  removeTrainerPhoto: (staffId: string) => api.delete<GymPageEditor>(`/page/trainers/${staffId}/photo`),

  posts: (status: GymPostStatusFilter = 'all') => api.get<GymPostList>('/page/posts', { query: { status } }),
  createPost: (body: GymPostInput) => api.post<GymPostInfo>('/page/posts', body),
  updatePost: (id: string, body: GymPostUpdate) => api.patch<GymPostInfo>(`/page/posts/${id}`, body),
  deletePost: (id: string) => api.delete<unknown>(`/page/posts/${id}`),
  addPostImage: (id: string, file: File) => api.upload<GymPostInfo>(`/page/posts/${id}/images`, file),
  removePostImage: (id: string, name: string) =>
    api.delete<GymPostInfo>(`/page/posts/${id}/images/${encodeURIComponent(name)}`),
};
