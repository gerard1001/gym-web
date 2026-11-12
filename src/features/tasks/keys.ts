import type { TaskListQuery } from './api';

export const taskKeys = {
  all: ['tasks'] as const,
  list: (q: TaskListQuery) => [...taskKeys.all, 'list', q] as const,
  detail: (id: string) => [...taskKeys.all, 'detail', id] as const,
};
