import {
  Ban,
  Check,
  CircleDashed,
  CircleDollarSign,
  CalendarCheck,
  Clock,
  Gift,
  ListOrdered,
  UserX,
  Hourglass,
  DoorClosed,
  CheckCheck,
  Eye,
  Send,
  Wrench,
  Loader,
  SkipForward,
  type LucideIcon,
  Snowflake,
  Sparkles,
  TriangleAlert,
  X,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
  type BookingStatus,
  type DoorStatus,
  type MessageStatus,
  type EquipmentStatus,
  type MaintenanceStatus,
  type ExpenseStatus,
  type ImportRowStatus,
  type ImportStatus,
  type InvoiceState,
  MEMBERSHIP_STATUS_LABELS,
  type MembershipStatus,
  type PaymentRecordStatus,
  type SubscriptionPaymentState,
  type SubscriptionState,
} from '@/shared';

type Tone = 'success' | 'warning' | 'destructive' | 'info' | 'upcoming' | 'neutral';
type StatusStyle = { tone: Tone; icon: LucideIcon; label: string };

const MEMBERSHIP: Record<MembershipStatus, StatusStyle> = {
  ACTIVE: { tone: 'success', icon: Check, label: MEMBERSHIP_STATUS_LABELS.ACTIVE },
  EXPIRING_SOON: { tone: 'warning', icon: Clock, label: MEMBERSHIP_STATUS_LABELS.EXPIRING_SOON },
  UPCOMING: { tone: 'info', icon: Hourglass, label: MEMBERSHIP_STATUS_LABELS.UPCOMING },
  SUSPENDED: { tone: 'neutral', icon: Snowflake, label: MEMBERSHIP_STATUS_LABELS.SUSPENDED },
  EXPIRED: { tone: 'destructive', icon: X, label: MEMBERSHIP_STATUS_LABELS.EXPIRED },
  NONE: { tone: 'neutral', icon: CircleDashed, label: MEMBERSHIP_STATUS_LABELS.NONE },
};

const PAYMENT: Record<SubscriptionPaymentState, StatusStyle> = {
  PAID: { tone: 'success', icon: Check, label: 'Paid' },
  PARTIAL: { tone: 'warning', icon: CircleDollarSign, label: 'Partly paid' },
  UNPAID: { tone: 'destructive', icon: TriangleAlert, label: 'Unpaid' },
  OVERPAID: { tone: 'info', icon: CircleDollarSign, label: 'Overpaid' },
  FREE: { tone: 'neutral', icon: Gift, label: 'Free' },
  CANCELLED: { tone: 'neutral', icon: Ban, label: 'Cancelled' },
};

/** One subscription (a sold membership period), as shown in history. */
const SUBSCRIPTION: Record<SubscriptionState, StatusStyle> = {
  ACTIVE: { tone: 'success', icon: Check, label: 'Active' },
  UPCOMING: { tone: 'info', icon: Hourglass, label: 'Starts soon' },
  EXPIRED: { tone: 'neutral', icon: X, label: 'Ended' },
  FROZEN: { tone: 'neutral', icon: Snowflake, label: 'Frozen' },
  CANCELLED: { tone: 'destructive', icon: Ban, label: 'Cancelled' },
};

const PAYMENT_RECORD: Record<PaymentRecordStatus, StatusStyle> = {
  COMPLETED: { tone: 'success', icon: Check, label: 'Received' },
  REVERSED: { tone: 'destructive', icon: Ban, label: 'Reversed' },
};

interface BaseProps {
  /** Extra context after the label: "3 days", "RWF 15,000". */
  detail?: React.ReactNode;
  className?: string;
}

function StatusPill({ style, detail, className }: BaseProps & { style: StatusStyle }) {
  const Icon = style.icon;
  return (
    <Badge variant={style.tone} className={className}>
      <Icon data-icon="inline-start" aria-hidden strokeWidth={2.5} />
      {style.label}
      {detail ? <span className="font-medium opacity-80">· {detail}</span> : null}
    </Badge>
  );
}

const MARK_TONE: Record<Tone, string> = {
  success: 'text-success-soft-foreground',
  warning: 'text-warning-soft-foreground',
  destructive: 'text-destructive-soft-foreground',
  info: 'text-info-soft-foreground',
  upcoming: 'text-upcoming-soft-foreground',
  neutral: 'text-muted-foreground',
};

/**
 * The membership state as small coloured text (icon + word, no pill) for tight rows such as
 * search results on phones, where a badge would cut the member's name.
 */
