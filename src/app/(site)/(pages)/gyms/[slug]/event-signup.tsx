'use client';

import { PartyPopper, Hourglass } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { FormError } from '@/components/form-error';
import { PhoneInput } from '@/components/phone-input';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useEventSignup } from '@/features/public/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import type { PublicEventSignupResult, PublicGymEventDetail } from '@/shared';

const KNOWN = ['ALREADY_SIGNED_UP', 'SIGNUP_CLOSED', 'EVENT_CANCELLED', 'TOO_MANY_GUESTS'] as const;

/** Sign up for an event as a visitor (no account). `website` is a honeypot only bots fill in. */
export function EventSignup({ slug, event: e }: { slug: string; event: PublicGymEventDetail }) {
  const t = useTranslations('site.gym.event');
  const signup = useEventSignup(slug, e.id);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [guests, setGuests] = useState('0');
  const [note, setNote] = useState('');
  const [website, setWebsite] = useState('');
  const [done, setDone] = useState<PublicEventSignupResult | null>(null);

  if (done)
    return (
      <div className="space-y-2 rounded-2xl bg-success-soft p-5 text-success-soft-foreground">
        <p className="flex items-center gap-2 text-title">
          {done.status === 'CONFIRMED' ? (
            <PartyPopper className="size-5" />
          ) : (
            <Hourglass className="size-5" />
          )}
          {done.status === 'CONFIRMED' ? t('in') : t('waitlisted')}
        </p>
        <p className="text-body">{done.status === 'CONFIRMED' ? t('inBody') : t('waitlistedBody')}</p>
        {done.cancelUrl ? (
          <a href={done.cancelUrl} className="text-caption font-semibold underline">
            {t('cancelLink')}
          </a>
        ) : null}
      </div>
    );

  const err = signup.error;
  const message = !err
    ? undefined
    : isApiError(err) && (KNOWN as readonly string[]).includes(err.code)
      ? t(`errors.${err.code as (typeof KNOWN)[number]}`)
      : isApiError(err)
        ? (Object.values(err.fieldErrors)[0] ?? errorMessage(err))
        : errorMessage(err);

  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={(ev) => {
        ev.preventDefault();
        signup.mutate(
          {
            name: name.trim(),
            phone: phone.trim(),
            email: email.trim() || undefined,
            guests: Number(guests) || 0,
            note: note.trim() || undefined,
            website,
          },
          { onSuccess: setDone },
        );
      }}
    >
      {/* honeypot: off-screen (not display:none) so bots fill it and people never see it */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input
            type="text"
            name="website"
            tabIndex={-1}
            autoComplete="off"
            value={website}
            onChange={(ev) => setWebsite(ev.target.value)}
          />
        </label>
      </div>
      <Field>
        <FieldLabel htmlFor="es-name">{t('name')}</FieldLabel>
        <Input id="es-name" autoComplete="name" value={name} onChange={(ev) => setName(ev.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="es-phone">{t('phone')}</FieldLabel>
        <PhoneInput id="es-phone" value={phone} onChange={(ev) => setPhone(ev.target.value)} />
      </Field>
      <Field>
        <FieldLabel htmlFor="es-email">{t('email')}</FieldLabel>
        <Input
          id="es-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(ev) => setEmail(ev.target.value)}
        />
        <FieldDescription>{t('emailHint')}</FieldDescription>
      </Field>
      {e.maxGuests ? (
        <Field>
          <FieldLabel htmlFor="es-guests">{t('guests')}</FieldLabel>
          <Input
            id="es-guests"
            type="number"
            min={0}
            max={e.maxGuests}
            value={guests}
            onChange={(ev) => setGuests(ev.target.value)}
            className="w-24"
          />
        </Field>
      ) : null}
      <Field>
        <FieldLabel htmlFor="es-note">{t('note')}</FieldLabel>
        <Textarea
          id="es-note"
          rows={2}
          maxLength={500}
          value={note}
          onChange={(ev) => setNote(ev.target.value)}
        />
      </Field>
      <FormError message={message} />
      <Button
        type="submit"
        size="lg"
        className="w-full bg-[var(--gym-accent)] text-white hover:bg-[var(--gym-accent)] hover:opacity-90"
        disabled={name.trim().length < 2 || phone.trim().length < 9}
        loading={signup.isPending}
      >
        {e.full ? t('joinWaitlist') : t('signUp')}
      </Button>
    </form>
  );
}
