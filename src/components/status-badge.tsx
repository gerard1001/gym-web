import {
  Ban,
  Check,
  CircleDashed,
  CircleDollarSign,
  Clock,
  Gift,
  Hourglass,
  type LucideIcon,
  Snowflake,
  Sparkles,
  TriangleAlert,
  X,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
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
