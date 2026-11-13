'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Copy, MessageCircle } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { useInviteStaff } from '@/features/staff/queries';
import { applyServerErrors } from '@/lib/forms';
import { ASSIGNABLE_ROLES, type InvitationCreated, inviteStaffSchema } from '@/shared';
import { formatDate } from '@/lib/format';
import { HelpTip } from '@/components/help-tip';

type FormIn = z.input<typeof inviteStaffSchema>;
type FormOut = z.output<typeof inviteStaffSchema>;

/** Create an invitation, then show its link once (emails aren't sent yet). */
export function InviteDialog({ trigger }: { trigger: React.ReactNode }) {
  const t = useTranslations('staff.inviteForm');
  const th = useTranslations('help');
  const ts = useTranslations('staff');
  const tr = useTranslations('roles');
  const tc = useTranslations('common');
  const gym = useMe().data?.tenant?.name ?? '';
  const { data: branches } = useBranches();
  const invite = useInviteStaff();
  const [open, setOpen] = useState(false);
  const [created, setCreated] = useState<InvitationCreated | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(inviteStaffSchema),
    defaultValues: { email: '', role: 'RECEPTIONIST', branchId: null },
  });

  const role = useWatch({ control, name: 'role' });
  const needsBranch = role === 'RECEPTIONIST' && (branches?.length ?? 0) > 1;

  const submit = handleSubmit(async (values) => {
    if (needsBranch && !values.branchId) {
      setError('branchId', { message: ts('receptionistBranch') });
      return;
    }
    try {
      setCreated(await invite.mutateAsync(values));
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  const copy = async (url: string) => {
    await navigator.clipboard.writeText(url);
    toast.success(t('copied'));
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setCreated(null);
          reset({ email: '', role: 'RECEPTIONIST', branchId: null });
        }
      }}
      trigger={trigger}
      title={created ? (created.emailSent ? t('sentTitle') : t('createdTitle')) : t('title')}
      description={
        created
          ? created.emailSent
            ? t('sentBody', { email: created.email, date: formatDate(created.expiresAt) })
            : t('createdBody', { email: created.email })
          : t('body', { gym })
      }
      footer={
        created ? (
          <ResponsiveDialogClose>
            <Button>{t('done')}</Button>
          </ResponsiveDialogClose>
        ) : (
          <>
            <ResponsiveDialogClose>
              <Button variant="outline">{tc('cancel')}</Button>
            </ResponsiveDialogClose>
            <Button loading={isSubmitting} onClick={() => void submit()}>
              {t('submit')}
            </Button>
          </>
        )
      }
    >
      {created ? (
        <div className="space-y-3">
          {created.emailSent ? (
            <p className="text-caption text-muted-foreground">{t('sentFallback')}</p>
          ) : (
            <Input
              readOnly
              value={created.inviteUrl}
              onFocus={(e) => e.target.select()}
              className="font-mono text-xs"
            />
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => void copy(created.inviteUrl)}>
              <Copy data-icon="inline-start" /> {t('copy')}
            </Button>
            <Button asChild variant="outline">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(t('whatsappText', { gym, url: created.inviteUrl }))}`}
                target="_blank"
                rel="noreferrer"
              >
                <MessageCircle data-icon="inline-start" /> {t('whatsapp')}
              </a>
            </Button>
          </div>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <FieldGroup>
            <Field data-invalid={!!errors.email}>
              <FieldLabel htmlFor="inv-email">{t('email')}</FieldLabel>
              <Input id="inv-email" type="email" inputMode="email" autoFocus {...register('email')} />
              <FieldError errors={[errors.email]} />
            </Field>
            <Controller
              control={control}
              name="role"
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="inv-role" className="flex items-center gap-1">
                    {t('role')} <HelpTip>{th('staff.roles')}</HelpTip>
                  </FieldLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <SelectTrigger id="inv-role" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ASSIGNABLE_ROLES.map((r) => (
                        <SelectItem key={r} value={r}>
                          {tr(r)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FieldDescription>{ts(`roleHints.${field.value}`)}</FieldDescription>
                </Field>
              )}
            />
            {branches && branches.length > 1 ? (
              <Controller
                control={control}
                name="branchId"
                render={({ field }) => (
                  <Field data-invalid={!!errors.branchId}>
                    <FieldLabel htmlFor="inv-branch" className="flex items-center gap-1">
                      {t('branch')}
                    </FieldLabel>
                    <Select
                      value={field.value ?? (role === 'RECEPTIONIST' ? '' : 'all')}
                      onValueChange={(v) => field.onChange(v === 'all' ? null : v)}
                    >
                      <SelectTrigger id="inv-branch" className="w-full">
                        <SelectValue placeholder={ts('chooseBranch')} />
                      </SelectTrigger>
                      <SelectContent>
                        {role === 'RECEPTIONIST' ? null : (
                          <SelectItem value="all">{ts('allBranches')}</SelectItem>
                        )}
                        {branches.map((b) => (
                          <SelectItem key={b.id} value={b.id}>
                            {b.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {role === 'RECEPTIONIST' ? (
                      <FieldDescription>{ts('receptionistBranch')}</FieldDescription>
                    ) : null}
                    <FieldError errors={[errors.branchId]} />
                  </Field>
                )}
              />
            ) : null}
            <FormError message={errors.root?.server?.message} />
          </FieldGroup>
        </form>
      )}
    </ResponsiveDialog>
  );
}
