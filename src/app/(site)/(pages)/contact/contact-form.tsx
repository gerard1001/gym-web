'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CircleCheck } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { Controller, useForm } from 'react-hook-form';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { PhoneInput } from '@/components/phone-input';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useSendContact } from '@/features/public/queries';
import { applyServerErrors } from '@/lib/forms';
import { CONTACT_TOPICS, contactSchema } from '@/shared';

type FormIn = z.input<typeof contactSchema>;
type FormOut = z.output<typeof contactSchema>;

/** A message to the GymPin team (`?topic=GYM_SIGNUP` preselects the topic). */
export function ContactForm() {
  const t = useTranslations('site.contact');
  const [topic] = useQueryState('topic', parseAsStringLiteral(CONTACT_TOPICS).withDefault('GENERAL'));
  const send = useSendContact();
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: '', email: '', phone: '', gymName: '', topic, message: '' },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await send.mutateAsync(values);
      reset();
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <>
      <div className="space-y-2">
        <h1 className="text-h1">{t('title')}</h1>
        <p className="text-body text-muted-foreground">{t('subtitle')}</p>
      </div>
      {send.isSuccess ? (
        <Alert variant="success">
          <CircleCheck />
          <AlertTitle>{t('sentTitle')}</AlertTitle>
          <AlertDescription>{t('sentBody')}</AlertDescription>
        </Alert>
      ) : null}
      <Card>
        <CardContent>
          <form onSubmit={submit} noValidate>
            <FieldGroup>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field data-invalid={!!errors.name}>
                  <FieldLabel htmlFor="c-name">{t('name')}</FieldLabel>
                  <Input id="c-name" autoComplete="name" {...register('name')} />
                  <FieldError errors={[errors.name]} />
                </Field>
                <Field data-invalid={!!errors.email}>
                  <FieldLabel htmlFor="c-email">{t('email')}</FieldLabel>
                  <Input id="c-email" type="email" autoComplete="email" {...register('email')} />
                  <FieldError errors={[errors.email]} />
                </Field>
                <Field data-invalid={!!errors.phone}>
                  <FieldLabel htmlFor="c-phone">{t('phone')}</FieldLabel>
                  <PhoneInput id="c-phone" {...register('phone')} />
                  <FieldError errors={[errors.phone]} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="c-gym">{t('gymName')}</FieldLabel>
                  <Input id="c-gym" autoComplete="organization" {...register('gymName')} />
                </Field>
              </div>
              <Controller
                control={control}
                name="topic"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="c-topic">{t('topic')}</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="c-topic" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {CONTACT_TOPICS.map((k) => (
                          <SelectItem key={k} value={k}>
                            {t(`topics.${k}`)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              />
              <Field data-invalid={!!errors.message}>
                <FieldLabel htmlFor="c-message">{t('message')}</FieldLabel>
                <Textarea id="c-message" rows={5} {...register('message')} />
                <FieldError errors={[errors.message]} />
              </Field>
              <FormError message={errors.root?.server?.message} />
              <div className="flex justify-end">
                <Button type="submit" size="lg" loading={isSubmitting}>
                  {t('send')}
                </Button>
              </div>
            </FieldGroup>
          </form>
        </CardContent>
      </Card>
    </>
  );
}
