import { api } from '@/lib/api/client';
import type {
  TaskCompleted,
  TaskItem,
  TaskList,
  createTaskSchema,
  taskListQuerySchema,
  updateTaskSchema,
} from '@/shared';
import type { z } from 'zod';

export type TaskListQuery = Partial<z.input<typeof taskListQuerySchema>>;
export type TaskInput = z.input<typeof createTaskSchema>;
export type TaskUpdate = z.input<typeof updateTaskSchema>;

/**
 * Staff to-dos. Anyone works on their own; tasks.manage assigns to others and sees everyone's.
 * Each TaskItem carries `can` for the viewer.
 */
export const tasksApi = {
  list: (query: TaskListQuery) => api.get<TaskList>('/tasks', { query }),
  get: (id: string) => api.get<TaskItem>(`/tasks/${id}`),
  create: (body: TaskInput) => api.post<TaskItem>('/tasks', body),
  update: (id: string, body: TaskUpdate) => api.patch<TaskItem>(`/tasks/${id}`, body),
  /** A repeating task returns the next one in `next`. */
  complete: (id: string, note?: string) => api.post<TaskCompleted>(`/tasks/${id}/complete`, { note }),
  /** Also stops a repeating series. */
  cancel: (id: string, reason: string) => api.post<TaskItem>(`/tasks/${id}/cancel`, { reason }),
};
