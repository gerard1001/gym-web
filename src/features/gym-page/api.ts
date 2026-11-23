import { api } from '@/lib/api/client';
import type {
  GymEventDetail,
  GymEventInfo,
  GymPageEditor,
  PageSlugCheck,
  GymPostInfo,
  GymPostList,
  eventListQuerySchema,
  gymEventSchema,
  gymPageSchema,
  gymPostListQuerySchema,
  gymPostSchema,
  staffEventSignupSchema,
  staffPageProfileSchema,
  updateGymEventSchema,
  updateGymPostSchema,
  PostInlineImage,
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
  /** A rejected listing that is still switched on: ask GymPin to look again. */
  resubmitListing: () => api.post<GymPageEditor>('/page/listing/resubmit'),
  /** Is this page address free? (format, reserved words, another gym, already yours) */
  checkSlug: (slug: string, signal?: AbortSignal) =>
    api.get<PageSlugCheck>('/page/slug/check', { query: { slug }, signal }),
  /** Change the address; the old one keeps working. 409 SLUG_TAKEN. */
  setSlug: (slug: string) => api.put<GymPageEditor>('/page/slug', { slug }),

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
  /** The whole post (content, photos) for the editor; lists only have cards. */
  post: (id: string) => api.get<GymPostInfo>(`/page/posts/${id}`),
  deletePost: (id: string) => api.delete<unknown>(`/page/posts/${id}`),
  /** Sets or replaces the cover photo. */
  setPostCover: (id: string, file: File) => api.upload<GymPostInfo>(`/page/posts/${id}/cover`, file),
  removePostCover: (id: string) => api.delete<GymPostInfo>(`/page/posts/${id}/cover`),
  /** A picture for the post's text (block `<img data-image="{name}">` in content). */
  addPostInlineImage: (id: string, file: File) =>
    api.upload<PostInlineImage>(`/page/posts/${id}/inline-images`, file),
  addPostImage: (id: string, file: File) => api.upload<GymPostInfo>(`/page/posts/${id}/images`, file),
  removePostImage: (id: string, name: string) =>
    api.delete<GymPostInfo>(`/page/posts/${id}/images/${encodeURIComponent(name)}`),
};

/* ─── Events (page.manage) ──────────────────────────────────────────────────── */

export type EventInput = z.input<typeof gymEventSchema>;
export type EventUpdate = z.input<typeof updateGymEventSchema>;
export type EventWhen = z.input<typeof eventListQuerySchema>['when'];
export type StaffSignupInput = z.input<typeof staffEventSignupSchema>;
export type SignupAction = 'attended' | 'no-show' | 'reset' | 'cancel';

/** Events with sign-up on the gym page. Detail calls return the event with its sign-up list. */
export const eventsApi = {
  list: (when: EventWhen = 'upcoming') => api.get<GymEventInfo[]>('/page/events', { query: { when } }),
  get: (id: string) => api.get<GymEventDetail>(`/page/events/${id}`),
  create: (body: EventInput) => api.post<GymEventDetail>('/page/events', body),
  update: (id: string, body: EventUpdate) => api.patch<GymEventDetail>(`/page/events/${id}`, body),
  /** Cancels every sign-up and emails those who left an email. */
  cancel: (id: string, reason: string) => api.post<GymEventDetail>(`/page/events/${id}/cancel`, { reason }),
  /** Drafts only (409 NOT_DRAFT). */
  remove: (id: string) => api.delete<unknown>(`/page/events/${id}`),
  cover: (id: string, file: File) => api.upload<GymEventDetail>(`/page/events/${id}/cover`, file),
  addSignup: (id: string, body: StaffSignupInput) =>
    api.post<GymEventDetail>(`/page/events/${id}/signups`, body),
  signupAction: (id: string, signupId: string, action: SignupAction) =>
    api.post<GymEventDetail>(`/page/events/${id}/signups/${signupId}/${action}`),
};

/** 1024 px QR code opening the public page (a link: the browser downloads it with the session cookie). */
export const PAGE_QR_URL = '/api/page/qr.png';
