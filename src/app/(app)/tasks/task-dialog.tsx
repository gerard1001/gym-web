'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCan, useMe } from '@/features/auth/queries';
import { useEquipmentList } from '@/features/equipment/queries';
import { useStaff } from '@/features/staff/queries';
import { useSaveTask } from '@/features/tasks/queries';
import { applyServerErrors } from '@/lib/forms';
import {
  type MemberRef,
  TASK_PRIORITIES,
  TASK_REPEATS,
  type TaskItem,
  createTaskSchema,
  todayInTimezone,
} from '@/shared';

import { MemberLink } from './member-link';

type FormIn = z.input<typeof createTaskSchema>;
type FormOut = z.output<typeof createTaskSchema>;

const ME = '__me__';
const NOBODY = '__nobody__';

/** New task (optionally linked to a member or a machine), or edit one the viewer may change. */
export function TaskDialog({
  task,
  preset,
  onClose,
}: {
  task?: TaskItem;
  /** Prefill links when opened from a member or equipment page. */
  preset?: { member?: MemberRef; equipmentId?: string };
  onClose: () => void;
}) {
  const t = useTranslations('tasks.form');
  const tp = useTranslations('tasks.priorities');
  const tr = useTranslations('tasks.repeats');
  const tc = useTranslations('common');
  const { data: me } = useMe();
  const today = todayInTimezone(me?.tenant?.timezone ?? 'Africa/Kigali');
  const canManage = useCan('tasks.manage');
  const canSeeStaff = useCan('staff.manage');
  const canSeeEquipment = useCan('equipment.report');
  const { data: staff } = useStaff(canManage && canSeeStaff);
  const { data: equipment } = useEquipmentList({}, canSeeEquipment);
  const save = useSaveTask();
  const [member, setMember] = useState<MemberRef | null>(task?.member ?? preset?.member ?? null);

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(createTaskSchema),
    defaultValues: {
      title: task?.title ?? '',
      description: task?.description ?? '',
      assignedToId: task ? (task.assignedTo?.id ?? null) : undefined,
      priority: task?.priority ?? 'NORMAL',
      dueDate: task?.dueDate ?? '',
      repeat: task?.repeat ?? 'NONE',
      equipmentId: task?.equipment?.id ?? preset?.equipmentId ?? null,
    },
  });
  const dueDate = useWatch({ control, name: 'dueDate' });

  const submit = handleSubmit(async (values) => {
    try {
      const body = { ...values, memberId: member?.id ?? null };
      // without tasks.manage the backend refuses any assignee change; leave it out
      if (!canManage) delete (body as { assignedToId?: unknown }).assignedToId;
      await save.mutateAsync({ id: task?.id, body });
      toast.success(task ? t('updated') : t('created'));
      onClose();
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  const people = (staff?.staff ?? []).filter((s) => s.status === 'ACTIVE');
  const machines = (equipment?.items ?? []).filter((e) => e.status !== 'RETIRED');

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={task ? t('editTitle') : t('createTitle')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button loading={isSubmitting} onClick={() => void submit()}>
            {task ? tc('save') : t('submit')}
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
          <Field data-invalid={!!errors.title}>
            <FieldLabel htmlFor="t-title">{t('title')}</FieldLabel>
            <Input id="t-title" autoFocus placeholder={t('titlePlaceholder')} {...register('title')} />
            <FieldError errors={[errors.title]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="t-desc">{t('description')}</FieldLabel>
            <Textarea id="t-desc" rows={2} {...register('description')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field data-invalid={!!errors.dueDate}>
              <FieldLabel htmlFor="t-due">{t('due')}</FieldLabel>
              <Input id="t-due" type="date" min={task ? undefined : today} {...register('dueDate')} />
              <FieldError errors={[errors.dueDate]} />
            </Field>
            <Controller
              control={control}
              name="priority"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="t-priority">{t('priority')}</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="t-priority" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TASK_PRIORITIES.map((p) => (
                        <SelectItem key={p} value={p}>
                          {tp(p)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
            <Controller
              control={control}
              name="repeat"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="t-repeat">{t('repeat')}</FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange} disabled={!dueDate}>
                    <SelectTrigger id="t-repeat" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TASK_REPEATS.map((r) => (
                        <SelectItem key={r} value={r}>
                          {tr(r)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              )}
            />
          </div>
          {canManage && canSeeStaff ? (
            <Controller
              control={control}
              name="assignedToId"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="t-who">{t('assignee')}</FieldLabel>
                  <Select
                    value={field.value === undefined ? ME : (field.value ?? NOBODY)}
                    onValueChange={(v) => field.onChange(v === ME ? undefined : v === NOBODY ? null : v)}
                  >
                    <SelectTrigger id="t-who" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {!task ? <SelectItem value={ME}>{t('me')}</SelectItem> : null}
                      <SelectItem value={NOBODY}>{t('nobody')}</SelectItem>
                      {people.map((s) => (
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
          <div className="grid gap-4 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="t-member">{t('member')}</FieldLabel>
              <MemberLink id="t-member" value={member} onChange={setMember} />
            </Field>
            {canSeeEquipment && machines.length ? (
              <Controller
                control={control}
                name="equipmentId"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="t-eq">{t('equipment')}</FieldLabel>
                    <Select
                      value={field.value ?? NOBODY}
                      onValueChange={(v) => field.onChange(v === NOBODY ? null : v)}
                    >
                      <SelectTrigger id="t-eq" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value={NOBODY}>{t('noEquipment')}</SelectItem>
                        {machines.map((e) => (
                          <SelectItem key={e.id} value={e.id}>
                            {e.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
            ) : null}
          </div>
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}
