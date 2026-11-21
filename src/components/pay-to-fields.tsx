'use client';

import { Landmark, Smartphone } from 'lucide-react';
import { useTranslations } from 'next-intl';
import type { FieldError as RHFFieldError, UseFormRegisterReturn } from 'react-hook-form';

import { PhoneInput } from '@/components/phone-input';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

export const PAY_TO_FIELDS = [
  'momoPayCode',
  'momoPayCodeName',
  'momoNumber',
  'momoName',
  'airtelNumber',
  'airtelName',
  'bankName',
  'bankAccount',
  'bankAccountName',
  'note',
] as const;
export type PayToField = (typeof PAY_TO_FIELDS)[number];

/**
 * Where to send money, in sections: MTN MoMo (pay code + merchant name, number + its name),
 * Airtel Money, bank, and a note. Used by a gym (members pay the gym) and by platform admins
 * (gyms pay GymPin); each form passes its own `register` for the field names.
 */
export function PayToFields({
  register,
  error,
  audience,
  idPrefix,
}: {
  register: (name: PayToField) => UseFormRegisterReturn;
  error?: (name: PayToField) => RHFFieldError | undefined;
  /** Who reads the note: members (gym settings) or gyms (GymPin billing). */
  audience: 'members' | 'gyms';
  idPrefix: string;
}) {
  const t = useTranslations('payToForm');
  const id = (name: string) => `${idPrefix}-${name}`;
  const field = (name: Exclude<PayToField, 'note'>, control: React.ReactNode, hint?: string) => (
    <Field data-invalid={!!error?.(name)}>
      <FieldLabel htmlFor={id(name)}>{t(`${name}.label`)}</FieldLabel>
      {control}
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      <FieldError errors={[error?.(name)]} />
    </Field>
  );

  return (
    <div className="space-y-6">
      <Section icon={<Smartphone />} title={t('momo')} hint={t('momoHint')}>
        {field(
          'momoPayCode',
          <Input
            id={id('momoPayCode')}
            inputMode="numeric"
            placeholder="123456"
            {...register('momoPayCode')}
          />,
          t('momoPayCode.hint'),
        )}
        {field(
          'momoPayCodeName',
          <Input
            id={id('momoPayCodeName')}
            placeholder={t('momoPayCodeName.placeholder')}
            {...register('momoPayCodeName')}
          />,
          t('momoPayCodeName.hint'),
        )}
        {field('momoNumber', <PhoneInput id={id('momoNumber')} {...register('momoNumber')} />)}
        {field(
          'momoName',
          <Input id={id('momoName')} placeholder={t('momoName.placeholder')} {...register('momoName')} />,
        )}
      </Section>

      <Section icon={<Smartphone />} title={t('airtel')}>
        {field(
          'airtelNumber',
          <PhoneInput id={id('airtelNumber')} placeholder="734 123 456" {...register('airtelNumber')} />,
        )}
        {field(
          'airtelName',
          <Input
            id={id('airtelName')}
            placeholder={t('airtelName.placeholder')}
            {...register('airtelName')}
          />,
        )}
      </Section>

      <Section icon={<Landmark />} title={t('bank')}>
        {field(
          'bankName',
          <Input id={id('bankName')} placeholder={t('bankName.placeholder')} {...register('bankName')} />,
        )}
        {field(
          'bankAccount',
          <Input
            id={id('bankAccount')}
            inputMode="numeric"
            placeholder={t('bankAccount.placeholder')}
            {...register('bankAccount')}
          />,
        )}
        <div className="sm:col-span-2">
          {field(
            'bankAccountName',
            <Input
              id={id('bankAccountName')}
              placeholder={t('bankAccountName.placeholder')}
              {...register('bankAccountName')}
            />,
          )}
        </div>
      </Section>

      <Field data-invalid={!!error?.('note')}>
        <FieldLabel htmlFor={id('note')}>{t(`note.${audience}`)}</FieldLabel>
        <Textarea
          id={id('note')}
          rows={2}
          placeholder={t(`notePlaceholder.${audience}`)}
          {...register('note')}
        />
        <FieldError errors={[error?.('note')]} />
      </Field>
    </div>
  );
}

function Section({
  icon,
  title,
  hint,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <fieldset className="space-y-3 rounded-2xl p-4 ring-1 ring-border compact:rounded-none compact:border-t compact:px-0 compact:pt-5 compact:pb-0 compact:ring-0">
      <legend className="sr-only">{title}</legend>
      <div>
        <p
          className="flex items-center gap-2 font-semibold [&_svg]:size-4 [&_svg]:text-muted-foreground"
          aria-hidden
        >
          {icon}
          {title}
        </p>
        {hint ? <p className="text-caption text-muted-foreground">{hint}</p> : null}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}
