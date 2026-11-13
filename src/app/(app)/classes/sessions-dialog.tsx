'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan, useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { useCreateSessions } from '@/features/classes/queries';
import { useStaff } from '@/features/staff/queries';
import { applyServerErrors } from '@/lib/forms';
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

/** Plan one session of a class, or the same time every week until a date. */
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
      date: today,
      startTime: '18:00',
      trainerId: null,
      branchId: gymClass.branchId,
      notes: '',
    },
  });
  const [date, repeat] = useWatch({ control, name: ['date', 'repeat'] });
  const repeating = !!repeat;
  const count = repeat ? countRepeats(date, repeat.until, repeat.weekdays) : 1;

  const submit = handleSubmit(async (values) => {
    try {
      const r = await create.mutateAsync(values);
      toast.success(t('created', { count: r.created, name: gymClass.name }));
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
        className="-mx-1 max-h-[65dvh] overflow-x-hidden overflow-y-auto px-1 pb-1"
      >
        <FieldGroup>
          <div className="grid grid-cols-2 gap-4">
            <Field data-invalid={!!errors.date}>
              <FieldLabel htmlFor="s-date">{repeating ? t('firstDate') : t('date')}</FieldLabel>
              <Input id="s-date" type="date" min={today} {...register('date')} />
              <FieldError errors={[errors.date]} />
            </Field>
            <Field data-invalid={!!errors.startTime}>
              <FieldLabel htmlFor="s-time">{t('startTime')}</FieldLabel>
              <Input id="s-time" type="time" step={300} {...register('startTime')} />
              <FieldError errors={[errors.startTime]} />
            </Field>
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

          <label className="flex items-center gap-3 font-semibold">
            <Switch
              checked={repeating}
              onCheckedChange={(on) =>
                setValue(
                  'repeat',
                  on
                    ? { weekdays: [isoWeekday(date || today)], until: addDays(date || today, 27) }
                    : undefined,
                  { shouldValidate: false },
                )
              }
            />
            {t('repeat')}
          </label>

          {repeat ? (
            <div className="space-y-4 rounded-xl bg-muted/50 p-3">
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
                <Input id="s-until" type="date" min={date} {...register('repeat.until')} />
                {count > MAX_SESSIONS || count === 0 ? (
                  <p className="flex items-center gap-1.5 text-caption font-semibold text-destructive-soft-foreground">
                    <TriangleAlert className="size-3.5 shrink-0" />
                    {count > MAX_SESSIONS ? t('tooMany', { max: MAX_SESSIONS }) : t('willCreate', { count })}
                  </p>
                ) : (
                  <FieldDescription>{t('willCreate', { count })}</FieldDescription>
                )}
                <FieldError errors={[errors.repeat?.until]} />
              </Field>
            </div>
          ) : null}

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
