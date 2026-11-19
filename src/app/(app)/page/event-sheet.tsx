'use client';

import { Ban, Camera, Check, Pencil, Send, Trash2, Undo2, UserPlus, UserX, X } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { PhoneInput } from '@/components/phone-input';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/features/auth/queries';
import type { SignupAction } from '@/features/gym-page/api';
import { useEventMutations, useGymEvent } from '@/features/gym-page/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formatDateTime, formatPhone, formatTime } from '@/lib/format';
import type { EventSignupInfo, GymEventDetail } from '@/shared';

import { DateBadge, EventDialog, PriceChip, StatusBadge } from './events-section';

/** One event: details, cover, publish / cancel, and its sign-ups (Going / Waitlist / Came). */
export function EventSheet({ eventId, onClose }: { eventId: string | null; onClose: () => void }) {
  return (
    <Sheet open={!!eventId} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        {eventId ? <EventPanel id={eventId} onClose={onClose} /> : null}
      </SheetContent>
    </Sheet>
  );
}

function EventPanel({ id, onClose }: { id: string; onClose: () => void }) {
  const t = useTranslations('gymPage.events');
  const { data: me } = useMe();
  const tz = me?.tenant?.timezone ?? 'Africa/Kigali';
  const currency = me?.tenant?.currency ?? 'RWF';
  const { data: e } = useGymEvent(id);
  const m = useEventMutations();
  const cover = useRef<HTMLInputElement>(null);
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [adding, setAdding] = useState(false);
  const onError = (err: unknown) => toast.error(errorMessage(err));

  if (!e)
    return (
      <div className="p-4">
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );

  const going = e.signupList.filter((s) => s.status === 'CONFIRMED');
  const waitlist = e.signupList.filter((s) => s.status === 'WAITLISTED');
  const came = e.signupList.filter((s) => s.status === 'ATTENDED' || s.status === 'NO_SHOW');
  const cancelled = e.status === 'CANCELLED';

  return (
    <>
      <SheetHeader>
        <SheetTitle className="flex items-start gap-3">
          <DateBadge iso={e.startsAt} timeZone={tz} />
          <span className="min-w-0 flex-1 space-y-1">
            <span className="block">{e.title}</span>
            <span className="flex flex-wrap items-center gap-2 text-caption font-normal text-muted-foreground">
              {formatTime(e.startsAt, tz)}–{formatTime(e.endsAt, tz)}
              {(e.location ?? e.branchName) ? ` · ${e.location ?? e.branchName}` : ''}
              <StatusBadge event={e} />
              <PriceChip price={e.price} currency={currency} />
            </span>
          </span>
        </SheetTitle>
      </SheetHeader>
      <div className="space-y-5 px-4 pb-8">
        {cancelled && e.cancelReason ? (
          <Alert variant="destructive">
            <Ban />
            <AlertDescription>{t('cancelledBecause', { reason: e.cancelReason })}</AlertDescription>
          </Alert>
        ) : null}
        {e.coverUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- staff file URL
          <img src={e.coverUrl} alt="" className="aspect-[2/1] w-full rounded-xl object-cover" />
        ) : null}
        <p className="text-body whitespace-pre-line">{e.description}</p>
        <p className="text-caption text-muted-foreground">
          {e.capacity
            ? t('places', { taken: e.people, capacity: e.capacity })
            : t('going', { count: e.people })}
          {' · '}
          {t('deadline', { when: formatDateTime(e.signupDeadline, tz) })}
          {e.maxGuests ? ` · ${t('guestsAllowed', { count: e.maxGuests })}` : ''}
        </p>

        {!cancelled ? (
          <div className="flex flex-wrap gap-2">
            <input
              ref={cover}
              type="file"
              accept="image/*"
              hidden
              onChange={(ev) => {
                const file = ev.target.files?.[0];
                if (file) m.cover.mutate({ id: e.id, file }, { onError });
                ev.target.value = '';
              }}
            />
            <Button size="sm" variant="outline" onClick={() => setEditing(true)}>
              <Pencil data-icon="inline-start" /> {t('edit')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              loading={m.cover.isPending}
              onClick={() => cover.current?.click()}
            >
              <Camera data-icon="inline-start" /> {e.coverUrl ? t('changeCover') : t('addCover')}
            </Button>
            {e.status === 'DRAFT' ? (
              <>
                <Button
                  size="sm"
                  loading={m.update.isPending}
                  onClick={() =>
                    m.update.mutate(
                      { id: e.id, body: { status: 'PUBLISHED' } },
                      { onSuccess: () => toast.success(t('published')), onError },
                    )
                  }
                >
                  <Send data-icon="inline-start" /> {t('publish')}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  loading={m.remove.isPending}
                  onClick={() =>
                    m.remove.mutate(e.id, {
                      onSuccess: () => {
                        toast.success(t('deleted'));
                        onClose();
                      },
                      onError,
                    })
                  }
                >
                  <Trash2 data-icon="inline-start" /> {t('deleteDraft')}
                </Button>
              </>
            ) : (
              <Button size="sm" variant="ghost" onClick={() => setCancelling(true)}>
                <Ban data-icon="inline-start" /> {t('cancelEvent')}
              </Button>
            )}
          </div>
        ) : null}

        <div className="flex items-center justify-between gap-2">
          <p className="font-semibold">{t('signups')}</p>
          {!cancelled ? (
            <Button size="sm" variant="outline" onClick={() => setAdding(true)}>
              <UserPlus data-icon="inline-start" /> {t('addPerson')}
            </Button>
          ) : null}
        </div>
        <Tabs defaultValue="going">
          <TabsList>
            <TabsTrigger value="going">{t('tabs.going', { count: going.length })}</TabsTrigger>
            <TabsTrigger value="waitlist">{t('tabs.waitlist', { count: waitlist.length })}</TabsTrigger>
            <TabsTrigger value="came">{t('tabs.came', { count: came.length })}</TabsTrigger>
          </TabsList>
          {(
            [
              ['going', going],
              ['waitlist', waitlist],
              ['came', came],
            ] as const
          ).map(([key, list]) => (
            <TabsContent key={key} value={key} className="pt-2">
              {list.length ? (
                <ul className="divide-y">
                  {list.map((s, i) => (
                    <SignupRow key={s.id} event={e} signup={s} position={key === 'waitlist' ? i + 1 : null} />
                  ))}
                </ul>
              ) : (
                <p className="py-4 text-center text-caption text-muted-foreground">{t(`emptyTab.${key}`)}</p>
              )}
            </TabsContent>
          ))}
        </Tabs>
      </div>

      {editing ? (
        <EventDialog event={e} timeZone={tz} currency={currency} onClose={() => setEditing(false)} />
      ) : null}
      {cancelling ? <CancelEventDialog event={e} onClose={() => setCancelling(false)} /> : null}
      {adding ? <AddSignupDialog event={e} onClose={() => setAdding(false)} /> : null}
    </>
  );
}

