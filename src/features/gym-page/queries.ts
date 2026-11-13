'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { GymPageEditor } from '@/shared';

import {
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

export function useGymPosts(status: GymPostStatusFilter = 'all') {
  return useQuery({ queryKey: gymPageKeys.posts(status ?? 'all'), queryFn: () => gymPageApi.posts(status) });
}

/** Editor changes answer with the whole editor: put it straight in the cache. */
export function useGymPageMutations() {
  const qc = useQueryClient();
  const set = (editor: GymPageEditor) => qc.setQueryData(gymPageKeys.editor(), editor);
  const m = <A>(fn: (a: A) => Promise<GymPageEditor>) => ({ mutationFn: fn, onSuccess: set });
  return {
    update: useMutation(m((b: GymPageInput) => gymPageApi.update(b))),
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
  const refresh = () => qc.invalidateQueries({ queryKey: gymPageKeys.all });
  return {
    create: useMutation({ mutationFn: (b: GymPostInput) => gymPageApi.createPost(b), onSuccess: refresh }),
    update: useMutation({
      mutationFn: ({ id, body }: { id: string; body: GymPostUpdate }) => gymPageApi.updatePost(id, body),
      onSuccess: refresh,
    }),
    remove: useMutation({ mutationFn: (id: string) => gymPageApi.deletePost(id), onSuccess: refresh }),
    addImage: useMutation({
      mutationFn: ({ id, file }: { id: string; file: File }) => gymPageApi.addPostImage(id, file),
      onSuccess: refresh,
    }),
    removeImage: useMutation({
      mutationFn: ({ id, name }: { id: string; name: string }) => gymPageApi.removePostImage(id, name),
      onSuccess: refresh,
    }),
  };
}
