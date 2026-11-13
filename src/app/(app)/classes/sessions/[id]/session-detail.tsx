'use client';

import {
  ArrowLeft,
  Ban,
  CalendarCheck,
  CalendarX,
  Clock,
  DoorOpen,
  MapPin,
  MoreHorizontal,
  Pencil,
  Phone,
  UserPlus,
  UserRound,
  Users,
  UserX,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { MemberAvatar } from '@/components/member-avatar';
import { PageHeader } from '@/components/page-header';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { BookingStatusBadge } from '@/components/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useCan, useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { useClassSession, useSessionMutations } from '@/features/classes/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDayShort, formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type CheckInResponse, type ClassSessionDetail, todayInTimezone } from '@/shared';

import { clock } from '../../timetable';
import { BookMemberDialog } from './book-member-dialog';
import { EditSessionDialog } from './edit-session-dialog';

type Booking = ClassSessionDetail['bookings'][number];

export function SessionDetail() {
  const t = useTranslations('classes.session');
  const { id } = useParams<{ id: string }>();
  const { data: s, isPending } = useClassSession(id);
  const { data: me } = useMe();
  const { data: branches = [] } = useBranches();
  const canManage = useCan('classes.manage');
  const canBook = useCan('classes.book');
  const m = useSessionMutations(id);
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  // the last Came the door refused: who, why, and which booking (to retry with an override)
  const [refused, setRefused] = useState<{ checkIn: CheckInResponse; booking: Booking } | null>(null);
  const [overrideReason, setOverrideReason] = useState('');
  const canOverride = useCan('attendance.override');
  const [showCancelled, setShowCancelled] = useState(false);

  if (isPending || !s) return <Skeleton className="h-[32rem] rounded-2xl" />;
  const today = todayInTimezone(me?.tenant?.timezone ?? 'Africa/Kigali');
  const cancelled = s.status === 'CANCELLED';
  const over = s.date < today;
  const branch = branches.find((b) => b.id === s.branchId);
  const active = s.bookings.filter((b) => b.status !== 'CANCELLED' && b.status !== 'WAITLISTED');
  const waitlist = s.bookings
    .filter((b) => b.status === 'WAITLISTED')
    .sort((a, b) => (a.waitlistPosition ?? 0) - (b.waitlistPosition ?? 0));
  const gone = s.bookings.filter((b) => b.status === 'CANCELLED');
  const bookedIds = new Set(s.bookings.filter((b) => b.status !== 'CANCELLED').map((b) => b.member.id));

  const attend = (b: Booking, override?: { reason: string }) =>
    m.attend.mutate(
      { bookingId: b.id, override },
      {
        onSuccess: (r) => {
          if (r.checkIn?.outcome === 'REFUSED') {
            setRefused({ checkIn: r.checkIn, booking: b });
            toast.error(t('attendRefused', { name: b.member.fullName }));
          } else {
            setRefused(null);
            setOverrideReason('');
            toast.success(
              r.checkIn
                ? t('attendedCheckedIn', { name: b.member.fullName })
                : t('attended', { name: b.member.fullName }),
            );
          }
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );
  const run = (mutation: typeof m.noShow | typeof m.cancelBooking, b: Booking, done: string) =>
    mutation.mutate(b.id, {
      onSuccess: () => toast.success(done),
      onError: (err) => toast.error(errorMessage(err)),
    });

  const row = (b: Booking) => {
    const busy =
      (m.attend.isPending && m.attend.variables?.bookingId === b.id) ||
      (m.noShow.isPending && m.noShow.variables === b.id) ||
      (m.cancelBooking.isPending && m.cancelBooking.variables === b.id);
    return (
      <li
        key={b.id}
        className={cn('flex items-center gap-3 py-2.5', b.status === 'CANCELLED' && 'opacity-60')}
      >
        <MemberAvatar name={b.member.fullName} className="size-9" />
        <Link href={`/members/${b.member.id}`} className="min-w-0 flex-1 hover:underline">
          <span className="block truncate font-semibold">{b.member.fullName}</span>
          <span className="block truncate text-caption text-muted-foreground tabular-nums">
            {b.member.memberNumber}
            {b.waitlistPosition ? ` · ${t('position', { n: b.waitlistPosition })}` : ''}
          </span>
        </Link>
        <BookingStatusBadge status={b.status} className="hidden sm:inline-flex" />
        <Button asChild variant="ghost" size="icon-sm" aria-label={formatPhone(b.member.phone)}>
          <a href={`tel:${b.member.phone}`}>
            <Phone />
          </a>
        </Button>
        {canBook && !cancelled && b.status === 'BOOKED' ? (
          <Button size="sm" variant="outline" loading={busy} onClick={() => attend(b)}>
            {busy ? null : <CalendarCheck data-icon="inline-start" />} {t('attend')}
          </Button>
        ) : null}
        {canBook && !cancelled && (b.status === 'BOOKED' || b.status === 'WAITLISTED') ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={t('actions')}>
                <MoreHorizontal />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {b.status === 'BOOKED' ? (
                <DropdownMenuItem
                  onSelect={() => run(m.noShow, b, t('noShowDone', { name: b.member.fullName }))}
                >
                  <UserX /> {t('noShow')}
                </DropdownMenuItem>
              ) : null}
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => run(m.cancelBooking, b, t('bookingCancelled', { name: b.member.fullName }))}
              >
                <X /> {t('cancelBooking')}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <span className="w-8" />
        )}
      </li>
    );
  };

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/classes">
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Link>
      </Button>
      <PageHeader
        eyebrow={
          <span className="flex items-center gap-2">
            <span
              aria-hidden
              className="size-3 rounded-full bg-muted-foreground"
              style={s.class.color ? { backgroundColor: s.class.color } : undefined}
            />
            {cancelled ? <Badge variant="neutral">{t('cancelled')}</Badge> : null}
          </span>
        }
        title={s.class.name}
        description={`${formatDayShort(s.date)} · ${clock(s.startsAt)}–${clock(s.endsAt)}`}
        actions={
          <>
            {canBook && !cancelled && !over ? (
              <BookMemberDialog
                sessionId={s.id}
                bookedIds={bookedIds}
                full={s.spotsLeft === 0}
                trigger={
                  <Button variant="pop">
                    <UserPlus data-icon="inline-start" /> {t('book')}
                  </Button>
                }
              />
            ) : null}
            {canManage && !cancelled ? (
              <>
                <Button variant="outline" size="icon" aria-label={t('edit')} onClick={() => setEditing(true)}>
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={t('cancelSession')}
                  onClick={() => setCancelling(true)}
                >
                  <CalendarX />
                </Button>
              </>
            ) : null}
          </>
        }
      />

      {cancelled ? (
        <Alert variant="neutral">
          <Ban />
          <AlertTitle>{t('cancelledTitle')}</AlertTitle>
          {s.cancelReason ? <AlertDescription>{s.cancelReason}</AlertDescription> : null}
        </Alert>
      ) : null}

      {refused ? (
        <Alert variant="destructive">
          <DoorOpen />
          <AlertTitle>{t('refusedTitle', { name: refused.checkIn.member.fullName })}</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>{refused.checkIn.message}</p>
            {canOverride && refused.checkIn.canOverride ? (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder={t('overridePlaceholder')}
                  aria-label={t('overridePlaceholder')}
                  className="bg-card sm:max-w-xs"
                />
                <Button
                  size="sm"
                  disabled={overrideReason.trim().length < 3}
                  loading={m.attend.isPending}
                  onClick={() => attend(refused.booking, { reason: overrideReason.trim() })}
                >
                  {t('letInAnyway')}
                </Button>
              </div>
            ) : null}
            <Button asChild size="sm" variant="outline">
              <Link href="/attendance">{t('openDesk')}</Link>
            </Button>
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Tile icon={Users} label={t('places')}>
          {s.capacity
            ? t('placesValue', { booked: s.booked, capacity: s.capacity })
            : t('placesNoLimit', { booked: s.booked })}
        </Tile>
        <Tile icon={CalendarCheck} label={t('attendedLabel')}>
          {s.attended}
          {s.waitlisted ? ` · ${t('waitlisted', { count: s.waitlisted })}` : ''}
        </Tile>
        <Tile icon={UserRound} label={t('trainer')}>
          {s.trainer?.name ?? '—'}
        </Tile>
        <Tile icon={branch ? MapPin : Clock} label={branch ? t('branch') : t('length')}>
          {branch ? branch.name : t('minutes', { count: s.durationMinutes })}
        </Tile>
      </div>
      {s.notes ? <p className="rounded-2xl bg-muted/50 p-4 text-body">{s.notes}</p> : null}

      <Card>
        <CardHeader>
          <CardTitle>{t('bookings', { count: active.length })}</CardTitle>
        </CardHeader>
        <CardContent>
          {active.length ? (
            <ul className="divide-y">{active.map(row)}</ul>
          ) : (
            <p className="text-body text-muted-foreground">{t('noBookings')}</p>
          )}
        </CardContent>
      </Card>

      {waitlist.length ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('waitlist', { count: waitlist.length })}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="mb-2 text-caption text-muted-foreground">{t('waitlistHint')}</p>
            <ul className="divide-y">{waitlist.map(row)}</ul>
          </CardContent>
        </Card>
      ) : null}

      {gone.length ? (
        <div>
          <Button variant="ghost" size="sm" onClick={() => setShowCancelled((v) => !v)}>
            {showCancelled ? t('hideCancelled') : t('showCancelled', { count: gone.length })}
          </Button>
          {showCancelled ? <ul className="divide-y">{gone.map(row)}</ul> : null}
        </div>
      ) : null}

      {editing ? <EditSessionDialog session={s} onClose={() => setEditing(false)} /> : null}
      {cancelling ? <CancelSessionDialog session={s} onClose={() => setCancelling(false)} /> : null}
    </div>
  );
}

function Tile({
  icon: Icon,
  label,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/8">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-caption text-muted-foreground">{label}</p>
        <p className="truncate font-semibold tabular-nums">{children}</p>
      </div>
    </div>
  );
}

function CancelSessionDialog({ session, onClose }: { session: ClassSessionDetail; onClose: () => void }) {
  const t = useTranslations('classes.session');
  const tc = useTranslations('common');
  const { cancel } = useSessionMutations(session.id);
  const [reason, setReason] = useState('');
  const people = session.booked + session.waitlisted;
  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('cancelTitle', { name: session.class.name })}
      description={t('cancelBody', { count: people })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant="destructive"
            disabled={reason.trim().length < 3}
            loading={cancel.isPending}
            onClick={() =>
              cancel.mutate(reason.trim(), {
                onSuccess: () => {
                  toast.success(t('sessionCancelled'));
                  onClose();
                },
                onError: (err) => toast.error(errorMessage(err)),
              })
            }
          >
            {t('cancelSession')}
          </Button>
        </>
      }
    >
      <Textarea
        autoFocus
        rows={3}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={t('cancelReason')}
        aria-label={t('cancelReason')}
      />
    </ResponsiveDialog>
  );
}