function SignupRow({
  event: e,
  signup: s,
  position,
}: {
  event: GymEventDetail;
  signup: EventSignupInfo;
  position: number | null;
}) {
  const t = useTranslations('gymPage.events');
  const m = useEventMutations();
  const act = (action: SignupAction) =>
    m.signupAction.mutate(
      { id: e.id, signupId: s.id, action },
      { onError: (err) => toast.error(errorMessage(err)) },
    );
  const busy = m.signupAction.isPending && m.signupAction.variables?.signupId === s.id;
  const newMember = s.source === 'PUBLIC' && !s.member;
  const addHref = `/members/new?${new URLSearchParams({ name: s.name, phone: s.phone, ...(s.email ? { email: s.email } : {}) })}`;

  return (
    <li className="space-y-2 py-3">
      <div className="flex flex-wrap items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="font-semibold">
            {position ? <span className="text-muted-foreground tabular-nums">{position}. </span> : null}
            {s.member ? (
              <Link href={`/members/${s.member.id}`} className="hover:underline">
                {s.name}
              </Link>
            ) : (
              s.name
            )}
            {s.guests ? (
              <span className="font-normal text-muted-foreground">
                {' '}
                {t('plusGuests', { count: s.guests })}
              </span>
            ) : null}
          </p>
          <p className="text-caption text-muted-foreground tabular-nums">
            {formatPhone(s.phone)}
            {s.email ? ` · ${s.email}` : ''} · {t(`sources.${s.source}`)}
          </p>
          {s.note ? <p className="text-caption">“{s.note}”</p> : null}
        </div>
        {s.status === 'ATTENDED' ? <Badge variant="success">{t('statusCame')}</Badge> : null}
        {s.status === 'NO_SHOW' ? <Badge variant="neutral">{t('statusNoShow')}</Badge> : null}
        {newMember ? <Badge variant="info">{t('newFace')}</Badge> : null}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {s.status === 'CONFIRMED' ? (
          <>
            <Button size="sm" loading={busy} onClick={() => act('attended')}>
              <Check data-icon="inline-start" /> {t('markCame')}
            </Button>
            <Button size="sm" variant="outline" disabled={busy} onClick={() => act('no-show')}>
              <UserX data-icon="inline-start" /> {t('noShow')}
            </Button>
          </>
        ) : null}
        {s.status === 'ATTENDED' || s.status === 'NO_SHOW' ? (
          <Button size="sm" variant="ghost" loading={busy} onClick={() => act('reset')}>
            <Undo2 data-icon="inline-start" /> {t('undo')}
          </Button>
        ) : null}
        {s.status === 'CONFIRMED' || s.status === 'WAITLISTED' ? (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => act('cancel')}>
            <X data-icon="inline-start" /> {t('cancelPlace')}
          </Button>
        ) : null}
        {newMember ? (
          <Button asChild size="sm" variant="outline">
            <Link href={addHref as `/members/new`}>
              <UserPlus data-icon="inline-start" /> {t('addAsMember')}
            </Link>
          </Button>
        ) : null}
      </div>
    </li>
  );
}

