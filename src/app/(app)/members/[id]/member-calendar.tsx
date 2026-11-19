'use client';

import { CalendarPlus, DoorOpen, LogIn, Pencil, ShoppingBag, Snowflake, Sun, Trash2, X } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import {
  type CalendarActions,
  type CalendarMode,
  type DayContext,
  MemberCalendarView,
  freezeFor,
} from '@/components/calendar/member-calendar';
import { monthRange } from '@/components/calendar/month-grid';
import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useAddPastVisit, useCheckIn, useVoidVisit } from '@/features/attendance/queries';
import { useBookingActions } from '@/features/classes/queries';
import { useMemberCalendar } from '@/features/members/queries';
import { useCanAct } from '@/features/saas/queries';
import { useChangeMembership, useUnfreezeDays } from '@/features/subscriptions/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate, formatDayShort, zonedIso } from '@/lib/format';
import { diffDays } from '@/shared';

/** What a calendar action dialog is for. Every one asks for a reason (kept in the audit log). */
type Action =
  | { kind: 'freeze'; subscriptionId: string; from: string; to: string }
  | { kind: 'unfreeze'; subscriptionId: string; freezeId: string; from: string; to: string }
  | { kind: 'removeFreeze'; subscriptionId: string; freezeId: string }
  | { kind: 'endDate'; subscriptionId: string; endDate: string }
  | { kind: 'addDays'; subscriptionId: string }
  | { kind: 'addVisit'; date: string }
  | { kind: 'removeVisit'; visitId: string; when: string };

/**
 * The member's days on the profile, and a place to act on them: tap a day for what fits it (check
 * in, add a missed visit, freeze, unfreeze, change the end, sell from that day), or "Select days"
 * to freeze / unfreeze a range. Each action refreshes the calendar.
 */
