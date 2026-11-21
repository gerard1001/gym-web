'use client';

import { Clock, Pencil } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { BranchHoursDay } from '@/shared';

import {
  ALL_DAY,
  type DayHours,
  TIME_STEPS,
  WEEKDAYS,
  invalidDays,
  isConfigured,
  summarize,
  summaryParts,
  toDays,
  weekdaysMatch,
} from './hours';

type Row = { key: string; label: string; days: number[] };

/** The short-day labels and summary words, from the `openingHours` messages. */
export function useHoursSummary() {
  const t = useTranslations('openingHours');
  return (days: DayHours[]) =>
    summarize(days, {
      day: (d) => t(`short.d${d as 0 | 1 | 2 | 3 | 4 | 5 | 6}`),
      closed: t('closedWord'),
      allDay: t('allDayWord'),
    });
}

/**
 * A branch's weekly opening hours: a one-line summary with Edit; editing shows Mon–Fri,
 * Saturday and Sunday as three rows (or every day on its own), times picked in 30-minute steps,
 * and presets for the common cases. Used in Settings and on the Branches page.
 */
export function OpeningHoursEditor({
  hours,
  saving,
  onSave,
  startEditing = false,
}: {
  hours: BranchHoursDay[];
  saving: boolean;
  /** Resolve when saved; reject to stay in the editor. */
  onSave: (days: DayHours[]) => Promise<unknown>;
  /** Open straight in edit mode (e.g. from Settings → Edit). */
  startEditing?: boolean;
}) {
  const t = useTranslations('openingHours');
  const configured = isConfigured(hours);
  const [editing, setEditing] = useState(!configured || startEditing);
  const [days, setDays] = useState<DayHours[]>(() => toDays(hours));
  const [perDay, setPerDay] = useState(() => !weekdaysMatch(toDays(hours)));
  const dayName = (d: number) => t(`long.d${d as 0 | 1 | 2 | 3 | 4 | 5 | 6}`);

  const rows: Row[] = perDay
    ? days.map((d) => ({ key: String(d.dayOfWeek), label: dayName(d.dayOfWeek), days: [d.dayOfWeek] }))
    : [
        { key: 'weekdays', label: t('weekdays'), days: [...WEEKDAYS] },
        { key: '6', label: dayName(6), days: [6] },
        { key: '0', label: dayName(0), days: [0] },
      ];
  const bad = new Set(invalidDays(days).map((i) => days[i]!.dayOfWeek));

  const setRow = (row: Row, patch: Partial<DayHours>) =>
    setDays((ds) => ds.map((d) => (row.days.includes(d.dayOfWeek) ? { ...d, ...patch } : d)));
  const first = (row: Row) => days.find((d) => d.dayOfWeek === row.days[0])!;

  const preset = (kind: 'same' | 'closedSundays' | 'allDay') => {
    const mon = days.find((d) => d.dayOfWeek === 1)!;
    if (kind === 'same') setDays((ds) => ds.map((d) => ({ ...mon, dayOfWeek: d.dayOfWeek })));
    if (kind === 'closedSundays')
      setDays((ds) => ds.map((d) => (d.dayOfWeek === 0 ? { ...d, isClosed: true } : d)));
    if (kind === 'allDay') setDays((ds) => ds.map((d) => ({ ...d, isClosed: false, ...ALL_DAY })));
    if (kind !== 'closedSundays') setPerDay(false);
  };

  const cancel = () => {
    setDays(toDays(hours));
    setPerDay(!weekdaysMatch(toDays(hours)));
    setEditing(false);
  };
  const save = () => {
    if (bad.size) return;
    void onSave(days).then(
      () => setEditing(false),
      () => undefined,
    );
  };

  if (!editing) {
    const parts = summaryParts(toDays(hours), {
      day: (d) => t(`short.d${d as 0 | 1 | 2 | 3 | 4 | 5 | 6}`),
      closed: t('closed'),
      allDay: t('presets.allDay'),
    });
    // one line per run of days: days on the left, hours on the right, never broken mid-time
    return (
      <div className="flex items-start gap-3 rounded-xl bg-muted/50 p-3">
        <Clock className="mt-1 size-4.5 shrink-0 text-muted-foreground" />
        <dl className="grid min-w-0 flex-1 grid-cols-[auto_1fr] gap-x-6 gap-y-1 text-body">
          {parts.map((p) => (
            <Fragment key={p.days}>
              <dt className="font-semibold whitespace-nowrap">{p.days}</dt>
              <dd className={cn('tabular-nums', p.closed ? 'text-muted-foreground' : 'font-medium')}>
                {p.hours}
              </dd>
            </Fragment>
          ))}
        </dl>
        <Button type="button" variant="outline" size="sm" onClick={() => setEditing(true)}>
          <Pencil data-icon="inline-start" /> {t('edit')}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="-mx-1 scroll-row flex gap-2 px-1 *:shrink-0">
        <Button type="button" variant="outline" size="sm" onClick={() => preset('same')}>
          {t('presets.same')}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => preset('closedSundays')}>
          {t('presets.closedSundays')}
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={() => preset('allDay')}>
          {t('presets.allDay')}
        </Button>
      </div>

      <ul className="divide-y rounded-xl border">
        {rows.map((row) => {
          const d = first(row);
          const invalid = row.days.some((x) => bad.has(x));
          return (
            // narrow (phones, side panels): the times go under the day instead of squeezing it
            <li key={row.key} className="@container space-y-2 px-3 py-3">
              <div className="flex flex-col gap-2 @min-[26rem]:flex-row @min-[26rem]:items-center @min-[26rem]:gap-3">
                <label className="flex min-w-0 flex-1 items-center gap-3">
                  <Switch
                    checked={!d.isClosed}
                    onCheckedChange={(open) => setRow(row, { isClosed: !open })}
                  />
                  <span className="min-w-0">
                    <span className="block font-semibold whitespace-nowrap">{row.label}</span>
                    <span className="block text-caption text-muted-foreground">
                      {d.isClosed ? t('closed') : t('open')}
                    </span>
                  </span>
                </label>
                {d.isClosed ? null : (
                  <div className="flex items-center gap-2 pl-[3.25rem] *:data-[slot=select-trigger]:flex-1 @min-[26rem]:pl-0 @min-[26rem]:*:data-[slot=select-trigger]:flex-none">
                    <TimePick
                      label={`${row.label} ${t('opens')}`}
                      value={d.opensAt}
                      onChange={(v) => setRow(row, { opensAt: v })}
                    />
                    <span className="text-muted-foreground" aria-hidden>
                      –
                    </span>
                    <TimePick
                      label={`${row.label} ${t('closes')}`}
                      value={d.closesAt}
                      invalid={invalid}
                      onChange={(v) => setRow(row, { closesAt: v })}
                    />
                  </div>
                )}
              </div>
              {invalid ? (
                <p className="text-caption font-semibold text-destructive-soft-foreground">
                  {t('closesAfter')}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>

      <button
        type="button"
        className="text-caption font-semibold text-link hover:underline"
        onClick={() => {
          if (perDay) {
            // back to Mon–Fri as one row: they take Monday's hours
            const mon = days.find((x) => x.dayOfWeek === 1)!;
            setDays((ds) =>
              ds.map((x) =>
                (WEEKDAYS as readonly number[]).includes(x.dayOfWeek)
                  ? { ...mon, dayOfWeek: x.dayOfWeek }
                  : x,
              ),
            );
          }
          setPerDay(!perDay);
        }}
      >
        {perDay ? t('groupWeekdays') : t('eachDay')}
      </button>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {configured ? (
          <Button type="button" variant="outline" onClick={cancel}>
            {t('cancel')}
          </Button>
        ) : null}
        <Button type="button" loading={saving} disabled={bad.size > 0} onClick={save}>
          {t('save')}
        </Button>
      </div>
    </div>
  );
}

/** A time in 30-minute steps (plus 23:59); an odd time saved earlier stays selectable. */
function TimePick({
  label,
  value,
  invalid,
  onChange,
}: {
  label: string;
  value: string;
  invalid?: boolean;
  onChange: (v: string) => void;
}) {
  const options = TIME_STEPS.includes(value) ? TIME_STEPS : [...TIME_STEPS, value].sort();
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger
        aria-label={label}
        aria-invalid={invalid || undefined}
        className={cn('w-[6.5rem] tabular-nums', invalid && 'border-destructive')}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="max-h-72">
        {options.map((o) => (
          <SelectItem key={o} value={o} className="tabular-nums">
            {o}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
