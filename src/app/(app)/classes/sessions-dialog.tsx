'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronLeft, ChevronRight, Plus, TriangleAlert, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { MonthGrid, monthTitle, shiftMonth } from '@/components/calendar/month-grid';
import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan, useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { useCreateSessions } from '@/features/classes/queries';
import { useStaff } from '@/features/staff/queries';
import { applyServerErrors } from '@/lib/forms';
import { cn } from '@/lib/utils';
import { type GymClass, addDays, createClassSessionsSchema, todayInTimezone } from '@/shared';

type FormIn = z.input<typeof createClassSessionsSchema>;
type FormOut = z.output<typeof createClassSessionsSchema>;

export const WEEKDAYS = [1, 2, 3, 4, 5, 6, 7] as const;
const MAX_SESSIONS = 100;

/** ISO weekday (1 = Monday … 7 = Sunday) of a calendar date. */
export function isoWeekday(date: string) {
  const d = new Date(`${date}T12:00:00Z`).getUTCDay();
  return d === 0 ? 7 : d;
}

/** How many sessions a weekly repeat makes (the backend refuses more than 100). */
function countRepeats(from: string, until: string, weekdays: number[]) {
  if (!from || !until || until < from || !weekdays.length) return 0;
  let n = 0;
  for (let d = from; d <= until && n <= MAX_SESSIONS; d = addDays(d, 1))
    if (weekdays.includes(isoWeekday(d))) n++;
  return n;
}

const numberOrUndefined = (v: unknown) => (v === '' || v === null || v === undefined ? undefined : Number(v));

type DaysMode = 'pick' | 'weekly';

/**
 * Plan sessions of a class: hand-picked days on a small calendar, or every week on some weekdays
 * until a date; one or more start times each day. Days × times = the sessions created (at most
 * 100); ones already on the timetable are skipped.
 */
