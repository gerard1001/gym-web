'use client';

import { CalendarPlus, Lock, MapPin, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import type { EventWhen } from '@/features/gym-page/api';
import { useEventMutations, useGymEvents } from '@/features/gym-page/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formatMoney, formatTime, toLocalInput, zonedIso } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { GymEventInfo } from '@/shared';

import { EventSheet } from './event-sheet';

const WHEN = ['upcoming', 'past', 'all'] as const;

/** Big day number + month, for event cards. */
export function DateBadge({ iso, timeZone }: { iso: string; timeZone: string }) {
  const d = new Date(iso);
  const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', timeZone }).format(d);
  const month = new Intl.DateTimeFormat('en-GB', { month: 'short', timeZone }).format(d);
  return (
    <span className="grid w-14 shrink-0 place-items-center rounded-xl bg-[var(--gym-accent,var(--pop))] py-1.5 text-white">
      <span className="text-h3 leading-none tabular-nums">{day}</span>
      <span className="text-[0.6875rem] font-bold uppercase">{month}</span>
    </span>
  );
}

/** Events with sign-up: list, create, and open one to manage its sign-ups. */
export function EventsSection() {
  const t = useTranslations('gymPage.events');
  const { data: me } = useMe();
  const tz = me?.tenant?.timezone ?? 'Africa/Kigali';
  const currency = me?.tenant?.currency ?? 'RWF';
  const [when, setWhen] = useState<EventWhen>('upcoming');
  const { data, isPending } = useGymEvents(when);
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup
          type="single"
          variant="outline"
          value={when}
          onValueChange={(v) => v && setWhen(v as EventWhen)}
        >
          {WHEN.map((w) => (
            <ToggleGroupItem key={w} value={w} className="px-3">
              {t(`when.${w}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <Button className="ml-auto" onClick={() => setCreating(true)}>
          <CalendarPlus data-icon="inline-start" /> {t('new')}
        </Button>
      </div>
      {isPending || !data ? (
        <Skeleton className="h-48 rounded-2xl" />
      ) : !data.length ? (
        <Card>
          <CardContent className="py-10 text-center text-body text-muted-foreground">
            {t('empty')}
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {data.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => setOpen(e.id)}
                className="flex w-full items-start gap-3 rounded-2xl bg-card p-4 text-left ring-1 ring-foreground/8 transition hover:ring-brand-300"
              >
                <DateBadge iso={e.startsAt} timeZone={tz} />
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="flex flex-wrap items-center gap-2 font-semibold">
                    {e.title}
                    <StatusBadge event={e} />
                    {e.visibility === 'MEMBERS' ? (
                      <Badge variant="secondary">
                        <Lock data-icon="inline-start" /> {t('membersOnly')}
                      </Badge>
                    ) : null}
                  </span>
                  <span className="flex flex-wrap gap-x-3 text-caption text-muted-foreground">
                    <span className="tabular-nums">
                      {formatTime(e.startsAt, tz)}–{formatTime(e.endsAt, tz)}
                    </span>
                    {e.location || e.branchName ? (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="size-3" /> {e.location ?? e.branchName}
                      </span>
                    ) : null}
                    <span className="inline-flex items-center gap-1">
                      <Users className="size-3" />
                      {e.capacity
                        ? t('places', { taken: e.people, capacity: e.capacity })
                        : t('going', { count: e.people })}
                    </span>
                    {e.signups.waitlisted ? (
                      <span>{t('waitlistCount', { count: e.signups.waitlisted })}</span>
                    ) : null}
                  </span>
                </span>
                <PriceChip price={e.price} currency={currency} />
              </button>
            </li>
          ))}
        </ul>
      )}
      {creating ? (
        <EventDialog
          timeZone={tz}
          currency={currency}
          onClose={() => setCreating(false)}
          onSaved={(id) => {
            setCreating(false);
            setOpen(id);
          }}
        />
      ) : null}
      <EventSheet eventId={open} onClose={() => setOpen(null)} />
    </div>
  );
}

export function StatusBadge({ event: e }: { event: Pick<GymEventInfo, 'status' | 'full'> }) {
  const t = useTranslations('gymPage.events');
  if (e.status === 'DRAFT') return <Badge variant="neutral">{t('statuses.DRAFT')}</Badge>;
  if (e.status === 'CANCELLED') return <Badge variant="destructive">{t('statuses.CANCELLED')}</Badge>;
  return e.full ? (
    <Badge variant="warning">{t('full')}</Badge>
  ) : (
    <Badge variant="success">{t('statuses.PUBLISHED')}</Badge>
  );
}

export function PriceChip({ price, currency }: { price: number; currency: string }) {
  const t = useTranslations('gymPage.events');
  return (
    <span
      className={cn(
        'shrink-0 rounded-full px-2.5 py-1 text-caption font-bold tabular-nums',
        price ? 'bg-muted' : 'bg-success-soft text-success-soft-foreground',
      )}
    >
      {price ? formatMoney(price, currency) : t('free')}
    </span>
  );
}

/** Create or edit an event. Times are gym time. */
export function EventDialog({
  event,
  timeZone,
  currency,
  onClose,
  onSaved,
}: {
  event?: GymEventInfo;
  timeZone: string;
  currency: string;
  onClose: () => void;
  onSaved?: (id: string) => void;
}) {
  const t = useTranslations('gymPage.events');
  const tc = useTranslations('common');
  const { data: branches = [] } = useBranches();
  const m = useEventMutations();
  const local = (iso: string | null | undefined) => (iso ? toLocalInput(iso, timeZone) : '');
  const [title, setTitle] = useState(event?.title ?? '');
  const [description, setDescription] = useState(event?.description ?? '');
  const [location, setLocation] = useState(event?.location ?? '');
  const [branchId, setBranchId] = useState<string | null>(event?.branchId ?? null);
  const [startsAt, setStartsAt] = useState(local(event?.startsAt));
  const [endsAt, setEndsAt] = useState(local(event?.endsAt));
  const [deadline, setDeadline] = useState(
    event && event.signupDeadline !== event.startsAt ? local(event.signupDeadline) : '',
  );
  const [capacity, setCapacity] = useState(event?.capacity ? String(event.capacity) : '');
  const [price, setPrice] = useState<number | null>(event?.price ?? 0);
  const [maxGuests, setMaxGuests] = useState(String(event?.maxGuests ?? 0));
  const [membersOnly, setMembersOnly] = useState(event?.visibility === 'MEMBERS');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const valid =
    title.trim().length >= 2 && description.trim().length >= 1 && !!startsAt && !!endsAt && endsAt > startsAt;

  const save = async (publish: boolean) => {
    setBusy(true);
    setError(null);
    const body = {
      title: title.trim(),
      description: description.trim(),
      location: location.trim() || undefined,
      branchId,
      startsAt: zonedIso(startsAt, timeZone),
      endsAt: zonedIso(endsAt, timeZone),
      signupDeadline: deadline ? zonedIso(deadline, timeZone) : null,
      capacity: capacity ? Number(capacity) : null,
      price: price ?? 0,
      maxGuests: Number(maxGuests) || 0,
      visibility: membersOnly ? ('MEMBERS' as const) : ('PUBLIC' as const),
      status: publish ? ('PUBLISHED' as const) : ('DRAFT' as const),
    };
    try {
      const saved = event
        ? await m.update.mutateAsync({ id: event.id, body })
        : await m.create.mutateAsync(body);
      toast.success(publish ? t('published') : t('savedDraft'));
      onSaved?.(saved.id);
      if (!onSaved) onClose();
    } catch (e) {
      setError(
        isApiError(e) && e.code === 'HAS_SIGNUPS'
          ? t('hasSignups')
          : isApiError(e)
            ? (Object.values(e.fieldErrors)[0] ?? errorMessage(e))
            : errorMessage(e),
      );
    } finally {
      setBusy(false);
    }
  };

  const isDraft = !event || event.status === 'DRAFT';
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={event ? t('editTitle') : t('newTitle')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          {isDraft ? (
            <Button variant="outline" disabled={!valid} loading={busy} onClick={() => void save(false)}>
              {t('saveDraft')}
            </Button>
          ) : null}
          <Button disabled={!valid} loading={busy} onClick={() => void save(true)}>
            {isDraft ? t('publish') : tc('save')}
          </Button>
        </>
      }
    >
      <div className="-mx-1 space-y-4 px-1 pb-1 md:max-h-[65dvh] md:overflow-y-auto">
        <Field>
          <FieldLabel htmlFor="ev-title">{t('fields.title')}</FieldLabel>
          <Input
            id="ev-title"
            maxLength={160}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('fields.titlePlaceholder')}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="ev-desc">{t('fields.description')}</FieldLabel>
          <Textarea
            id="ev-desc"
            rows={4}
            maxLength={5000}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="ev-start">{t('fields.startsAt')}</FieldLabel>
            <Input
              id="ev-start"
              type="datetime-local"
              value={startsAt}
              onChange={(e) => setStartsAt(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="ev-end">{t('fields.endsAt')}</FieldLabel>
            <Input
              id="ev-end"
              type="datetime-local"
              min={startsAt}
              value={endsAt}
              onChange={(e) => setEndsAt(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="ev-loc">{t('fields.location')}</FieldLabel>
            <Input
              id="ev-loc"
              maxLength={200}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={t('fields.locationPlaceholder')}
            />
          </Field>
          {branches.length > 1 ? (
            <Field>
              <FieldLabel htmlFor="ev-branch">{t('fields.branch')}</FieldLabel>
              <Select value={branchId ?? 'none'} onValueChange={(v) => setBranchId(v === 'none' ? null : v)}>
                <SelectTrigger id="ev-branch" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t('fields.noBranch')}</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : null}
          <Field>
            <FieldLabel htmlFor="ev-cap">{t('fields.capacity')}</FieldLabel>
            <Input
              id="ev-cap"
              type="number"
              min={1}
              inputMode="numeric"
              value={capacity}
              onChange={(e) => setCapacity(e.target.value)}
              placeholder={t('fields.noLimit')}
            />
            <FieldDescription>{t('fields.capacityHint')}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="ev-guests">{t('fields.maxGuests')}</FieldLabel>
            <Input
              id="ev-guests"
              type="number"
              min={0}
              max={10}
              value={maxGuests}
              onChange={(e) => setMaxGuests(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="ev-price">{t('fields.price')}</FieldLabel>
            <MoneyInput id="ev-price" currency={currency} value={price} onChange={setPrice} />
            <FieldDescription>{t('fields.priceHint')}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel htmlFor="ev-deadline">{t('fields.deadline')}</FieldLabel>
            <Input
              id="ev-deadline"
              type="datetime-local"
              max={endsAt}
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
            />
            <FieldDescription>{t('fields.deadlineHint')}</FieldDescription>
          </Field>
        </div>
        <label className="flex items-start gap-3">
          <Switch checked={membersOnly} onCheckedChange={setMembersOnly} className="mt-0.5" />
          <span>
            <span className="block font-semibold">{t('membersOnly')}</span>
            <span className="block text-caption text-muted-foreground">{t('membersOnlyHint')}</span>
          </span>
        </label>
        <FormError message={error ?? undefined} />
      </div>
    </ResponsiveDialog>
  );
}