function CancelEventDialog({ event: e, onClose }: { event: GymEventDetail; onClose: () => void }) {
  const t = useTranslations('gymPage.events');
  const tc = useTranslations('common');
  const m = useEventMutations();
  const [reason, setReason] = useState('');
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('cancelTitle', { title: e.title })}
      description={t('cancelBody', { count: e.signups.confirmed + e.signups.waitlisted })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant="destructive"
            disabled={reason.trim().length < 3}
            loading={m.cancel.isPending}
            onClick={() =>
              m.cancel.mutate(
                { id: e.id, reason: reason.trim() },
                { onSuccess: () => (toast.success(t('eventCancelled')), onClose()) },
              )
            }
          >
            {t('cancelEvent')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Textarea
          rows={3}
          value={reason}
          onChange={(ev) => setReason(ev.target.value)}
          placeholder={t('cancelPlaceholder')}
          aria-label={t('cancelPlaceholder')}
        />
        <FormError message={m.cancel.error ? errorMessage(m.cancel.error) : undefined} />
      </div>
    </ResponsiveDialog>
  );
}

/** Staff add someone (e.g. signed up at the desk or by phone). "Even if full" skips capacity and deadline. */
function AddSignupDialog({ event: e, onClose }: { event: GymEventDetail; onClose: () => void }) {
  const t = useTranslations('gymPage.events');
  const tc = useTranslations('common');
  const m = useEventMutations();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [guests, setGuests] = useState('0');
  const [force, setForce] = useState(false);
  const err = m.addSignup.error;
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('addPersonTitle')}
      description={t('addPersonBody')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            disabled={name.trim().length < 2 || phone.trim().length < 9}
            loading={m.addSignup.isPending}
            onClick={() =>
              m.addSignup.mutate(
                {
                  id: e.id,
                  body: { name: name.trim(), phone: phone.trim(), guests: Number(guests) || 0, force },
                },
                { onSuccess: () => (toast.success(t('added', { name: name.trim() })), onClose()) },
              )
            }
          >
            {t('add')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field>
          <FieldLabel htmlFor="su-name">{t('fields.name')}</FieldLabel>
          <Input id="su-name" value={name} onChange={(ev) => setName(ev.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="su-phone">{t('fields.phone')}</FieldLabel>
          <PhoneInput id="su-phone" value={phone} onChange={(ev) => setPhone(ev.target.value)} />
        </Field>
        {e.maxGuests ? (
          <Field>
            <FieldLabel htmlFor="su-guests">{t('fields.guests')}</FieldLabel>
            <Input
              id="su-guests"
              type="number"
              min={0}
              max={e.maxGuests}
              value={guests}
              onChange={(ev) => setGuests(ev.target.value)}
              className="w-24"
            />
          </Field>
        ) : null}
        <label className="flex items-center gap-3 font-semibold">
          <Switch checked={force} onCheckedChange={setForce} />
          {t('force')}
        </label>
        <FormError
          message={
            err
              ? isApiError(err)
                ? (Object.values(err.fieldErrors)[0] ?? errorMessage(err))
                : errorMessage(err)
              : undefined
          }
        />
      </div>
    </ResponsiveDialog>
  );
}