export function MemberCalendar({
  memberId,
  today,
  currency,
  timeZone,
}: {
  memberId: string;
  today: string;
  currency: string;
  timeZone: string;
}) {
  const t = useTranslations('calendar.actions');
  const router = useRouter();
  const [mode, setMode] = useState<CalendarMode>('month');
  const [month, setMonth] = useState(today.slice(0, 7));
  const [year, setYear] = useState(today.slice(0, 4));
  const range = mode === 'year' ? { from: `${year}-01-01`, to: `${year}-12-31` } : monthRange(month);
  const { data, isFetching } = useMemberCalendar(memberId, range);
  const [action, setAction] = useState<Action | null>(null);

  const canAdjust = useCanAct('sales', 'subscriptions.adjust');
  const canSell = useCanAct('sales', 'subscriptions.manage');
  const canCheckIn = useCanAct('checkin', 'attendance.checkin');
  const canAddVisit = useCanAct('checkin', 'attendance.override');
  const change = useChangeMembership();
  const checkIn = useCheckIn();
  const booking = useBookingActions();
  const canBook = useCanAct('classes', 'classes.book');

  const item = (icon: React.ReactNode, label: string, onClick: () => void, busy = false) => (
    <Button variant="ghost" size="sm" className="justify-start" loading={busy} onClick={onClick}>
      {icon} {label}
    </Button>
  );

  const dayActions = ({ day, membership, freeze, close }: DayContext) => {
    const open = (a: Action) => {
      close();
      setAction(a);
    };
    const past = day.date <= today && diffDays(day.date, today) <= 60;
    return (
      <>
        {day.date === today && canCheckIn
          ? item(
              <LogIn data-icon="inline-start" />,
              t('checkIn'),
              () =>
                checkIn.mutate(
                  { memberId },
                  {
                    onSuccess: (r) => {
                      close();
                      if (r.outcome === 'REFUSED') toast.error(t('refused', { reason: r.message }));
                      else toast.success(r.outcome === 'ALREADY_IN' ? t('alreadyIn') : t('checkedIn'));
                    },
                    onError: (e) => toast.error(errorMessage(e)),
                  },
                ),
              checkIn.isPending,
            )
          : null}
        {past && canAddVisit
          ? item(<CalendarPlus data-icon="inline-start" />, t('addVisit'), () =>
              open({ kind: 'addVisit', date: day.date }),
            )
          : null}

        {day.state === 'COVERED' && membership && canAdjust ? (
          <>
            {item(<Snowflake data-icon="inline-start" />, t('freezeFrom'), () =>
              open({ kind: 'freeze', subscriptionId: membership.id, from: day.date, to: day.date }),
            )}
            {day.date === membership.endDate ? (
              <>
                {item(<Pencil data-icon="inline-start" />, t('changeEnd'), () =>
                  open({ kind: 'endDate', subscriptionId: membership.id, endDate: membership.endDate }),
                )}
                {item(<CalendarPlus data-icon="inline-start" />, t('addDays'), () =>
                  open({ kind: 'addDays', subscriptionId: membership.id }),
                )}
              </>
            ) : null}
          </>
        ) : null}

        {day.state === 'FROZEN' && freeze && canAdjust ? (
          <>
            {item(<Sun data-icon="inline-start" />, t('unfreezeDay'), () =>
              open({
                kind: 'unfreeze',
                subscriptionId: freeze.subscriptionId,
                freezeId: freeze.id,
                from: day.date,
                to: day.date,
              }),
            )}
            {freeze.status === 'ACTIVE'
              ? item(
                  <DoorOpen data-icon="inline-start" />,
                  t('backOn'),
                  () =>
                    change.mutate(
                      {
                        action: 'endFreeze',
                        id: freeze.subscriptionId,
                        freezeId: freeze.id,
                        body: { returnDate: day.date },
                      },
                      {
                        onSuccess: () => {
                          close();
                          toast.success(t('backOnDone', { date: formatDate(day.date) }));
                        },
                        onError: (e) => toast.error(errorMessage(e)),
                      },
                    ),
                  change.isPending,
                )
              : null}
            {item(<X data-icon="inline-start" />, t('removeFreeze'), () =>
              open({ kind: 'removeFreeze', subscriptionId: freeze.subscriptionId, freezeId: freeze.id }),
            )}
          </>
        ) : null}

        {day.state === 'NONE' && day.date >= today && canSell ? (
          <Button asChild variant="ghost" size="sm" className="justify-start">
            <Link href={`/members/${memberId}/sell?start=${day.date}`} onClick={close}>
              <ShoppingBag data-icon="inline-start" /> {t('sellFrom')}
            </Link>
          </Button>
        ) : null}
      </>
    );
  };

  const actions: CalendarActions = {
    dayActions,
    paymentHref: (id) => `/payments/${id}/receipt` as Route,
    classAction: canBook
      ? (c, close) => {
          if (c.status !== 'BOOKED') return null;
          const ids = { sessionId: c.sessionId, bookingId: c.id };
          const link = (label: string, onClick: () => void) => (
            <button
              type="button"
              className="text-caption font-semibold text-link underline"
              onClick={onClick}
            >
              {label}
            </button>
          );
          return (
            <span className="ml-auto inline-flex gap-2">
              {c.date <= today
                ? link(t('came'), () =>
                    booking.attend.mutate(ids, {
                      onSuccess: (r) => {
                        close();
                        if (r.checkIn?.outcome === 'REFUSED')
                          // the session page has "Let in anyway" for staff who may override
                          toast.error(t('refused', { reason: r.checkIn.message }), {
                            action: {
                              label: t('openSession'),
                              onClick: () => router.push(`/classes/sessions/${c.sessionId}`),
                            },
                          });
                        else toast.success(t('cameDone'));
                      },
                      onError: (e) => toast.error(errorMessage(e)),
                    }),
                  )
                : link(t('cancelBooking'), () =>
                    booking.cancel.mutate(ids, {
                      onSuccess: () => {
                        close();
                        toast.success(t('bookingCancelled'));
                      },
                      onError: (e) => toast.error(errorMessage(e)),
                    }),
                  )}
            </span>
          );
        }
      : undefined,
    visitAction: canCheckIn
      ? (v, close) => (
          <button
            type="button"
            className="ml-1 text-caption text-muted-foreground underline hover:text-destructive"
            onClick={() => {
              close();
              setAction({ kind: 'removeVisit', visitId: v.id, when: v.checkedInAt });
            }}
          >
            {t('removeVisit')}
          </button>
        )
      : undefined,
    selectionActions:
      canAdjust && data
        ? (sel, clear) => {
            const ids = new Set(sel.days.flatMap((d) => d.membershipIds));
            const subscriptionId = ids.size === 1 ? [...ids][0]! : null;
            const allCovered = sel.days.every((d) => d.state === 'COVERED');
            const freezes = new Set(sel.days.map((d) => freezeFor(data, d.date)?.id ?? '-'));
            const freeze = freezes.size === 1 ? freezeFor(data, sel.from) : undefined;
            const allFrozen = sel.days.every((d) => d.state === 'FROZEN');
            if (subscriptionId && allCovered)
              return (
                <Button
                  size="sm"
                  onClick={() => {
                    setAction({ kind: 'freeze', subscriptionId, from: sel.from, to: sel.to });
                    clear();
                  }}
                >
                  <Snowflake data-icon="inline-start" /> {t('freezeThese')}
                </Button>
              );
            if (freeze && allFrozen)
              return (
                <Button
                  size="sm"
                  onClick={() => {
                    setAction({
                      kind: 'unfreeze',
                      subscriptionId: freeze.subscriptionId,
                      freezeId: freeze.id,
                      from: sel.from,
                      to: sel.to,
                    });
                    clear();
                  }}
                >
                  <Sun data-icon="inline-start" /> {t('unfreezeThese')}
                </Button>
              );
            return <span className="text-caption text-muted-foreground">{t('selectionHint')}</span>;
          }
        : undefined,
  };

  return (
    <Card>
      <CardContent>
        <MemberCalendarView
          data={data}
          loading={isFetching}
          mode={mode}
          onMode={(m) => {
            setMode(m);
            if (m === 'year') setYear(month.slice(0, 4));
          }}
          cursor={mode === 'year' ? year : month}
          onCursor={(c) => (mode === 'year' && c.length === 4 ? setYear(c) : setMonth(c))}
          currency={currency}
          timeZone={timeZone}
          actions={actions}
        />
      </CardContent>
      {action ? (
        <ActionDialog
          action={action}
          memberId={memberId}
          timeZone={timeZone}
          onClose={() => setAction(null)}
        />
      ) : null}
    </Card>
  );
}

