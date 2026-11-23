'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { refreshPublicSite } from '@/features/public/actions';
import type { GymEventDetail, GymPageEditor } from '@/shared';

import {
  type EventInput,
  type EventUpdate,
  type EventWhen,
  type SignupAction,
  type StaffSignupInput,
  eventsApi,
  type GymPageInput,
  type GymPostInput,
  type GymPostStatusFilter,
  type GymPostUpdate,
  type TrainerCardInput,
  gymPageApi,
} from './api';
import { gymPageKeys } from './keys';

export { gymPageKeys };

export function useGymPage() {
  return useQuery({ queryKey: gymPageKeys.editor(), queryFn: gymPageApi.get });
}

/** Debounce `slug` before passing it. */
export function useSlugCheck(slug: string, enabled: boolean) {
  return useQuery({
    queryKey: gymPageKeys.slugCheck(slug),
    queryFn: ({ signal }) => gymPageApi.checkSlug(slug, signal),
    enabled: enabled && slug.length >= 3,
    staleTime: 10_000,
  });
}

export { PAGE_QR_URL } from './api';

export function useGymPosts(status: GymPostStatusFilter = 'all') {
  return useQuery({ queryKey: gymPageKeys.posts(status ?? 'all'), queryFn: () => gymPageApi.posts(status) });
}

export function useGymPost(id: string | null) {
  return useQuery({
    queryKey: gymPageKeys.post(id ?? ''),
    queryFn: () => gymPageApi.post(id!),
    enabled: !!id,
  });
}

/** Editor changes answer with the whole editor: put it straight in the cache. */
export function useGymPageMutations() {
  const qc = useQueryClient();
  const set = (editor: GymPageEditor) => {
    qc.setQueryData(gymPageKeys.editor(), editor);
    // listing on/off and page edits show on the public site at once
    void refreshPublicSite();
  };
  const m = <A>(fn: (a: A) => Promise<GymPageEditor>) => ({ mutationFn: fn, onSuccess: set });
  return {
    update: useMutation(m((b: GymPageInput) => gymPageApi.update(b))),
    resubmitListing: useMutation(m(() => gymPageApi.resubmitListing())),
    setSlug: useMutation(m((slug: string) => gymPageApi.setSlug(slug))),
    addPhoto: useMutation(m((f: File) => gymPageApi.addPhoto(f))),
    orderPhotos: useMutation(m((ids: string[]) => gymPageApi.orderPhotos(ids))),
    captionPhoto: useMutation(
      m(({ id, caption }: { id: string; caption: string | null }) => gymPageApi.captionPhoto(id, caption)),
    ),
    removePhoto: useMutation(m((id: string) => gymPageApi.removePhoto(id))),
    updateTrainer: useMutation(
      m(({ staffId, body }: { staffId: string; body: TrainerCardInput }) =>
        gymPageApi.updateTrainer(staffId, body),
      ),
    ),
    trainerPhoto: useMutation(
      m(({ staffId, file }: { staffId: string; file: File }) => gymPageApi.trainerPhoto(staffId, file)),
    ),
    removeTrainerPhoto: useMutation(m((staffId: string) => gymPageApi.removeTrainerPhoto(staffId))),
  };
}

/** Posts change the editor's counts too. */
export function usePostMutations() {
  const qc = useQueryClient();
  const refresh = () => {
    void refreshPublicSite();
    return qc.invalidateQueries({ queryKey: gymPageKeys.all });
  };
  return {
    create: useMutation({ mutationFn: (b: GymPostInput) => gymPageApi.createPost(b), onSuccess: refresh }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: GymPostUpdate }) => gymPageApi.updatePost(id, body),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => gymPageApi.deletePost(id), onSuccess: refresh }),
    // no refresh: the picture is only used once the post's content is saved
    addInlineImage: useMutation({
      mutationFn: ({ id, file }: { id: string; file: File }) => gymPageApi.addPostInlineImage(id, file),
    }),
    addImage: useMutation({
      mutationFn: ({ id, file }: { id: string; file: File }) => gymPageApi.addPostImage(id, file),
      onSuccess: refresh,
    }),
    removeImage: useMutation({
      mutationFn: ({ id, name }: { id: string; name: string }) => gymPageApi.removePostImage(id, name),
      onSuccess: refresh,
    }),
    setCover: useMutation({
      mutationFn: ({ id, file }: { id: string; file: File }) => gymPageApi.setPostCover(id, file),
      onSuccess: refresh,
    }),
    removeCover: useMutation({
      mutationFn: (id: string) => gymPageApi.removePostCover(id),
      onSuccess: refresh,
    }),
  };
}

export function useGymEvents(when: EventWhen = 'upcoming') {
  return useQuery({ queryKey: gymPageKeys.events(when ?? 'upcoming'), queryFn: () => eventsApi.list(when) });
}

export function useGymEvent(id: string | null) {
  return useQuery({
    queryKey: gymPageKeys.event(id ?? ''),
    queryFn: () => eventsApi.get(id!),
    enabled: !!id,
  });
}

/** Detail calls answer with the event and its sign-ups: cache it, refresh the lists. */
export function useEventMutations() {
  const qc = useQueryClient();
  const done = (e: GymEventDetail) => {
    qc.setQueryData(gymPageKeys.event(e.id), e);
    void refreshPublicSite();
    void qc.invalidateQueries({ queryKey: [...gymPageKeys.all, 'events'] });
  };
  return {
    create: useMutation({ mutationFn: (b: EventInput) => eventsApi.create(b), onSuccess: done }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: EventUpdate }) => eventsApi.update(id, body),
      onSuccess: done,
    }),
    cancel: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) => eventsApi.cancel(id, reason),
      onSuccess: done,
    }),
    remove: useMutation({
      mutationFn: (id: string) => eventsApi.remove(id),
      onSuccess: () => qc.invalidateQueries({ queryKey: [...gymPageKeys.all, 'events'] }),
    }),
    cover: useMutation({
      mutationFn: ({ id, file }: { id: string; file: File }) => eventsApi.cover(id, file),
      onSuccess: done,
    }),
    addSignup: useMutation({
      mutationFn: ({ id, body }: { id: string; body: StaffSignupInput }) => eventsApi.addSignup(id, body),
      onSuccess: done,
    }),
    signupAction: useMutation({
      mutationFn: ({ id, signupId, action }: { id: string; signupId: string; action: SignupAction }) =>
        eventsApi.signupAction(id, signupId, action),
      onSuccess: done,
    }),
  };
}
