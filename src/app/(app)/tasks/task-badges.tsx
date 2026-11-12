import {
  ArrowDown,
  ArrowUp,
  Ban,
  CircleCheck,
  CircleDashed,
  Flame,
  Loader,
  OctagonPause,
} from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Badge } from '@/components/ui/badge';
import type { TaskPriority, TaskStatus } from '@/shared';

const STATUS = {
  TODO: { variant: 'neutral', icon: CircleDashed },
  IN_PROGRESS: { variant: 'info', icon: Loader },
  BLOCKED: { variant: 'warning', icon: OctagonPause },
  COMPLETED: { variant: 'success', icon: CircleCheck },
  CANCELLED: { variant: 'neutral', icon: Ban },
} as const;

/** Colour + icon + word, like every other status. */
export function TaskStatusBadge({ status, className }: { status: TaskStatus; className?: string }) {
  const t = useTranslations('tasks.statuses');
  const { variant, icon: Icon } = STATUS[status];
  return (
    <Badge variant={variant} className={className}>
      <Icon data-icon="inline-start" aria-hidden strokeWidth={2.5} /> {t(status)}
    </Badge>
  );
}

/** Only LOW, HIGH and URGENT are worth a badge; NORMAL is the default. */
export function TaskPriorityBadge({ priority, className }: { priority: TaskPriority; className?: string }) {
  const t = useTranslations('tasks.priorities');
  if (priority === 'NORMAL') return null;
  const Icon = priority === 'URGENT' ? Flame : priority === 'HIGH' ? ArrowUp : ArrowDown;
  return (
    <Badge
      variant={priority === 'URGENT' ? 'destructive' : priority === 'HIGH' ? 'warning' : 'secondary'}
      className={className}
    >
      <Icon data-icon="inline-start" aria-hidden strokeWidth={2.5} /> {t(priority)}
    </Badge>
  );
}
