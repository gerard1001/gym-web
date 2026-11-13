'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarX2, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { LocationPicker } from '@/components/map';
import { PhoneInput } from '@/components/phone-input';
import { Button } from '@/components/ui/button';
import { Field, FieldContent, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useMe } from '@/features/auth/queries';
import {
  useBranch,
  useClosureMutations,
  useCreateBranch,
  useSetBranchHours,
  useUpdateBranch,
} from '@/features/branches/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formatDateTime, formatPhone, zonedIso } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import { type BranchDetail, type BranchHoursDay, branchSchema } from '@/shared';

/** Create a branch (`branchId === 'new'`), or manage one: details, weekly hours, closures. */
export function BranchSheet({ branchId, onClose }: { branchId: string | null; onClose: () => void }) {
  const t = useTranslations('branches');
  const isNew = branchId === 'new';
  const { data: branch, isPending } = useBranch(isNew ? null : branchId);

  return (
    <Sheet open={!!branchId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
        <SheetHeader>
          <SheetTitle>{isNew ? t('form.createTitle') : (branch?.name ?? '')}</SheetTitle>
        </SheetHeader>
        <div className="px-4 pb-6">
          {isNew ? (
            <DetailsForm onDone={onClose} />
          ) : isPending || !branch ? (
            <Skeleton className="h-96 rounded-xl" />
          ) : (
            <Tabs defaultValue="details">
              <TabsList>
                <TabsTrigger value="details">{t('tabs.details')}</TabsTrigger>
                <TabsTrigger value="hours">{t('tabs.hours')}</TabsTrigger>
                <TabsTrigger value="closures">{t('tabs.closures')}</TabsTrigger>
              </TabsList>
              <TabsContent value="details" className="pt-4">
                <DetailsForm key={branch.id} branch={branch} />
              </TabsContent>
              <TabsContent value="hours" className="pt-4">
                <HoursForm key={branch.id} branch={branch} />
              </TabsContent>
              <TabsContent value="closures" className="pt-4">
                <Closures branch={branch} />
              </TabsContent>
            </Tabs>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

/* ─── Details (shared branchSchema, location from the map) ────────────────── */

const detailsSchema = branchSchema;
type DetailsIn = z.input<typeof detailsSchema>;
type DetailsOut = z.output<typeof detailsSchema>;

function DetailsForm({ branch, onDone }: { branch?: BranchDetail; onDone?: () => void }) {
  const t = useTranslations('branches.form');
  const create = useCreateBranch();
  const update = useUpdateBranch();
  const [active, setActive] = useState(branch ? branch.status === 'ACTIVE' : true);
  const {
    register,
    control,
    setValue,
    getValues,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<DetailsIn, unknown, DetailsOut>({
    resolver: zodResolver(detailsSchema),
    defaultValues: {
      name: branch?.name ?? '',
      address: branch?.address ?? '',
      phone: branch?.phone ? formatPhone(branch.phone) : '',
      district: branch?.district ?? '',
      latitude: branch?.latitude ?? null,
      longitude: branch?.longitude ?? null,
    },
  });
  const [latitude, longitude] = useWatch({ control, name: ['latitude', 'longitude'] });
  const location = latitude != null && longitude != null ? { latitude, longitude } : null;

  const submit = handleSubmit(async (values) => {
    try {
      if (branch) {
        await update.mutateAsync({
          id: branch.id,
          body: { ...values, status: active ? 'ACTIVE' : 'INACTIVE' },
        });
        toast.success(t('saved'));
      } else {
        await create.mutateAsync(values);
        toast.success(t('created'));
        onDone?.();
      }
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="b-name">{t('name')}</FieldLabel>
          <Input id="b-name" placeholder={t('namePlaceholder')} {...register('name')} />
          <FieldError errors={[errors.name]} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="b-address">{t('address')}</FieldLabel>
            <Input id="b-address" {...register('address')} />
          </Field>
          <Field>
            <FieldLabel htmlFor="b-district">{t('district')}</FieldLabel>
            <Input id="b-district" {...register('district')} />
          </Field>
        </div>
        <Field data-invalid={!!errors.phone}>
          <FieldLabel htmlFor="b-phone">{t('phone')}</FieldLabel>
          <PhoneInput id="b-phone" {...register('phone')} />
          <FieldError errors={[errors.phone]} />
        </Field>
        <Field>
          <FieldLabel>{t('location')}</FieldLabel>
          <LocationPicker
            label={t('location')}
            value={location}
            onChange={(v) => {
              setValue('latitude', v?.latitude ?? null, { shouldDirty: true });
              setValue('longitude', v?.longitude ?? null, { shouldDirty: true });
            }}
            onPlaceResolved={(place) => {
              if (!getValues('address') && place.street) {
                setValue('address', [place.street, place.city].filter(Boolean).join(', '), {
                  shouldDirty: true,
                });
              }
              if (!getValues('district') && place.district) {
                setValue('district', place.district.replace(/ District$/, ''), { shouldDirty: true });
              }
            }}
          />
        </Field>
        {branch ? (
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="b-active">{t('active')}</FieldLabel>
            </FieldContent>
            <Switch id="b-active" checked={active} onCheckedChange={setActive} />
          </Field>
        ) : null}
        <FormError message={errors.root?.server?.message} />
        <Button type="submit" loading={isSubmitting} className="w-full">
          {t('save')}
        </Button>
      </FieldGroup>
    </form>
  );
}

/* ─── Weekly hours (all seven days, Sunday first) ─────────────────────────── */

type DayRow = { dayOfWeek: number; isClosed: boolean; opensAt: string; closesAt: string };

function HoursForm({ branch }: { branch: BranchDetail }) {
  const t = useTranslations('branches');
  const dayLabel = (day: number) => t(`days.d${day as 0 | 1 | 2 | 3 | 4 | 5 | 6}`);
  const save = useSetBranchHours();
  // show Monday first (how people read a week); the backend's dayOfWeek stays 0 = Sunday
  const ordered = [1, 2, 3, 4, 5, 6, 0]
    .map((d) => branch.hours.find((h) => h.dayOfWeek === d)!)
    .filter(Boolean);
  const [rows, setRows] = useState<DayRow[]>(() =>
    ordered.map((h: BranchHoursDay) => ({
      dayOfWeek: h.dayOfWeek,
      isClosed: h.configured ? h.isClosed : h.dayOfWeek === 0,
      opensAt: h.opensAt ?? '06:00',
      closesAt: h.closesAt ?? '21:00',
    })),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (i: number, patch: Partial<DayRow>) =>
    setRows((r) => r.map((row, j) => (j === i ? { ...row, ...patch } : row)));

  const submit = () =>
    save.mutate(
      {
        id: branch.id,
        body: {
          days: rows.map((r) => ({
            dayOfWeek: r.dayOfWeek,
            isClosed: r.isClosed,
            opensAt: r.isClosed ? null : r.opensAt,
            closesAt: r.isClosed ? null : r.closesAt,
          })),
        },
      },
      {
        onSuccess: () => {
          setErrors({});
          toast.success(t('hours.saved'));
        },
        onError: (err) => {
          if (isApiError(err) && Object.keys(err.fieldErrors).length) setErrors(err.fieldErrors);
          else toast.error(errorMessage(err));
        },
      },
    );

  return (
    <div className="space-y-4">
      <ul className="divide-y overflow-hidden rounded-xl border">
        {rows.map((r, i) => {
          // backend field errors are keyed by the position sent: days.<i>.closesAt
          const error = errors[`days.${i}.closesAt`] ?? errors[`days.${i}.opensAt`];
          return (
            <li key={r.dayOfWeek} className="space-y-1 px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-3">
                <span className="w-24 font-semibold">{dayLabel(r.dayOfWeek)}</span>
                <label className="flex items-center gap-2 text-caption">
                  <Switch checked={!r.isClosed} onCheckedChange={(open) => set(i, { isClosed: !open })} />
                  {r.isClosed ? t('hours.closed') : null}
                </label>
                {r.isClosed ? null : (
                  <div className="ml-auto flex items-center gap-2">
                    <Input
                      type="time"
                      aria-label={`${dayLabel(r.dayOfWeek)} ${t('hours.opens')}`}
                      className="w-28"
                      value={r.opensAt}
                      onChange={(e) => set(i, { opensAt: e.target.value })}
                    />
                    <span className="text-muted-foreground">–</span>
                    <Input
                      type="time"
                      aria-label={`${dayLabel(r.dayOfWeek)} ${t('hours.closes')}`}
                      className="w-28"
                      value={r.closesAt}
                      onChange={(e) => set(i, { closesAt: e.target.value })}
                    />
                  </div>
                )}
                {i > 0 ? (
                  <Button
                    type="button"
                    variant="link"
                    size="sm"
                    className="text-caption"
                    onClick={() =>
                      set(i, {
                        isClosed: rows[i - 1]!.isClosed,
                        opensAt: rows[i - 1]!.opensAt,
                        closesAt: rows[i - 1]!.closesAt,
                      })
                    }
                  >
                    {t('hours.copyDown')}
                  </Button>
                ) : null}
              </div>
              {error ? <p className="text-caption text-destructive-soft-foreground">{error}</p> : null}
            </li>
          );
        })}
      </ul>
      <Button className="w-full" loading={save.isPending} onClick={submit}>
        {t('hours.save')}
      </Button>
    </div>
  );
}

/* ─── Closures (holidays, maintenance) ────────────────────────────────────── */

function Closures({ branch }: { branch: BranchDetail }) {
  const t = useTranslations('branches.closures');
  const timezone = useMe().data?.tenant?.timezone ?? 'Africa/Kigali';
  const { add, remove } = useClosureMutations(branch.id);
  const [name, setName] = useState('');
  const [starts, setStarts] = useState('');
  const [ends, setEnds] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const submit = () =>
    add.mutate(
      {
        name: name.trim(),
        startsAt: starts ? zonedIso(starts, timezone) : '',
        endsAt: ends ? zonedIso(ends, timezone) : '',
        reason: reason.trim() || null,
      },
      {
        onSuccess: () => {
          setName('');
          setStarts('');
          setEnds('');
          setReason('');
          setErrors({});
          toast.success(t('added'));
        },
        onError: (err) =>
          setErrors(
            isApiError(err)
              ? { ...err.fieldErrors, _: err.fieldErrors._ ?? errorMessage(err) }
              : { _: errorMessage(err) },
          ),
      },
    );

  return (
    <div className="space-y-6">
      {branch.upcomingClosures.length ? (
        <ul className="divide-y overflow-hidden rounded-xl border">
          {branch.upcomingClosures.map((c) => (
            <li key={c.id} className="flex items-start gap-3 px-3 py-2.5">
              <CalendarX2 className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{c.name}</p>
                <p className="text-caption text-muted-foreground">
                  {formatDateTime(c.startsAt, timezone)} – {formatDateTime(c.endsAt, timezone)}
                  {c.reason ? ` · ${c.reason}` : null}
                </p>
              </div>
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label={t('remove')}
                loading={remove.isPending && remove.variables === c.id}
                onClick={() =>
                  remove.mutate(c.id, {
                    onSuccess: () => toast.success(t('removed')),
                    onError: (err) => toast.error(errorMessage(err)),
                  })
                }
              >
                <Trash2 />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-body text-muted-foreground">{t('empty')}</p>
      )}

      <FieldGroup className="rounded-xl bg-muted p-4">
        <p className="font-bold">{t('add')}</p>
        <Field data-invalid={!!errors.name}>
          <FieldLabel htmlFor="c-name">{t('name')}</FieldLabel>
          <Input
            id="c-name"
            className="bg-card"
            placeholder={t('namePlaceholder')}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <FieldError>{errors.name}</FieldError>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field data-invalid={!!errors.startsAt}>
            <FieldLabel htmlFor="c-starts">{t('starts')}</FieldLabel>
            <Input
              id="c-starts"
              type="datetime-local"
              className="bg-card"
              value={starts}
              onChange={(e) => setStarts(e.target.value)}
            />
            <FieldError>{errors.startsAt}</FieldError>
          </Field>
          <Field data-invalid={!!errors.endsAt}>
            <FieldLabel htmlFor="c-ends">{t('ends')}</FieldLabel>
            <Input
              id="c-ends"
              type="datetime-local"
              className="bg-card"
              value={ends}
              onChange={(e) => setEnds(e.target.value)}
            />
            <FieldError>{errors.endsAt}</FieldError>
          </Field>
        </div>
        <p className="text-caption text-muted-foreground">
          {t('inTimezone', { tz: timezone.replace('_', ' ') })}
        </p>
        <Field>
          <FieldLabel htmlFor="c-reason">{t('reason')}</FieldLabel>
          <Input
            id="c-reason"
            className="bg-card"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
        <FormError message={errors._} />
        <Button loading={add.isPending} disabled={!name.trim() || !starts || !ends} onClick={submit}>
          {t('save')}
        </Button>
      </FieldGroup>
    </div>
  );
}