export function SessionsDialog({ gymClass, onClose }: { gymClass: GymClass; onClose: () => void }) {
  const t = useTranslations('classes.sessionsForm');
  const tw = useTranslations('classes.weekdays');
  const tc = useTranslations('common');
  const { data: me } = useMe();
  const today = todayInTimezone(me?.tenant?.timezone ?? 'Africa/Kigali');
  const canSeeStaff = useCan('staff.manage');
  const { data: staff } = useStaff(canSeeStaff);
  const trainers = (staff?.staff ?? []).filter((s) => s.status === 'ACTIVE');
  const { data: branches = [] } = useBranches();
  const create = useCreateSessions(gymClass.id);

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(createClassSessionsSchema),
    defaultValues: {
      dates: [today],
      startTimes: ['18:00'],
      trainerId: null,
      branchId: gymClass.branchId,
      notes: '',
    },
  });
  const [mode, setMode] = useState<DaysMode>('pick');
  const [date, repeat, dates, startTimes] = useWatch({
    control,
    name: ['date', 'repeat', 'dates', 'startTimes'],
  });
  const times = startTimes ?? [];
  const days =
    mode === 'pick'
      ? (dates?.length ?? 0)
      : repeat
        ? countRepeats(date ?? '', repeat.until, repeat.weekdays)
        : 0;
  const count = days * times.length;

  const switchMode = (next: DaysMode) => {
    setMode(next);
    if (next === 'pick') {
      setValue('date', undefined);
      setValue('repeat', undefined);
      setValue('dates', [today]);
    } else {
      setValue('dates', undefined);
      setValue('date', today);
      setValue('repeat', { weekdays: [isoWeekday(today)], until: addDays(today, 27) });
    }
  };

  const submit = handleSubmit(async (values) => {
    try {
      const r = await create.mutateAsync(values);
      toast.success(
        r.skipped
          ? t('createdSkipped', { count: r.created, skipped: r.skipped, name: gymClass.name })
          : t('created', { count: r.created, name: gymClass.name }),
      );
      onClose();
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('title', { name: gymClass.name })}
      description={t('subtitle', {
        duration: gymClass.defaultDurationMinutes,
        capacity: gymClass.defaultCapacity ?? 0,
      })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            loading={isSubmitting}
            disabled={count === 0 || count > MAX_SESSIONS}
            onClick={() => void submit()}
          >
            {t('submit', { count })}
          </Button>
        </>
      }
    >
      <form
        onSubmit={submit}
        noValidate
        className="-mx-1 overflow-x-hidden px-1 pb-1 md:max-h-[65dvh] md:overflow-y-auto"
      >
        <FieldGroup>
          <div className="grid grid-cols-2 gap-4">
            <Field data-invalid={!!errors.durationMinutes}>
              <FieldLabel htmlFor="s-duration">{t('duration')}</FieldLabel>
              <Input
                id="s-duration"
                type="number"
                inputMode="numeric"
                min={5}
                step={5}
                placeholder={String(gymClass.defaultDurationMinutes)}
                {...register('durationMinutes', { setValueAs: numberOrUndefined })}
              />
              <FieldError errors={[errors.durationMinutes]} />
            </Field>
            <Field data-invalid={!!errors.capacity}>
              <FieldLabel htmlFor="s-capacity">{t('capacity')}</FieldLabel>
              <Input
                id="s-capacity"
                type="number"
                inputMode="numeric"
                min={1}
                placeholder={gymClass.defaultCapacity ? String(gymClass.defaultCapacity) : t('noLimit')}
                {...register('capacity', { setValueAs: numberOrUndefined })}
              />
              <FieldError errors={[errors.capacity]} />
            </Field>
          </div>

          {canSeeStaff ? (
            <Controller
              control={control}
              name="trainerId"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="s-trainer">{t('trainer')}</FieldLabel>
                  <Select
                    value={field.value ?? 'none'}
                    onValueChange={(v) => field.onChange(v === 'none' ? null : v)}
                  >
                    <SelectTrigger id="s-trainer" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t('noTrainer')}</SelectItem>
                      {trainers.map((s) => (
                        <SelectItem key={s.id} value={s.id}>
                          {s.fullName}
                          {s.jobTitle ? ` · ${s.jobTitle}` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
          ) : null}

          {branches.length > 1 ? (
            <Controller
              control={control}
              name="branchId"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="s-branch">{t('branch')}</FieldLabel>
                  <Select
                    value={field.value ?? 'any'}
                    onValueChange={(v) => field.onChange(v === 'any' ? null : v)}
                  >
                    <SelectTrigger id="s-branch" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="any">{t('anyBranch')}</SelectItem>
                      {branches.map((b) => (
                        <SelectItem key={b.id} value={b.id}>
                          {b.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
          ) : null}

          <Field>
            <FieldLabel>{t('days')}</FieldLabel>
            <ToggleGroup
              type="single"
              variant="outline"
              value={mode}
              onValueChange={(v) => v && switchMode(v as DaysMode)}
            >
              <ToggleGroupItem value="pick" className="px-3">
                {t('pickDays')}
              </ToggleGroupItem>
              <ToggleGroupItem value="weekly" className="px-3">
                {t('everyWeek')}
              </ToggleGroupItem>
            </ToggleGroup>
          </Field>

          {mode === 'pick' ? (
            <Controller
              control={control}
              name="dates"
              render={({ field }) => (
                <Field data-invalid={!!errors.dates || !!errors.date}>
                  <DayPicker today={today} value={field.value ?? []} onChange={field.onChange} />
                  <FieldError errors={[errors.dates, errors.date]} />
                </Field>
              )}
            />
          ) : repeat ? (
            <div className="space-y-4 rounded-xl bg-muted/50 p-3">
              <Field data-invalid={!!errors.date}>
                <FieldLabel htmlFor="s-date">{t('firstDate')}</FieldLabel>
                <Input id="s-date" type="date" min={today} className="w-44" {...register('date')} />
                <FieldError errors={[errors.date]} />
              </Field>
              <Controller
                control={control}
                name="repeat.weekdays"
                render={({ field }) => (
                  <Field data-invalid={!!errors.repeat?.weekdays}>
                    <FieldLabel>{t('weekdays')}</FieldLabel>
                    <ToggleGroup
                      type="multiple"
                      variant="outline"
                      className="flex-wrap"
                      value={(field.value ?? []).map(String)}
                      onValueChange={(v) => field.onChange(v.map(Number))}
                    >
                      {WEEKDAYS.map((d) => (
                        <ToggleGroupItem
                          key={d}
                          value={String(d)}
                          className="px-3"
                          aria-label={tw(`long.${d}`)}
                        >
                          {tw(`short.${d}`)}
                        </ToggleGroupItem>
                      ))}
                    </ToggleGroup>
                    <FieldError errors={[errors.repeat?.weekdays]} />
                  </Field>
                )}
              />
              <Field data-invalid={!!errors.repeat?.until}>
                <FieldLabel htmlFor="s-until">{t('until')}</FieldLabel>
                <Input id="s-until" type="date" min={date} className="w-44" {...register('repeat.until')} />
                <FieldError errors={[errors.repeat?.until]} />
              </Field>
            </div>
          ) : null}

          <Controller
            control={control}
            name="startTimes"
            render={({ field }) => (
              <Field data-invalid={!!errors.startTimes || !!errors.startTime}>
                <FieldLabel>{t('times')}</FieldLabel>
                <TimeChips value={field.value ?? []} onChange={field.onChange} />
                <FieldError errors={[errors.startTimes, errors.startTime]} />
              </Field>
            )}
          />

          <p
            className={cn(
              'flex items-center gap-1.5 text-body font-semibold',
              (count === 0 || count > MAX_SESSIONS) && 'text-destructive-soft-foreground',
            )}
          >
            {count === 0 || count > MAX_SESSIONS ? <TriangleAlert className="size-4 shrink-0" /> : null}
            {count > MAX_SESSIONS ? t('tooMany', { max: MAX_SESSIONS }) : t('willCreate', { count })}
          </p>

          <Field>
            <FieldLabel htmlFor="s-notes">{t('notes')}</FieldLabel>
            <Textarea id="s-notes" rows={2} {...register('notes')} />
          </Field>
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}

/** Tap days on a small month calendar to add or remove them (today onwards). */
function DayPicker({
  today,
  value,
  onChange,
}: {
  today: string;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const t = useTranslations('classes.sessionsForm');
  const [month, setMonth] = useState(today.slice(0, 7));
  const picked = new Set(value);
  return (
    <div className="space-y-2 rounded-xl p-3 ring-1 ring-border">
      <div className="flex items-center justify-between">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('prevMonth')}
          disabled={month <= today.slice(0, 7)}
          onClick={() => setMonth(shiftMonth(month, -1))}
        >
          <ChevronLeft />
        </Button>
        <span className="font-semibold">{monthTitle(month)}</span>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={t('nextMonth')}
          onClick={() => setMonth(shiftMonth(month, 1))}
        >
          <ChevronRight />
        </Button>
      </div>
      <MonthGrid
        month={month}
        renderDay={(d) => {
          const on = picked.has(d);
          const past = d < today;
          return (
            <button
              type="button"
              disabled={past}
              aria-pressed={on}
              onClick={() => onChange(on ? value.filter((x) => x !== d) : [...value, d].sort())}
              className={cn(
                'grid aspect-square w-full place-items-center rounded-lg text-caption tabular-nums transition-colors',
                on ? 'bg-primary font-bold text-primary-foreground' : 'hover:bg-muted',
                d === today && !on && 'ring-1 ring-primary',
                past && 'opacity-30',
              )}
            >
              {Number(d.slice(8))}
            </button>
          );
        }}
      />
      <p className="text-caption text-muted-foreground">{t('daysPicked', { count: value.length })}</p>
    </div>
  );
}

/** Start times as chips; "+ Add time" adds another (up to 6). */
function TimeChips({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const t = useTranslations('classes.sessionsForm');
  const [draft, setDraft] = useState('');
  const add = () => {
    if (/^\d{2}:\d{2}$/.test(draft) && !value.includes(draft)) onChange([...value, draft].sort());
    setDraft('');
  };
  return (
    <div className="flex flex-wrap items-center gap-2">
      {value.map((time) => (
        <span
          key={time}
          className="inline-flex h-8 items-center gap-1 rounded-full bg-accent pr-1 pl-3 font-semibold tabular-nums"
        >
          {time}
          <button
            type="button"
            aria-label={t('removeTime', { time })}
            className="grid size-6 place-items-center rounded-full hover:bg-background"
            onClick={() => onChange(value.filter((x) => x !== time))}
          >
            <X className="size-3.5" />
          </button>
        </span>
      ))}
      {value.length < 6 ? (
        <span className="inline-flex items-center gap-1">
          <Input
            type="time"
            step={300}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                add();
              }
            }}
            className="h-8 w-28"
            aria-label={t('newTime')}
          />
          <Button type="button" size="sm" variant="outline" disabled={!draft} onClick={add}>
            <Plus data-icon="inline-start" /> {t('addTime')}
          </Button>
        </span>
      ) : null}
    </div>
  );
}
