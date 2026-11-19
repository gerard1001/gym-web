'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCan } from '@/features/auth/queries';
import { useSessionMutations } from '@/features/classes/queries';
import { useStaff } from '@/features/staff/queries';
import { applyServerErrors } from '@/lib/forms';
import { type ClassSessionDetail, updateClassSessionSchema } from '@/shared';

import { clock } from '../../timetable';

type FormIn = z.input<typeof updateClassSessionSchema>;
type FormOut = z.output<typeof updateClassSessionSchema>;

const numberOrNull = (v: unknown) => (v === '' || v === null || v === undefined ? null : Number(v));

export function EditSessionDialog({
  session: s,
  onClose,
}: {
  session: ClassSessionDetail;
  onClose: () => void;
}) {
  const t = useTranslations('classes.sessionsForm');
  const tc = useTranslations('common');
  const canSeeStaff = useCan('staff.manage');
  const { data: staff } = useStaff(canSeeStaff);
  const trainers = (staff?.staff ?? []).filter((m) => m.status === 'ACTIVE' || m.id === s.trainer?.id);
  const { update } = useSessionMutations(s.id);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(updateClassSessionSchema),
    defaultValues: {
      date: s.date,
      startTime: clock(s.startsAt),
      durationMinutes: s.durationMinutes,
      capacity: s.capacity,
      trainerId: s.trainer?.id ?? null,
      notes: s.notes ?? '',
    },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await update.mutateAsync(values);
      toast.success(t('updated'));
      onClose();
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('editTitle', { name: s.class.name })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button loading={isSubmitting} onClick={() => void submit()}>
            {tc('save')}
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
            <Field data-invalid={!!errors.date}>
              <FieldLabel htmlFor="e-date">{t('date')}</FieldLabel>
              <Input id="e-date" type="date" {...register('date')} />
              <FieldError errors={[errors.date]} />
            </Field>
            <Field data-invalid={!!errors.startTime}>
              <FieldLabel htmlFor="e-time">{t('startTime')}</FieldLabel>
              <Input id="e-time" type="time" step={300} {...register('startTime')} />
              <FieldError errors={[errors.startTime]} />
            </Field>
            <Field data-invalid={!!errors.durationMinutes}>
              <FieldLabel htmlFor="e-duration">{t('duration')}</FieldLabel>
              <Input
                id="e-duration"
                type="number"
                inputMode="numeric"
                min={5}
                step={5}
                {...register('durationMinutes', { valueAsNumber: true })}
              />
              <FieldError errors={[errors.durationMinutes]} />
            </Field>
            <Field data-invalid={!!errors.capacity}>
              <FieldLabel htmlFor="e-capacity">{t('capacity')}</FieldLabel>
              <Input
                id="e-capacity"
                type="number"
                inputMode="numeric"
                min={1}
                placeholder={t('noLimit')}
                {...register('capacity', { setValueAs: numberOrNull })}
              />
              <FieldDescription>{t('capacityEditHint')}</FieldDescription>
              <FieldError errors={[errors.capacity]} />
            </Field>
          </div>
          {canSeeStaff ? (
            <Controller
              control={control}
              name="trainerId"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="e-trainer">{t('trainer')}</FieldLabel>
                  <Select
                    value={field.value ?? 'none'}
                    onValueChange={(v) => field.onChange(v === 'none' ? null : v)}
                  >
                    <SelectTrigger id="e-trainer" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t('noTrainer')}</SelectItem>
                      {trainers.map((m) => (
                        <SelectItem key={m.id} value={m.id}>
                          {m.fullName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
          ) : null}
          <Field>
            <FieldLabel htmlFor="e-notes">{t('notes')}</FieldLabel>
            <Textarea id="e-notes" rows={2} {...register('notes')} />
          </Field>
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}
