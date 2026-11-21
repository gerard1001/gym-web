'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { CalendarX2, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { OpeningHoursEditor } from '@/components/opening-hours/opening-hours-editor';
import { useSaveHours } from '@/components/opening-hours/use-save-hours';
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
  useUpdateBranch,
} from '@/features/branches/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formatDateTime, formatPhone, zonedIso } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import { type BranchDetail, branchSchema } from '@/shared';

/** Create a branch (`branchId === 'new'`), or manage one: details, weekly hours, closures. */
export type BranchTab = 'details' | 'hours' | 'closures';

export function BranchSheet({
  branchId,
  onClose,
  tab = 'details',
  editHours = false,
}: {
  branchId: string | null;
  onClose: () => void;
  /** The tab it opens on, and whether the hours open in edit mode (from Settings → Edit). */
  tab?: BranchTab;
  editHours?: boolean;
}) {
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
            <Tabs defaultValue={tab}>
              <TabsList>
                <TabsTrigger value="details">{t('tabs.details')}</TabsTrigger>
                <TabsTrigger value="hours">{t('tabs.hours')}</TabsTrigger>
                <TabsTrigger value="closures">{t('tabs.closures')}</TabsTrigger>
              </TabsList>
              <TabsContent value="details" className="pt-4">
                <DetailsForm key={branch.id} branch={branch} />
              </TabsContent>
              <TabsContent value="hours" className="pt-4">
                <HoursForm key={branch.id} branch={branch} startEditing={editHours} />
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

/* ─── Weekly hours ──────────────────────────────────────────────────────────── */

function HoursForm({ branch, startEditing }: { branch: BranchDetail; startEditing?: boolean }) {
  const t = useTranslations('branches');
  const { save, saving } = useSaveHours();
  return (
    <OpeningHoursEditor
      hours={branch.hours}
      startEditing={startEditing}
      saving={saving}
      onSave={(days) =>
        save(branch.id, days).then(
          () => toast.success(t('hours.saved')),
          (err: unknown) => {
            toast.error(errorMessage(err));
            throw err;
          },
        )
      }
    />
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
