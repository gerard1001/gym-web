'use client';

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { dashboardKeys } from '@/features/dashboard/keys';

import { type TaskInput, type TaskListQuery, type TaskUpdate, tasksApi } from './api';
import { taskKeys } from './keys';

export { taskKeys };

export function useTasks(query: TaskListQuery, enabled = true) {
  return useQuery({
    queryKey: taskKeys.list(query),
    queryFn: () => tasksApi.list(query),
    placeholderData: keepPreviousData,
    enabled,
  });
}

/** The dashboard shows the viewer's task counts. */
function useInvalidateTasks() {
  const qc = useQueryClient();
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: taskKeys.all }),
      qc.invalidateQueries({ queryKey: dashboardKeys.all }),
    ]);
}

export function useSaveTask() {
  const invalidate = useInvalidateTasks();
  return useMutation({
    mutationFn: ({ id, body }: { id?: string; body: TaskInput | TaskUpdate }) =>
      id ? tasksApi.update(id, body as TaskUpdate) : tasksApi.create(body as TaskInput),
    onSuccess: invalidate,
  });
}

export function useTaskActions() {
  const invalidate = useInvalidateTasks();
  return {
    complete: useMutation({
      mutationFn: ({ id, note }: { id: string; note?: string }) => tasksApi.complete(id, note),
      onSuccess: invalidate,
    }),
    cancel: useMutation({
      mutationFn: ({ id, reason }: { id: string; reason: string }) => tasksApi.cancel(id, reason),
      onSuccess: invalidate,
    }),
  };
}

/**
 * Move a task between board columns: TODO / IN_PROGRESS / BLOCKED (with a reason) through an
 * update; a completed task moved back reopens it. Done goes through useTaskActions().complete.
 */
export function useMoveTask() {
  const invalidate = useInvalidateTasks();
  return useMutation({
    mutationFn: ({
      id,
      status,
      blockedReason,
    }: {
      id: string;
      status: 'TODO' | 'IN_PROGRESS' | 'BLOCKED';
      blockedReason?: string;
    }) => tasksApi.update(id, { status, blockedReason: status === 'BLOCKED' ? blockedReason : undefined }),
    onSuccess: invalidate,
  });
}
