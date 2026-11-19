'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Check } from 'lucide-react';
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
import { useBranches } from '@/features/branches/queries';
import { useSaveClass } from '@/features/classes/queries';
import { applyServerErrors } from '@/lib/forms';
import { cn } from '@/lib/utils';
import { type GymClass, gymClassSchema } from '@/shared';

type FormIn = z.input<typeof gymClassSchema>;
type FormOut = z.output<typeof gymClassSchema>;

/** Timetable colours a gym can give a class (stored as data on the class, shown as a stripe). */
export const CLASS_COLORS = [
  '#0EA5E9',
  '#14B8A6',
  '#22C55E',
  '#F59E0B',
  '#F97316',
  '#E11D48',
  '#8B5CF6',
  '#64748B',
];

const numberOrNull = (v: unknown) => (v === '' || v === null || v === undefined ? null : Number(v));

export function ClassDialog({ gymClass: c, onClose }: { gymClass?: GymClass; onClose: () => void }) {
  const t = useTranslations('classes.form');
  const tc = useTranslations('common');
  const { data: branches = [] } = useBranches();
  const save = useSaveClass();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(gymClassSchema),
    defaultValues: {
      name: c?.name ?? '',
      description: c?.description ?? '',
      branchId: c?.branchId ?? null,
      defaultCapacity: c?.defaultCapacity ?? null,
      defaultDurationMinutes: c?.defaultDurationMinutes ?? 60,
      color: c?.color ?? CLASS_COLORS[0],
    },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ id: c?.id, body: values });
      toast.success(t('saved', { name: values.name }));
      onClose();
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={c ? t('editTitle', { name: c.name }) : t('createTitle')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button loading={isSubmitting} onClick={() => void submit()}>
            {t('save')}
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
          <Field data-invalid={!!errors.name}>
            <FieldLabel htmlFor="c-name">{t('name')}</FieldLabel>
            <Input id="c-name" placeholder={t('namePlaceholder')} {...register('name')} />
            <FieldError errors={[errors.name]} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={!!errors.defaultDurationMinutes}>
              <FieldLabel htmlFor="c-duration">{t('duration')}</FieldLabel>
              <Input
                id="c-duration"
                type="number"
                inputMode="numeric"
                min={5}
                step={5}
                {...register('defaultDurationMinutes', { valueAsNumber: true })}
              />
              <FieldError errors={[errors.defaultDurationMinutes]} />
            </Field>
            <Field data-invalid={!!errors.defaultCapacity}>
              <FieldLabel htmlFor="c-capacity">{t('capacity')}</FieldLabel>
              <Input
                id="c-capacity"
                type="number"
                inputMode="numeric"
                min={1}
                placeholder={t('noLimit')}
                {...register('defaultCapacity', { setValueAs: numberOrNull })}
              />
              <FieldDescription>{t('capacityHint')}</FieldDescription>
              <FieldError errors={[errors.defaultCapacity]} />
            </Field>
          </div>
          {branches.length > 1 ? (
            <Controller
              control={control}
              name="branchId"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="c-branch">{t('branch')}</FieldLabel>
                  <Select
                    value={field.value ?? 'any'}
                    onValueChange={(v) => field.onChange(v === 'any' ? null : v)}
                  >
                    <SelectTrigger id="c-branch" className="w-full">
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
          <Controller
            control={control}
            name="color"
            render={({ field }) => (
              <Field>
                <FieldLabel>{t('color')}</FieldLabel>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={t('color')}>
                  {CLASS_COLORS.map((hex) => {
                    const on = field.value?.toUpperCase() === hex;
                    return (
                      <button
                        key={hex}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        aria-label={hex}
                        onClick={() => field.onChange(hex)}
                        className={cn(
                          'grid size-8 place-items-center rounded-full text-white ring-offset-2 ring-offset-background',
                          on && 'ring-2 ring-ring',
                        )}
                        style={{ backgroundColor: hex }}
                      >
                        {on ? <Check className="size-4" /> : null}
                      </button>
                    );
                  })}
                </div>
              </Field>
            )}
          />
          <Field>
            <FieldLabel htmlFor="c-desc">{t('description')}</FieldLabel>
            <Textarea
              id="c-desc"
              rows={2}
              placeholder={t('descriptionPlaceholder')}
              {...register('description')}
            />
          </Field>
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}