function ActionDialog({
  action: a,
  memberId,
  timeZone,
  onClose,
}: {
  action: Action;
  memberId: string;
  timeZone: string;
  onClose: () => void;
}) {
  const t = useTranslations('calendar.actions');
  const tc = useTranslations('common');
  const change = useChangeMembership();
  const unfreeze = useUnfreezeDays();
  const addVisit = useAddPastVisit();
  const voidVisit = useVoidVisit();
  const [from, setFrom] = useState(a.kind === 'freeze' || a.kind === 'unfreeze' ? a.from : '');
  const [to, setTo] = useState(a.kind === 'freeze' || a.kind === 'unfreeze' ? a.to : '');
  const [endDate, setEndDate] = useState(a.kind === 'endDate' ? a.endDate : '');
  const [days, setDays] = useState('7');
  const [time, setTime] = useState('18:00');
  const [reason, setReason] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const title =
    a.kind === 'freeze'
      ? t('freezeTitle')
      : a.kind === 'unfreeze'
        ? t('unfreezeTitle')
        : a.kind === 'removeFreeze'
          ? t('removeFreezeTitle')
          : a.kind === 'endDate'
            ? t('changeEndTitle')
            : a.kind === 'addDays'
              ? t('addDaysTitle')
              : a.kind === 'addVisit'
                ? t('addVisitTitle', { date: formatDayShort(a.date) })
                : t('removeVisitTitle');
  const description =
    a.kind === 'unfreeze'
      ? t('unfreezeBody')
      : a.kind === 'removeFreeze'
        ? t('removeFreezeBody')
        : a.kind === 'addVisit'
          ? t('addVisitBody')
          : a.kind === 'removeVisit'
            ? t('removeVisitBody')
            : undefined;

  const valid =
    reason.trim().length >= 3 &&
    (a.kind === 'freeze' || a.kind === 'unfreeze'
      ? !!from && !!to && from <= to
      : a.kind === 'endDate'
        ? !!endDate
        : a.kind === 'addDays'
          ? Number(days) >= 1
          : a.kind === 'addVisit'
            ? /^\d{2}:\d{2}$/.test(time)
            : true);

  const submit = async () => {
    const r = reason.trim();
    setBusy(true);
    setError(null);
    try {
      if (a.kind === 'freeze')
        await change.mutateAsync({
          action: 'freeze',
          id: a.subscriptionId,
          body: { startDate: from, endDate: to, reason: r },
        });
      else if (a.kind === 'unfreeze')
        await unfreeze.mutateAsync({
          id: a.subscriptionId,
          freezeId: a.freezeId,
          body: { from, to, reason: r },
        });
      else if (a.kind === 'removeFreeze')
        await change.mutateAsync({
          action: 'cancelFreeze',
          id: a.subscriptionId,
          freezeId: a.freezeId,
          reason: r,
        });
      else if (a.kind === 'endDate')
        await change.mutateAsync({ action: 'adjust', id: a.subscriptionId, body: { endDate, reason: r } });
      else if (a.kind === 'addDays')
        await change.mutateAsync({
          action: 'extend',
          id: a.subscriptionId,
          body: { days: Number(days), reason: r },
        });
      else if (a.kind === 'addVisit')
        await addVisit.mutateAsync({
          memberId,
          checkedInAt: zonedIso(`${a.date}T${time}`, timeZone),
          reason: r,
        });
      else await voidVisit.mutateAsync({ id: a.visitId, reason: r });
      toast.success(t('done'));
      onClose();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={title}
      description={description}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant={a.kind === 'removeFreeze' || a.kind === 'removeVisit' ? 'destructive' : 'default'}
            disabled={!valid}
            loading={busy}
            onClick={() => void submit()}
          >
            {a.kind === 'removeVisit' ? (
              <>
                <Trash2 data-icon="inline-start" /> {t('removeVisit')}
              </>
            ) : (
              tc('save')
            )}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {a.kind === 'freeze' || a.kind === 'unfreeze' ? (
          <div className="grid grid-cols-2 gap-3">
            <Field>
              <FieldLabel htmlFor="ca-from">{t('from')}</FieldLabel>
              <Input id="ca-from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field>
              <FieldLabel htmlFor="ca-to">{t('to')}</FieldLabel>
              <Input id="ca-to" type="date" min={from} value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </div>
        ) : null}
        {a.kind === 'endDate' ? (
          <Field>
            <FieldLabel htmlFor="ca-end">{t('newEnd')}</FieldLabel>
            <Input
              id="ca-end"
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-48"
            />
          </Field>
        ) : null}
        {a.kind === 'addDays' ? (
          <Field>
            <FieldLabel htmlFor="ca-days">{t('days')}</FieldLabel>
            <Input
              id="ca-days"
              type="number"
              min={1}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="w-28"
            />
          </Field>
        ) : null}
        {a.kind === 'addVisit' ? (
          <Field>
            <FieldLabel htmlFor="ca-time">{t('time')}</FieldLabel>
            <Input
              id="ca-time"
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-32"
            />
          </Field>
        ) : null}
        <Field>
          <FieldLabel htmlFor="ca-reason">{t('reason')}</FieldLabel>
          <Textarea
            id="ca-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={a.kind === 'addVisit' ? t('addVisitPlaceholder') : undefined}
          />
        </Field>
        <FormError message={error ?? undefined} />
      </div>
    </ResponsiveDialog>
  );
}
