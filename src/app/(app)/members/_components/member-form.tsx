'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronDown, TriangleAlert } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { LanguageSelect } from '@/components/language-select';
import { PhoneInput } from '@/components/phone-input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useCheckDuplicate } from '@/features/members/queries';
import { isApiError } from '@/lib/api/errors';
import { formatPhone } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import { cn } from '@/lib/utils';
import { type DuplicateMember, GENDERS, createMemberSchema, normalizePhone } from '@/shared';

export type MemberFormIn = z.input<typeof createMemberSchema>;
export type MemberFormOut = z.output<typeof createMemberSchema>;

/**
 * Create and edit a member. Checks the phone number for duplicates as soon as it's typed,
 * because a shared family phone is common: staff confirm it's a different person.
 */
export function MemberForm({
  defaultValues,
  memberId,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  defaultValues?: Partial<MemberFormIn>;
  /**
   * Editing this member: excluded from the duplicate check, and only the fields that were
   * changed are submitted, so fields this person can't see (e.g. private notes) are never wiped.
   */
  memberId?: string;
  submitLabel: string;
  onSubmit: (values: Partial<MemberFormOut>) => Promise<void>;
  onCancel: () => void;
}) {
  const t = useTranslations('memberForm');
  const tc = useTranslations('common');
  const [showMore, setShowMore] = useState(!!memberId);
  const [duplicates, setDuplicates] = useState<DuplicateMember[]>([]);
  const check = useCheckDuplicate();

  const {
    register,
    control,
    handleSubmit,
    setError,
    clearErrors,
    setValue,
    formState: { errors, isSubmitting, dirtyFields },
  } = useForm<MemberFormIn, unknown, MemberFormOut>({
    resolver: zodResolver(createMemberSchema),
    defaultValues: {
      fullName: '',
      phone: '',
      email: '',
      gender: null,
      dateOfBirth: '',
      address: '',
      emergencyContactName: '',
      emergencyContactPhone: '',
      registrationDate: '',
      notes: '',
      language: null,
      confirmDuplicate: false,
      ...defaultValues,
    },
  });
  const confirmed = useWatch({ control, name: 'confirmDuplicate' });

  const checkPhone = async (phone: string) => {
    setDuplicates([]);
    setValue('confirmDuplicate', false);
    if (!normalizePhone(phone)) return;
    try {
      const { duplicates } = await check.mutateAsync({ phone, excludeId: memberId });
      setDuplicates(duplicates);
    } catch {
      // the server checks again on save; a failed pre-check shouldn't block typing
    }
  };

  const submit = handleSubmit(async (values) => {
    if (duplicates.length && !values.confirmDuplicate) {
      setError('confirmDuplicate', { message: t('duplicateConfirmRequired') });
      return;
    }
    const changed = memberId
      ? (Object.fromEntries(
          Object.entries(values).filter(
            ([key]) => dirtyFields[key as keyof MemberFormIn] || key === 'confirmDuplicate',
          ),
        ) as Partial<MemberFormOut>)
      : values;
    try {
      await onSubmit(changed);
    } catch (err) {
      if (isApiError(err) && err.code === 'POSSIBLE_DUPLICATE') {
        setDuplicates((err.data.duplicates as DuplicateMember[] | undefined) ?? []);
        setError('confirmDuplicate', { message: t('duplicateConfirmRequired') });
        return;
      }
      applyServerErrors(err, setError);
    }
  });

  return (
    <Card>
      <CardContent>
        <form onSubmit={submit} noValidate>
          <FieldGroup>
            <FieldSet>
              <FieldLegend>{t('basics')}</FieldLegend>
              <FieldGroup className="grid gap-5 sm:grid-cols-2">
                <Field data-invalid={!!errors.fullName} className="sm:col-span-2">
                  <FieldLabel htmlFor="fullName">{tc('fullName')} *</FieldLabel>
                  <Input
                    id="fullName"
                    autoComplete="off"
                    autoFocus={!memberId}
                    aria-invalid={!!errors.fullName}
                    {...register('fullName')}
                  />
                  <FieldError errors={[errors.fullName]} />
                </Field>
                <Field data-invalid={!!errors.phone}>
                  <FieldLabel htmlFor="phone">{tc('phone')} *</FieldLabel>
                  <PhoneInput
                    id="phone"
                    autoComplete="off"
                    aria-invalid={!!errors.phone}
                    {...register('phone', { onBlur: (e) => void checkPhone(e.target.value) })}
                  />
                  <FieldError errors={[errors.phone]} />
                </Field>
                <Field data-invalid={!!errors.email}>
                  <FieldLabel htmlFor="email">
                    {tc('email')}{' '}
                    <span className="font-normal text-muted-foreground">({tc('optional')})</span>
                  </FieldLabel>
                  <Input
                    id="email"
                    type="email"
                    inputMode="email"
                    aria-invalid={!!errors.email}
                    {...register('email')}
                  />
                  <FieldError errors={[errors.email]} />
                </Field>
              </FieldGroup>
            </FieldSet>

            {duplicates.length ? (
              <Alert variant="warning">
                <TriangleAlert />
                <AlertTitle>{t('duplicateTitle')}</AlertTitle>
                <AlertDescription className="space-y-3">
                  <p>{t('duplicateBody')}</p>
                  <ul className="space-y-1">
                    {duplicates.map((d) => (
                      <li key={d.id}>
                        <Link href={`/members/${d.id}`} target="_blank" className="font-bold underline">
                          {d.fullName}
                        </Link>{' '}
                        <span className="tabular-nums">
                          · {d.memberNumber} · {formatPhone(d.phone)}
                        </span>
                        {d.archivedAt ? ` · ${t('duplicateArchived')}` : null}
                      </li>
                    ))}
                  </ul>
                  <Controller
                    control={control}
                    name="confirmDuplicate"
                    render={({ field }) => (
                      <label className="flex items-start gap-2 font-semibold">
                        <Checkbox
                          checked={!!field.value}
                          onCheckedChange={(v) => {
                            field.onChange(v === true);
                            clearErrors('confirmDuplicate');
                          }}
                          className="mt-0.5 bg-card"
                        />
                        {t('duplicateConfirm')}
                      </label>
                    )}
                  />
                  {errors.confirmDuplicate && !confirmed ? (
                    <p className="font-bold">{errors.confirmDuplicate.message}</p>
                  ) : null}
                </AlertDescription>
              </Alert>
            ) : null}

            <button
              type="button"
              onClick={() => setShowMore((v) => !v)}
              aria-expanded={showMore}
              className="flex items-center gap-2 text-sm font-bold text-link"
            >
              <ChevronDown className={cn('size-4 transition-transform', showMore && 'rotate-180')} />
              {t('more')}
            </button>

            <div className={cn('grid gap-5 sm:grid-cols-2', !showMore && 'hidden')}>
              <Field>
                <FieldLabel htmlFor="gender">{t('gender')}</FieldLabel>
                <Controller
                  control={control}
                  name="gender"
                  render={({ field }) => (
                    <Select
                      value={field.value ?? 'unset'}
                      onValueChange={(v) => field.onChange(v === 'unset' ? null : v)}
                    >
                      <SelectTrigger id="gender" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="unset">{t('genderUnset')}</SelectItem>
                        {GENDERS.map((g) => (
                          <SelectItem key={g} value={g}>
                            {t(`genders.${g}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </Field>
              <Field data-invalid={!!errors.dateOfBirth}>
                <FieldLabel htmlFor="dateOfBirth">{t('dateOfBirth')}</FieldLabel>
                <Input
                  id="dateOfBirth"
                  type="date"
                  aria-invalid={!!errors.dateOfBirth}
                  {...register('dateOfBirth')}
                />
                <FieldError errors={[errors.dateOfBirth]} />
              </Field>
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="address">{t('address')}</FieldLabel>
                <Input id="address" {...register('address')} />
              </Field>
              <Field>
                <FieldLabel htmlFor="emergencyContactName">{t('emergencyName')}</FieldLabel>
                <Input id="emergencyContactName" {...register('emergencyContactName')} />
              </Field>
              <Field data-invalid={!!errors.emergencyContactPhone}>
                <FieldLabel htmlFor="emergencyContactPhone">{t('emergencyPhone')}</FieldLabel>
                <PhoneInput
                  id="emergencyContactPhone"
                  aria-invalid={!!errors.emergencyContactPhone}
                  {...register('emergencyContactPhone')}
                />
                <FieldError errors={[errors.emergencyContactPhone]} />
              </Field>
              <Field>
                <FieldLabel htmlFor="language">{t('language')}</FieldLabel>
                <Controller
                  control={control}
                  name="language"
                  render={({ field }) => (
                    <LanguageSelect
                      id="language"
                      value={field.value ?? null}
                      onChange={field.onChange}
                      unsetLabel={t('languageDefault')}
                    />
                  )}
                />
                <FieldDescription>{t('languageHint')}</FieldDescription>
              </Field>
              {memberId ? null : (
                <Field data-invalid={!!errors.registrationDate}>
                  <FieldLabel htmlFor="registrationDate">{t('registrationDate')}</FieldLabel>
                  <Input id="registrationDate" type="date" {...register('registrationDate')} />
                  <FieldDescription>{t('registrationHint')}</FieldDescription>
                  <FieldError errors={[errors.registrationDate]} />
                </Field>
              )}
              <Field className="sm:col-span-2">
                <FieldLabel htmlFor="notes">{t('notes')}</FieldLabel>
                <Textarea id="notes" rows={3} {...register('notes')} />
                <FieldDescription>{t('notesHint')}</FieldDescription>
              </Field>
            </div>

            <FormError message={errors.root?.server?.message} />

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button type="button" variant="ghost" onClick={onCancel}>
                {tc('cancel')}
              </Button>
              <Button type="submit" loading={isSubmitting}>
                {submitLabel}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
