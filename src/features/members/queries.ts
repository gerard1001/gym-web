'use client';

import { keepPreviousData, queryOptions, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { MemberListQuery } from '@/shared';

import { type MemberUpdateInput, membersApi } from './api';
import { type CalendarRange, memberKeys } from './keys';

export { memberKeys };

export const membersListQuery = (query: Partial<MemberListQuery>) =>
  queryOptions({
    queryKey: memberKeys.list(query),
    queryFn: () => membersApi.list(query),
    placeholderData: keepPreviousData,
  });

export function useMembers(query: Partial<MemberListQuery>) {
  return useQuery(membersListQuery(query));
}

/** Search-as-you-type (pass a debounced term). */
export function useMemberSearch(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: memberKeys.search(term),
    queryFn: ({ signal }) => membersApi.search(term, signal),
    enabled: term.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 30 * 1000,
  });
}

export const memberQuery = (id: string) =>
  queryOptions({ queryKey: memberKeys.detail(id), queryFn: () => membersApi.get(id) });

export function useMember(id: string) {
  return useQuery(memberQuery(id));
}

/** The member's days for a month grid or a year heatmap. */
export function useMemberCalendar(id: string, range: CalendarRange) {
  return useQuery({
    queryKey: memberKeys.calendar(id, range),
    queryFn: () => membersApi.calendar(id, range),
    placeholderData: keepPreviousData,
  });
}

export function useCheckDuplicate() {
  return useMutation({
    mutationFn: ({ phone, excludeId }: { phone: string; excludeId?: string }) =>
      membersApi.checkDuplicate(phone, excludeId),
  });
}

/** After any member change: the member, every list and searches may show it. */
function useInvalidateMember() {
  const qc = useQueryClient();
  return (id?: string) =>
    Promise.all([
      qc.invalidateQueries({ queryKey: memberKeys.lists() }),
      qc.invalidateQueries({ queryKey: [...memberKeys.all, 'search'] }),
      id ? qc.invalidateQueries({ queryKey: memberKeys.detail(id) }) : null,
    ]);
}

export function useCreateMember() {
  const invalidate = useInvalidateMember();
  return useMutation({ mutationFn: membersApi.create, onSuccess: () => invalidate() });
}

export function useUpdateMember(id: string) {
  const invalidate = useInvalidateMember();
  return useMutation({
    mutationFn: (body: MemberUpdateInput) => membersApi.update(id, body),
    onSuccess: () => invalidate(id),
  });
}

export function useArchiveMember(id: string) {
  const invalidate = useInvalidateMember();
  return useMutation({
    mutationFn: (reason?: string | null) => membersApi.archive(id, reason),
    onSuccess: () => invalidate(id),
  });
}

export function useRestoreMember(id: string) {
  const invalidate = useInvalidateMember();
  return useMutation({ mutationFn: () => membersApi.restore(id), onSuccess: () => invalidate(id) });
}

export function useUploadMemberPhoto(id: string) {
  const invalidate = useInvalidateMember();
  return useMutation({
    mutationFn: (file: File) => membersApi.uploadPhoto(id, file),
    onSuccess: () => invalidate(id),
  });
}

export function useMergeMember(keepId: string) {
  const invalidate = useInvalidateMember();
  return useMutation({
    mutationFn: ({ duplicateId, reason }: { duplicateId: string; reason: string }) =>
      membersApi.merge(keepId, duplicateId, reason),
    onSuccess: (_r, { duplicateId }) => Promise.all([invalidate(keepId), invalidate(duplicateId)]),
  });
}

export function useMemberNotes(memberId: string) {
  return useQuery({ queryKey: memberKeys.notes(memberId), queryFn: () => membersApi.notes(memberId) });
}

/** Add / edit / delete a note; refreshes the notes and the member's note count. */
export function useNoteMutations(memberId: string) {
  const qc = useQueryClient();
  const refresh = () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: memberKeys.notes(memberId) }),
      qc.invalidateQueries({ queryKey: memberKeys.detail(memberId) }),
    ]);
  return {
    add: useMutation({
      mutationFn: (body: { note: string; isPrivate: boolean }) => membersApi.addNote(memberId, body),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: ({ noteId, ...body }: { noteId: string; note?: string; isPrivate?: boolean }) =>
        membersApi.updateNote(memberId, noteId, body),
      onSuccess: refresh,
    }),
    remove: useMutation({
      mutationFn: (noteId: string) => membersApi.deleteNote(memberId, noteId),
      onSuccess: refresh,
    }),
  };
}

/** Link to the printable member list (opened or downloaded by the browser). */
export { memberPrintUrl, type MemberPrintQuery } from './api';
