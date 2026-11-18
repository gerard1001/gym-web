'use client';

import { CalendarDays, ChevronLeft, ChevronRight, Coins, MousePointerClick, X } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { createContext, useContext, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { formatDate, formatDayShort, formatMoney, formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type MemberCalendar, PAYMENT_METHOD_LABELS, addDays } from '@/shared';

import { MonthGrid, monthTitle, weekdayIndex } from './month-grid';

export type Day = MemberCalendar['days'][number];
export type Membership = MemberCalendar['memberships'][number];
export type Freeze = MemberCalendar['freezes'][number];
export type Visit = MemberCalendar['visits'][number];
export type ClassEntry = MemberCalendar['classes'][number];

/** The freeze (if any) a day falls in. */
export function freezeFor(data: MemberCalendar, date: string): Freeze | undefined {
  return data.freezes.find((f) => f.startDate <= date && (!f.endDate || date <= f.endDate));
}

export type DayContext = {
  data: MemberCalendar;
  day: Day;
  membership: Membership | undefined;
  freeze: Freeze | undefined;
  /** Close the day's popover (call before opening a dialog). */
  close: () => void;
};
export type Selection = { from: string; to: string; days: Day[] };

/** Staff-only extras; the member's own page leaves them out (view only). */
export type CalendarActions = {
  /** Buttons at the bottom of a day's popover. */
  dayActions?: (ctx: DayContext) => React.ReactNode;
  /** Next to each visit in a day's popover (e.g. remove a visit entered by mistake). */
  visitAction?: (visit: Visit, close: () => void) => React.ReactNode;
  /** Next to each class booking in a day's popover (Came / Cancel…). */
  classAction?: (booking: ClassEntry, close: () => void) => React.ReactNode;
  /** Payments link to their receipt. */
  paymentHref?: (paymentId: string) => Route;
  /** "Select days" mode: tap a first and a last day, then act on the range. */
  selectionActions?: (selection: Selection, clear: () => void) => React.ReactNode;
};

const ActionsContext = createContext<CalendarActions>({});

/**
 * Membership colours, as soft tints (dark-mode aware): teal, violet, light teal. No orange, pink
 * or gold: next to refused (red) and warning days they read as an alarm.
 */
const PALETTE = ['--series-1', '--series-3', '--info'];
export const membershipTint = (colorIndex: number, strength = 22) =>
  `color-mix(in oklab, var(${PALETTE[colorIndex % PALETTE.length]}) ${strength}%, transparent)`;
export const membershipSolid = (colorIndex: number) => `var(${PALETTE[colorIndex % PALETTE.length]})`;
/** Paused days: diagonal hatching. */
const FROZEN_BG =
  'repeating-linear-gradient(135deg, var(--info-soft) 0 5px, color-mix(in oklab, var(--info-soft) 40%, transparent) 5px 10px)';

export type CalendarMode = 'month' | 'year';

/**
 * A member's days: a month grid (each covered day tinted with its membership's colour, frozen days
 * hatched, owing days marked, visits / refused tries / classes / payments as small marks; tap a day
 * for details) or a year heatmap of attendance. Data comes from the parent (staff or member page).
 */
export function MemberCalendarView({
  data,
  mode,
  onMode,
  cursor,
  onCursor,
  currency,
  timeZone,
  loading,
  actions = {},
}: {
  actions?: CalendarActions;
  data: MemberCalendar | undefined;
  mode: CalendarMode;
  onMode: (m: CalendarMode) => void;
  /** "2026-11" in month mode, "2026" in year mode. */
  cursor: string;
  onCursor: (c: string) => void;
  currency: string;
  timeZone: string;
  loading?: boolean;
}) {
  const t = useTranslations('calendar');
  const [selecting, setSelecting] = useState(false);
  const [range, setRange] = useState<{ from: string; to: string | null } | null>(null);
  // first tap = start, second tap = end (either order); a third tap starts over
  const pick = (date: string) =>
    setRange((r) =>
      !r || r.to !== null
        ? { from: date, to: null }
        : date < r.from
          ? { from: date, to: r.from }
          : { from: r.from, to: date },
    );
  const clear = () => setRange(null);
  const selection: Selection | null =
    range && data
      ? {
          from: range.from,
          to: range.to ?? range.from,
          days: data.days.filter((d) => d.date >= range.from && d.date <= (range.to ?? range.from)),
        }
      : null;
  const canSelect = !!actions.selectionActions && mode === 'month';
  const step = (by: number) => {
    if (mode === 'year') return onCursor(String(Number(cursor) + by));
    const [y, m] = cursor.split('-').map(Number) as [number, number];
    const d = new Date(Date.UTC(y, m - 1 + by, 1));
    onCursor(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  };

  return (
    <div className={cn('space-y-4 transition-opacity', loading && 'opacity-60')}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1">
          <Button variant="outline" size="icon-sm" aria-label={t('previous')} onClick={() => step(-1)}>
            <ChevronLeft />
          </Button>
          <p className="min-w-36 text-center font-semibold">
            {mode === 'year' ? cursor : monthTitle(cursor)}
          </p>
          <Button variant="outline" size="icon-sm" aria-label={t('next')} onClick={() => step(1)}>
            <ChevronRight />
          </Button>
        </div>
        {canSelect ? (
          <Button
            variant={selecting ? 'default' : 'outline'}
            size="sm"
            className="ml-auto"
            aria-pressed={selecting}
            onClick={() => {
              setSelecting((v) => !v);
              clear();
            }}
          >
            <MousePointerClick data-icon="inline-start" /> {selecting ? t('doneSelecting') : t('selectDays')}
          </Button>
        ) : null}
        <ToggleGroup
          type="single"
          variant="outline"
          size="sm"
          className={canSelect ? '' : 'ml-auto'}
          value={mode}
          onValueChange={(v) => v && onMode(v as CalendarMode)}
        >
          <ToggleGroupItem value="month" className="px-3">
            {t('month')}
          </ToggleGroupItem>
          <ToggleGroupItem value="year" className="px-3">
            {t('year')}
          </ToggleGroupItem>
        </ToggleGroup>
      </div>

      {data ? <Summary data={data} currency={currency} /> : null}

      {!data ? (
        <div className="h-72 animate-pulse rounded-2xl bg-muted" />
      ) : mode === 'year' ? (
        <YearHeatmap
          data={data}
          onPickMonth={(month) => {
            onMode('month');
            onCursor(month);
          }}
        />
      ) : (
        <ActionsContext.Provider value={actions}>
          {selecting ? (
            <p className="text-caption text-muted-foreground">
              {range && range.to === null ? t('pickLast') : t('pickFirst')}
            </p>
          ) : null}
          <MonthGrid
            month={cursor}
            renderDay={(date) => (
              <DayCell
                data={data}
                date={date}
                currency={currency}
                timeZone={timeZone}
                selecting={selecting}
                selected={!!selection && date >= selection.from && date <= selection.to}
                onPick={pick}
              />
            )}
          />
          {selecting && selection && actions.selectionActions ? (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted p-3">
              <span className="text-body font-semibold">
                {t('selected', { count: selection.days.length })}
              </span>
              {actions.selectionActions(selection, clear)}
              <Button
                variant="ghost"
                size="icon-sm"
                className="ml-auto"
                aria-label={t('clear')}
                onClick={clear}
              >
                <X />
              </Button>
            </div>
          ) : null}
        </ActionsContext.Provider>
      )}

      {data ? <Legend data={data} currency={currency} /> : null}
    </div>
  );
}

function Summary({ data, currency }: { data: MemberCalendar; currency: string }) {
  const t = useTranslations('calendar');
  const s = data.summary;
  return (
    <div className="flex flex-wrap items-center gap-2 text-body">
      {s.coveredUntil ? (
        <Badge variant="success" className="h-7">
          {t('coveredUntil', { date: formatDate(s.coveredUntil), days: s.daysLeft ?? 0 })}
        </Badge>
      ) : (
        <Badge variant="neutral" className="h-7">
          {t('notCovered')}
        </Badge>
      )}
      <span className="text-caption text-muted-foreground">
        {t('stats', { visits: s.visits, days: s.visitDays })}
        {s.refused ? ` · ${t('refused', { count: s.refused })}` : ''}
        {s.paid ? ` · ${t('paid', { amount: formatMoney(s.paid, currency) })}` : ''}
      </span>
    </div>
  );
}

function DayCell({
  data,
  date,
  currency,
  timeZone,
  selecting,
  selected,
  onPick,
}: {
  data: MemberCalendar;
  date: string;
  currency: string;
  timeZone: string;
  selecting: boolean;
  selected: boolean;
  onPick: (date: string) => void;
}) {
  const t = useTranslations('calendar');
  const [open, setOpen] = useState(false);
  const day = data.days.find((d) => d.date === date);
  const outOfRange = !day;
  const beforeJoining = date < data.member.registrationDate;
  const membership = day?.membershipIds[0]
    ? data.memberships.find((m) => m.id === day.membershipIds[0])
    : undefined;
  const isToday = date === data.today;
  const background =
    day?.state === 'FROZEN' ? FROZEN_BG : membership ? membershipTint(membership.colorIndex) : undefined;

  const cell = (
    <span
      className={cn(
        'relative flex aspect-square w-full flex-col justify-between overflow-hidden rounded-lg p-1 text-left ring-1 ring-border/60 sm:p-1.5',
        (beforeJoining || outOfRange) && 'opacity-40',
        isToday && 'ring-2 ring-primary',
        selected && 'ring-2 ring-pop ring-offset-1 ring-offset-background',
      )}
      style={{ background }}
    >
      <span className={cn('text-caption tabular-nums', isToday && 'font-bold')}>{Number(date.slice(8))}</span>
      {day?.owing ? (
        <span
          className="absolute top-0 right-0 size-0 border-t-[10px] border-l-[10px] border-t-destructive border-l-transparent"
          aria-hidden
        />
      ) : null}
      {day ? (
        <span className="flex flex-wrap items-center gap-0.5" aria-hidden>
          {Array.from({ length: Math.min(day.visits, 3) }, (_, i) => (
            <span key={i} className="size-1.5 rounded-full bg-foreground" />
          ))}
          {day.refused ? <span className="size-2 rounded-full ring-2 ring-destructive" /> : null}
          {day.classes ? <CalendarDays className="size-3 text-foreground/70" /> : null}
          {day.paid ? <Coins className="size-3 text-success" /> : null}
        </span>
      ) : null}
    </span>
  );

  if (!day) return cell;
  const label = [
    formatDayShort(date),
    t(`states.${day.state}`),
    day.visits ? t('visitsCount', { count: day.visits }) : null,
    day.refused ? t('refused', { count: day.refused }) : null,
    day.owing ? t('owing') : null,
  ]
    .filter(Boolean)
    .join(', ');

  if (selecting)
    return (
      <button
        type="button"
        aria-label={label}
        aria-pressed={selected}
        onClick={() => onPick(date)}
        className="block w-full rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        {cell}
      </button>
    );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label}
          className="block w-full rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          {cell}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 space-y-3 text-body">
        <DayDetails
          data={data}
          day={day}
          membership={membership}
          currency={currency}
          timeZone={timeZone}
          close={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}

function DayDetails({
  data,
  day,
  membership,
  currency,
  timeZone,
  close,
}: {
  data: MemberCalendar;
  day: Day;
  membership: Membership | undefined;
  currency: string;
  timeZone: string;
  close: () => void;
}) {
  const t = useTranslations('calendar');
  const actions = useContext(ActionsContext);
  const visits = data.visits.filter((v) => v.date === day.date);
  const classes = data.classes.filter((c) => c.date === day.date);
  const payments = data.payments.filter((p) => p.date === day.date);
  return (
    <>
      <p className="font-semibold">{formatDayShort(day.date)}</p>
      {membership ? (
        <div className="flex items-start gap-2">
          <span
            className="mt-1 size-3 shrink-0 rounded"
            style={{ background: membershipSolid(membership.colorIndex) }}
          />
          <div className="text-caption">
            <p className="font-semibold">
              {membership.planName}
              {day.state === 'FROZEN' ? ` · ${t('states.FROZEN')}` : ''}
            </p>
            <p className="text-muted-foreground">
              {formatDate(membership.startDate)} – {formatDate(membership.endDate)}
            </p>
            {membership.balance > 0 ? (
              <p className="font-semibold text-destructive-soft-foreground">
                {t('owes', { amount: formatMoney(membership.balance, currency) })}
              </p>
            ) : null}
          </div>
        </div>
      ) : (
        <p className="text-caption text-muted-foreground">{t('states.NONE')}</p>
      )}
      {visits.length ? (
        <ul className="space-y-1 text-caption">
          {visits.map((v) => (
            <li key={v.id} className={v.allowed ? '' : 'text-destructive-soft-foreground'}>
              <span className="font-semibold tabular-nums">{formatTime(v.checkedInAt, timeZone)}</span>{' '}
              {v.allowed ? t('checkedIn') : t('turnedAway')}
              {v.branchName ? ` · ${v.branchName}` : ''}
              {!v.allowed && v.message ? (
                <span className="block text-muted-foreground">{v.message}</span>
              ) : null}
              {v.allowed && actions.visitAction ? actions.visitAction(v, close) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {classes.length ? (
        <ul className="space-y-1 text-caption">
          {classes.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center gap-1.5">
              <CalendarDays className="size-3.5 text-muted-foreground" />
              <span className="tabular-nums">{formatTime(c.startsAt, timeZone)}</span> {c.className}
              {c.status !== 'BOOKED' ? (
                <span className="text-muted-foreground">· {t(`booking.${c.status}`)}</span>
              ) : null}
              {actions.classAction ? actions.classAction(c, close) : null}
            </li>
          ))}
        </ul>
      ) : null}
      {payments.length ? (
        <ul className="space-y-1 text-caption">
          {payments.map((p) => (
            <li key={p.id} className="flex items-center gap-1.5">
              <Coins className="size-3.5 text-success" />
              <span className="font-semibold tabular-nums">{formatMoney(p.amount, currency)}</span>
              <span className="text-muted-foreground">
                {PAYMENT_METHOD_LABELS[p.method]} ·{' '}
                {actions.paymentHref ? (
                  <Link href={actions.paymentHref(p.id)} className="underline hover:text-foreground">
                    {p.receiptNumber}
                  </Link>
                ) : (
                  p.receiptNumber
                )}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
      {actions.dayActions ? (
        <div className="flex flex-col gap-1 border-t pt-2 empty:hidden">
          {actions.dayActions({ data, day, membership, freeze: freezeFor(data, day.date), close })}
        </div>
      ) : null}
    </>
  );
}

function Legend({ data, currency }: { data: MemberCalendar; currency: string }) {
  const t = useTranslations('calendar');
  return (
    <div className="space-y-2">
      {data.memberships.length ? (
        <ul className="space-y-1.5">
          {data.memberships.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-caption">
              <span
                className="size-3 shrink-0 rounded"
                style={{ background: membershipSolid(m.colorIndex) }}
              />
              <span className="font-semibold">{m.planName}</span>
              <span className="text-muted-foreground">
                {formatDate(m.startDate)} – {formatDate(m.endDate)}
              </span>
              <span className="tabular-nums">
                {m.balance > 0
                  ? t('paidOwes', {
                      paid: formatMoney(m.amountPaid, currency),
                      owes: formatMoney(m.balance, currency),
                    })
                  : t('paidFull', { paid: formatMoney(m.amountPaid, currency) })}
              </span>
              {m.visitLimit !== null ? (
                <span className="text-muted-foreground">
                  {t('visitsLeft', { left: m.visitsLeft ?? 0, limit: m.visitLimit })}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded" style={{ background: FROZEN_BG }} /> {t('states.FROZEN')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="relative size-3 overflow-hidden rounded ring-1 ring-border">
            <span className="absolute top-0 right-0 size-0 border-t-[6px] border-l-[6px] border-t-destructive border-l-transparent" />
          </span>
          {t('owing')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-foreground" /> {t('legendVisit')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-2 rounded-full ring-2 ring-destructive" /> {t('turnedAway')}
        </li>
        <li className="flex items-center gap-1.5">
          <CalendarDays className="size-3" /> {t('legendClass')}
        </li>
        <li className="flex items-center gap-1.5">
          <Coins className="size-3 text-success" /> {t('legendPayment')}
        </li>
      </ul>
    </div>
  );
}

/** GitHub-style year: one column per week, Monday at the top. Colour = visits; tint = covered. */
function YearHeatmap({ data, onPickMonth }: { data: MemberCalendar; onPickMonth: (month: string) => void }) {
  const t = useTranslations('calendar');
  const tw = useTranslations('calendar.weekdays');
  const byDate = new Map(data.days.map((d) => [d.date, d]));
  const start = addDays(data.from, -weekdayIndex(data.from));
  const weeks: string[][] = [];
  for (let w = start; w <= data.to; w = addDays(w, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(w, i)));
  }
  const fill = (d: Day | undefined) => {
    if (!d) return 'transparent';
    if (d.visits)
      return `color-mix(in oklab, var(--success) ${Math.min(35 + d.visits * 25, 100)}%, transparent)`;
    if (d.refused) return 'color-mix(in oklab, var(--destructive) 35%, transparent)';
    if (d.state === 'FROZEN') return 'var(--info-soft)';
    if (d.state === 'COVERED') return 'color-mix(in oklab, var(--chart-1) 14%, var(--muted))';
    return 'var(--muted)';
  };
  return (
    <div className="space-y-2">
      <div className="scroll-subtle overflow-x-auto pb-1">
        <div
          className="inline-flex gap-[3px]"
          role="img"
          aria-label={t('yearLabel', { visits: data.summary.visits, days: data.summary.visitDays })}
        >
          <div className="mr-1 grid grid-rows-7 gap-[3px] text-[0.625rem] text-muted-foreground">
            {(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const).map((w, i) => (
              <span key={w} className="h-3 leading-3">
                {i % 2 === 0 ? tw(w) : ''}
              </span>
            ))}
          </div>
          {weeks.map((week) => (
            <div key={week[0]} className="grid grid-rows-7 gap-[3px]">
              {week.map((date) => {
                const d = byDate.get(date);
                return (
                  <button
                    key={date}
                    type="button"
                    tabIndex={-1}
                    title={
                      d
                        ? `${formatDayShort(date)}: ${d.visits ? t('visitsCount', { count: d.visits }) : t(`states.${d.state}`)}`
                        : undefined
                    }
                    disabled={!d}
                    onClick={() => onPickMonth(date.slice(0, 7))}
                    className={cn(
                      'size-3 rounded-[3px]',
                      d && date === data.today && 'ring-1 ring-primary',
                      d && date < data.member.registrationDate && 'opacity-40',
                    )}
                    style={{ background: fill(d) }}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-caption text-muted-foreground">
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-[3px] bg-muted" /> {t('states.NONE')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-[3px]" style={{ background: fill({ state: 'COVERED' } as Day) }} />
          {t('states.COVERED')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-[3px] bg-info-soft" /> {t('states.FROZEN')}
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded-[3px]" style={{ background: fill({ visits: 1 } as Day) }} />
          <span className="size-3 rounded-[3px]" style={{ background: fill({ visits: 3 } as Day) }} />
          {t('legendVisits')}
        </li>
      </ul>
    </div>
  );
}
