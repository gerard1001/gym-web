'use client';

import { CalendarDays, Lock, MapPin } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { usePortalEventMutations, usePortalEvents } from '@/features/portal/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDateTime, formatMoney, formatTime } from '@/lib/format';
import type { MemberGymEvent } from '@/shared';

const TZ = 'Africa/Kigali';

/** Upcoming events on the member page (members-only ones too): sign up or cancel in one tap. */
export function GymEvents({ token, currency }: { token: string; currency: string }) {
  const t = useTranslations('portal.events');
  const { data: events } = usePortalEvents(token);
  if (!events?.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarDays className="size-4 text-[var(--gym-accent)]" /> {t('title')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {events.map((e) => (
            <EventRow key={e.id} event={e} token={token} currency={currency} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function EventRow({ event: e, token, currency }: { event: MemberGymEvent; token: string; currency: string }) {
  const t = useTranslations('portal.events');
  const m = usePortalEventMutations(token);
  const [guests, setGuests] = useState('0');
  const mine = e.mySignup && e.mySignup.status !== 'CANCELLED' ? e.mySignup : null;
  const onError = (err: unknown) => toast.error(errorMessage(err));

  return (
    <li className="space-y-2 py-3">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {e.title}
            {e.visibility === 'MEMBERS' ? (
              <Badge variant="secondary">
                <Lock data-icon="inline-start" /> {t('membersOnly')}
              </Badge>
            ) : null}
          </p>
          <p className="flex flex-wrap gap-x-3 text-caption text-muted-foreground">
            <span className="tabular-nums">
              {formatDateTime(e.startsAt, TZ)}–{formatTime(e.endsAt, TZ)}
            </span>
            {(e.location ?? e.branchName) ? (
              <span className="inline-flex items-center gap-1">
                <MapPin className="size-3" /> {e.location ?? e.branchName}
              </span>
            ) : null}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-muted px-2.5 py-1 text-caption font-bold tabular-nums">
          {e.price ? formatMoney(e.price, currency) : t('free')}
        </span>
      </div>
      <p className="text-body whitespace-pre-line">{e.description}</p>
      {mine ? (
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={mine.status === 'WAITLISTED' ? 'warning' : 'success'}>
            {mine.status === 'WAITLISTED'
              ? t('waiting')
              : mine.status === 'ATTENDED'
                ? t('came')
                : t('going')}
            {mine.guests ? ` +${mine.guests}` : ''}
          </Badge>
          {mine.status === 'CONFIRMED' || mine.status === 'WAITLISTED' ? (
            <Button
              size="sm"
              variant="ghost"
              loading={m.cancel.isPending && m.cancel.variables === e.id}
              onClick={() =>
                m.cancel.mutate(e.id, { onSuccess: () => toast.success(t('cancelled')), onError })
              }
            >
              {t('cancel')}
            </Button>
          ) : null}
        </div>
      ) : e.signupOpen ? (
        <div className="flex flex-wrap items-center gap-2">
          {e.maxGuests ? (
            <label className="flex items-center gap-2 text-caption">
              {t('guests')}
              <Input
                type="number"
                min={0}
                max={e.maxGuests}
                value={guests}
                onChange={(ev) => setGuests(ev.target.value)}
                className="h-8 w-16"
              />
            </label>
          ) : null}
          <Button
            size="sm"
            className="bg-[var(--gym-accent)] text-white hover:bg-[var(--gym-accent)] hover:opacity-90"
            loading={m.signup.isPending && m.signup.variables?.id === e.id}
            onClick={() =>
              m.signup.mutate(
                { id: e.id, guests: Number(guests) || 0 },
                {
                  onSuccess: (r) =>
                    toast.success(r.status === 'WAITLISTED' ? t('waitlisted') : t('signedUp')),
                  onError,
                },
              )
            }
          >
            {e.full ? t('joinWaitlist') : t('signUp')}
          </Button>
          <span className="text-caption text-muted-foreground">
            {e.full ? t('full') : e.spotsLeft !== null ? t('placesLeft', { count: e.spotsLeft }) : null}
          </span>
        </div>
      ) : (
        <p className="text-caption text-muted-foreground">{t('closed')}</p>
      )}
    </li>
  );
}