export function MembershipStatusMark({
  status,
  className,
}: {
  status: MembershipStatus;
  className?: string;
}) {
  const style = MEMBERSHIP[status];
  const Icon = style.icon;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-0.5 text-[0.75rem] font-bold whitespace-nowrap',
        MARK_TONE[style.tone],
        className,
      )}
    >
      <Icon className="size-3" aria-hidden strokeWidth={2.75} />
      {style.label}
    </span>
  );
}

/** A member's membership state. Colour + icon + word, never colour alone. */
export function MembershipStatusBadge({ status, ...props }: BaseProps & { status: MembershipStatus }) {
  return <StatusPill style={MEMBERSHIP[status]} {...props} />;
}

export function PaymentStatusBadge({ status, ...props }: BaseProps & { status: SubscriptionPaymentState }) {
  return <StatusPill style={PAYMENT[status]} {...props} />;
}

export function SubscriptionStateBadge({ state, ...props }: BaseProps & { state: SubscriptionState }) {
  return <StatusPill style={SUBSCRIPTION[state]} {...props} />;
}

/** A recorded payment: received, or reversed. */
export function PaymentRecordBadge({ status, ...props }: BaseProps & { status: PaymentRecordStatus }) {
  return <StatusPill style={PAYMENT_RECORD[status]} {...props} />;
}

/** Marks features from the roadmap that are shown but not usable yet. */
export function ComingSoonBadge({ className }: { className?: string }) {
  return (
    <Badge variant="upcoming" className={cn('h-5 px-2 text-[0.6875rem]', className)}>
      <Sparkles data-icon="inline-start" aria-hidden />
      Soon
    </Badge>
  );
}

export function ArchivedBadge({ className }: { className?: string }) {
  return (
    <Badge variant="neutral" className={className}>
      <Ban data-icon="inline-start" aria-hidden />
      Archived
    </Badge>
  );
}

const INVOICE: Record<InvoiceState, StatusStyle> = {
  DRAFT: { tone: 'neutral', icon: CircleDashed, label: 'Draft' },
  ISSUED: { tone: 'info', icon: Clock, label: 'Issued' },
  PARTIALLY_PAID: { tone: 'warning', icon: CircleDollarSign, label: 'Partly paid' },
  PAID: { tone: 'success', icon: Check, label: 'Paid' },
  OVERDUE: { tone: 'destructive', icon: TriangleAlert, label: 'Overdue' },
  VOID: { tone: 'neutral', icon: Ban, label: 'Void' },
};

export function InvoiceStateBadge({ state, ...props }: BaseProps & { state: InvoiceState }) {
  return <StatusPill style={INVOICE[state]} {...props} />;
}

/** What the door decided for a member (check-in screen and log). */
const DOOR: Record<DoorStatus, StatusStyle> = {
  ACTIVE: { tone: 'success', icon: Check, label: 'Covered' },
  EXPIRING_SOON: { tone: 'warning', icon: Clock, label: 'Expiring soon' },
  UPCOMING: { tone: 'info', icon: Hourglass, label: 'Not started yet' },
  EXPIRED: { tone: 'destructive', icon: X, label: 'Expired' },
  NO_MEMBERSHIP: { tone: 'neutral', icon: CircleDashed, label: 'No membership' },
  FROZEN: { tone: 'neutral', icon: Snowflake, label: 'Frozen' },
  VISITS_USED_UP: { tone: 'destructive', icon: Ban, label: 'No visits left' },
  OWING: { tone: 'warning', icon: CircleDollarSign, label: 'Owes money' },
  OUTSIDE_HOURS: { tone: 'warning', icon: Clock, label: 'Outside opening hours' },
  CLOSED: { tone: 'destructive', icon: DoorClosed, label: 'Closed' },
};

export function DoorStatusBadge({ status, ...props }: BaseProps & { status: DoorStatus }) {
  return <StatusPill style={DOOR[status]} {...props} />;
}

const BOOKING: Record<BookingStatus, StatusStyle> = {
  BOOKED: { tone: 'info', icon: Check, label: 'Booked' },
  WAITLISTED: { tone: 'upcoming', icon: ListOrdered, label: 'Waitlist' },
  ATTENDED: { tone: 'success', icon: CalendarCheck, label: 'Attended' },
  NO_SHOW: { tone: 'destructive', icon: UserX, label: 'No-show' },
  CANCELLED: { tone: 'neutral', icon: Ban, label: 'Cancelled' },
};

export function BookingStatusBadge({ status, ...props }: BaseProps & { status: BookingStatus }) {
  return <StatusPill style={BOOKING[status]} {...props} />;
}

const IMPORT_JOB: Record<ImportStatus, StatusStyle> = {
  UPLOADED: { tone: 'neutral', icon: CircleDashed, label: 'Choose columns' },
  VALIDATED: { tone: 'info', icon: Clock, label: 'Ready to import' },
  IMPORTING: { tone: 'upcoming', icon: Loader, label: 'Importing' },
  COMPLETED: { tone: 'success', icon: Check, label: 'Imported' },
  COMPLETED_WITH_ERRORS: { tone: 'warning', icon: TriangleAlert, label: 'Imported with problems' },
  FAILED: { tone: 'destructive', icon: X, label: 'Failed' },
  CANCELLED: { tone: 'neutral', icon: Ban, label: 'Cancelled' },
};

export function ImportStatusBadge({ status, ...props }: BaseProps & { status: ImportStatus }) {
  return <StatusPill style={IMPORT_JOB[status]} {...props} />;
}

const IMPORT_ROW: Record<ImportRowStatus, StatusStyle> = {
  PENDING: { tone: 'neutral', icon: CircleDashed, label: 'Not checked' },
  VALID: { tone: 'success', icon: Check, label: 'Ready' },
  INVALID: { tone: 'destructive', icon: TriangleAlert, label: 'Needs fixing' },
  DUPLICATE: { tone: 'warning', icon: UserX, label: 'Duplicate' },
  SKIPPED: { tone: 'neutral', icon: SkipForward, label: 'Skipped' },
  IMPORTED: { tone: 'success', icon: CalendarCheck, label: 'Imported' },
  FAILED: { tone: 'destructive', icon: X, label: 'Failed' },
};

export function ImportRowStatusBadge({ status, ...props }: BaseProps & { status: ImportRowStatus }) {
  return <StatusPill style={IMPORT_ROW[status]} {...props} />;
}

const EXPENSE: Record<ExpenseStatus, StatusStyle> = {
  DRAFT: { tone: 'warning', icon: Hourglass, label: 'Waiting for approval' },
  APPROVED: { tone: 'info', icon: Clock, label: 'Approved, not paid' },
  PAID: { tone: 'success', icon: Check, label: 'Paid' },
  VOID: { tone: 'neutral', icon: Ban, label: 'Void' },
};

export function ExpenseStatusBadge({ status, ...props }: BaseProps & { status: ExpenseStatus }) {
  return <StatusPill style={EXPENSE[status]} {...props} />;
}

const EQUIPMENT: Record<EquipmentStatus, StatusStyle> = {
  ACTIVE: { tone: 'success', icon: Check, label: 'In use' },
  OUT_OF_ORDER: { tone: 'destructive', icon: Wrench, label: 'Out of order' },
  RETIRED: { tone: 'neutral', icon: Ban, label: 'Retired' },
};

export function EquipmentStatusBadge({ status, ...props }: BaseProps & { status: EquipmentStatus }) {
  return <StatusPill style={EQUIPMENT[status]} {...props} />;
}

const SERVICE: Record<'OVERDUE' | 'DUE_SOON' | 'OK', StatusStyle> = {
  OVERDUE: { tone: 'destructive', icon: TriangleAlert, label: 'Service overdue' },
  DUE_SOON: { tone: 'warning', icon: Clock, label: 'Service due soon' },
  OK: { tone: 'success', icon: Check, label: 'Serviced' },
};

/** Routine service state; renders nothing without a schedule. */
export function ServiceStateBadge({
  state,
  ...props
}: BaseProps & { state: 'OVERDUE' | 'DUE_SOON' | 'OK' | null }) {
  return state ? <StatusPill style={SERVICE[state]} {...props} /> : null;
}

const MAINTENANCE: Record<MaintenanceStatus, StatusStyle> = {
  OPEN: { tone: 'info', icon: Clock, label: 'Open' },
  DONE: { tone: 'success', icon: Check, label: 'Done' },
  CANCELLED: { tone: 'neutral', icon: Ban, label: 'Cancelled' },
};

export function MaintenanceStatusBadge({ status, ...props }: BaseProps & { status: MaintenanceStatus }) {
  return <StatusPill style={MAINTENANCE[status]} {...props} />;
}

const MESSAGE: Record<MessageStatus, StatusStyle> = {
  QUEUED: { tone: 'neutral', icon: Clock, label: 'Queued' },
  SENT: { tone: 'info', icon: Send, label: 'Sent' },
  DELIVERED: { tone: 'success', icon: CheckCheck, label: 'Delivered' },
  READ: { tone: 'success', icon: Eye, label: 'Read' },
  FAILED: { tone: 'destructive', icon: TriangleAlert, label: 'Failed' },
  UNDELIVERED: { tone: 'destructive', icon: X, label: 'Not delivered' },
  SKIPPED: { tone: 'neutral', icon: Ban, label: 'Not sent' },
};

export function MessageStatusBadge({ status, ...props }: BaseProps & { status: MessageStatus }) {
  return <StatusPill style={MESSAGE[status]} {...props} />;
}
