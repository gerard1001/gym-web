'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ImageIcon, Trash2, Upload } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useRef } from 'react';
import { Controller, type FieldValues, type UseFormReturn, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { isConfigured, toDays } from '@/components/opening-hours/hours';
import { OpeningHoursEditor, useHoursSummary } from '@/components/opening-hours/opening-hours-editor';
import { useSaveHours } from '@/components/opening-hours/use-save-hours';
import { ListingStatusNotice } from '@/components/gym-page/listing-status';
import { LocationPicker } from '@/components/map';
import { PageHeader } from '@/components/page-header';
import { PhoneInput } from '@/components/phone-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useBranches } from '@/features/branches/queries';
import { useTenantImages, useTenantSettings, useUpdateTenant } from '@/features/tenant/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatPhone } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import { cn } from '@/lib/utils';
import {
  COMMON_TIMEZONES,
  DOOR_POLICIES,
  RENEWAL_MODES,
  type TenantSettings,
  updateTenantSchema,
} from '@/shared';
import { HelpTip } from '@/components/help-tip';

import { BillingLinkCard } from './billing-link-card';
import { MessagingCard } from './messaging-card';
import { PaymentDetailsCard } from './payment-details-card';

export function SettingsPage() {
  const t = useTranslations('settings');
  const { data: settings, isPending } = useTenantSettings();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <BillingLinkCard />
      {isPending || !settings ? (
        <Skeleton className="h-[36rem] rounded-2xl" />
      ) : (
        <>
          <GeneralCard settings={settings} />
          <OpeningHoursCard />
          <DoorCard settings={settings} />
          <PaymentDetailsCard settings={settings} />
          <MessagingCard settings={settings} />
          <ImagesCard settings={settings} />
          <PublicCard settings={settings} />
        </>
      )}
    </div>
  );
}

/** Submit only what changed (the backend rejects a PATCH that changes nothing). */
function useSaveChanged<TIn extends FieldValues, TOut extends FieldValues>(
  form: UseFormReturn<TIn, unknown, TOut>,
) {
  const update = useUpdateTenant();
  const t = useTranslations('settings');
  return form.handleSubmit(async (values) => {
    const dirty = form.formState.dirtyFields as Record<string, unknown>;
    const changed = Object.fromEntries(Object.entries(values).filter(([k]) => dirty[k]));
    if (!Object.keys(changed).length) return;
    try {
      await update.mutateAsync(changed);
      form.reset(form.getValues()); // the saved values become the new "unchanged" state
      toast.success(t('saved'));
    } catch (err) {
      applyServerErrors(err, form.setError);
    }
  });
}

/* ─── Gym details ─────────────────────────────────────────────────────────── */

const generalSchema = updateTenantSchema.pick({
  name: true,
  phone: true,
  email: true,
  address: true,
  timezone: true,
  renewalMode: true,
  expiringSoonDays: true,
});
type GeneralIn = z.input<typeof generalSchema>;
type GeneralOut = z.output<typeof generalSchema>;

function GeneralCard({ settings: s }: { settings: TenantSettings }) {
  const t = useTranslations('settings.general');
  const th = useTranslations('help');
  const form = useForm<GeneralIn, unknown, GeneralOut>({
    resolver: zodResolver(generalSchema),
    defaultValues: {
      name: s.name,
      phone: formatPhone(s.phone),
      email: s.email,
      address: s.address ?? '',
      timezone: s.timezone,
      renewalMode: s.renewalMode,
      expiringSoonDays: s.expiringSoonDays,
    },
  });
  const {
    register,
    control,
    formState: { errors, isSubmitting, isDirty },
  } = form;
  const save = useSaveChanged(form);
  const zones = COMMON_TIMEZONES.includes(s.timezone as (typeof COMMON_TIMEZONES)[number])
    ? COMMON_TIMEZONES
    : [s.timezone, ...COMMON_TIMEZONES];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={save} noValidate>
          <FieldGroup>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="g-name">{t('name')}</FieldLabel>
              <Input id="g-name" {...register('name')} />
              <FieldError errors={[errors.name]} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field data-invalid={!!errors.phone}>
                <FieldLabel htmlFor="g-phone">{t('phone')}</FieldLabel>
                <PhoneInput id="g-phone" {...register('phone')} />
                <FieldError errors={[errors.phone]} />
              </Field>
              <Field data-invalid={!!errors.email}>
                <FieldLabel htmlFor="g-email">{t('email')}</FieldLabel>
                <Input id="g-email" type="email" {...register('email')} />
                <FieldError errors={[errors.email]} />
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="g-address">{t('address')}</FieldLabel>
              <Input id="g-address" {...register('address')} />
            </Field>
            <div className="grid gap-5 sm:grid-cols-2">
              <Controller
                control={control}
                name="timezone"
                render={({ field }) => (
                  <Field>
                    <FieldLabel htmlFor="g-tz">{t('timezone')}</FieldLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="g-tz" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {zones.map((z) => (
                          <SelectItem key={z} value={z}>
                            {z.replace('_', ' ')}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldDescription>{t('timezoneHint')}</FieldDescription>
                  </Field>
                )}
              />
              <Field data-invalid={!!errors.expiringSoonDays}>
                <FieldLabel htmlFor="g-expiring" className="flex items-center gap-1">
                  {t('expiringSoonDays')}
                </FieldLabel>
                <InputGroup>
                  <InputGroupInput
                    id="g-expiring"
                    type="number"
                    inputMode="numeric"
                    min={1}
                    max={60}
                    {...register('expiringSoonDays', { valueAsNumber: true })}
                  />
                  <InputGroupAddon align="inline-end">
                    <InputGroupText>{t('days')}</InputGroupText>
                  </InputGroupAddon>
                </InputGroup>
                <FieldDescription>{t('expiringSoonHint')}</FieldDescription>
                <FieldError errors={[errors.expiringSoonDays]} />
              </Field>
            </div>
            <Controller
              control={control}
              name="renewalMode"
              render={({ field }) => (
                <Field>
                  <FieldLabel className="flex items-center gap-1">
                    {t('renewalMode')} <HelpTip>{th('gym.renewalMode')}</HelpTip>
                  </FieldLabel>
                  <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
                    {RENEWAL_MODES.map((m) => (
                      <button
                        key={m}
                        type="button"
                        role="radio"
                        aria-checked={field.value === m}
                        onClick={() => field.onChange(m)}
                        className={cn(
                          'rounded-xl border p-3 text-left text-sm font-semibold transition-colors',
                          field.value === m
                            ? 'border-primary bg-accent ring-1 ring-primary'
                            : 'bg-card hover:border-brand-300',
                        )}
                      >
                        {t(`renewalModes.${m}`)}
                      </button>
                    ))}
                  </div>
                </Field>
              )}
            />
            <FormError message={errors.root?.server?.message} />
            <div className="flex justify-end">
              <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
                {t('save')}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

/* ─── Check-in at the door ────────────────────────────────────────────────── */

const doorSchema = updateTenantSchema.pick({
  checkInWhenExpired: true,
  checkInWhenOwing: true,
  checkInOutsideHours: true,
  checkInGraceMinutes: true,
});
type DoorIn = z.input<typeof doorSchema>;
type DoorOut = z.output<typeof doorSchema>;

/** What the check-in desk does when a member isn't covered, or owes money. */
function DoorCard({ settings: s }: { settings: TenantSettings }) {
  const t = useTranslations('settings.door');
  const form = useForm<DoorIn, unknown, DoorOut>({
    resolver: zodResolver(doorSchema),
    defaultValues: {
      checkInWhenExpired: s.checkInWhenExpired,
      checkInWhenOwing: s.checkInWhenOwing,
      checkInOutsideHours: s.checkInOutsideHours,
      checkInGraceMinutes: s.checkInGraceMinutes,
    },
  });
  const {
    control,
    register,
    formState: { errors, isSubmitting, isDirty },
  } = form;
  const save = useSaveChanged(form);

  const policy = (name: 'checkInWhenExpired' | 'checkInWhenOwing' | 'checkInOutsideHours') => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field>
          <FieldLabel className="flex items-center gap-1">{t(`${name}.label`)}</FieldLabel>
          <FieldDescription>{t(`${name}.hint`)}</FieldDescription>
          <div role="radiogroup" aria-label={t(`${name}.label`)} className="grid gap-2 sm:grid-cols-3">
            {DOOR_POLICIES.map((p) => (
              <button
                key={p}
                type="button"
                role="radio"
                aria-checked={field.value === p}
                onClick={() => field.onChange(p)}
                className={cn(
                  'rounded-xl border p-3 text-left transition-colors',
                  field.value === p
                    ? 'border-primary bg-accent ring-1 ring-primary'
                    : 'bg-card hover:border-brand-300',
                )}
              >
                <span className="block text-sm font-semibold">{t(`policies.${p}.label`)}</span>
                <span className="block text-caption text-muted-foreground">{t(`policies.${p}.hint`)}</span>
              </button>
            ))}
          </div>
        </Field>
      )}
    />
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('body')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={save} noValidate>
          <FieldGroup>
            {policy('checkInWhenExpired')}
            {policy('checkInWhenOwing')}
            {policy('checkInOutsideHours')}
            <Field data-invalid={!!errors.checkInGraceMinutes}>
              <FieldLabel htmlFor="d-grace" className="flex items-center gap-1">
                {t('grace')}
              </FieldLabel>
              <InputGroup className="max-w-48">
                <InputGroupInput
                  id="d-grace"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={180}
                  {...register('checkInGraceMinutes', { valueAsNumber: true })}
                />
                <InputGroupAddon align="inline-end">
                  <InputGroupText>{t('minutes')}</InputGroupText>
                </InputGroupAddon>
              </InputGroup>
              <FieldDescription>{t('graceHint')}</FieldDescription>
              <FieldError errors={[errors.checkInGraceMinutes]} />
            </Field>
            <FormError message={errors.root?.server?.message} />
            <div className="flex justify-end">
              <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
                {t('save')}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}

/* ─── Logo & cover ────────────────────────────────────────────────────────── */

function ImagesCard({ settings: s }: { settings: TenantSettings }) {
  const t = useTranslations('settings.images');
  const images = useTenantImages();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-6 sm:grid-cols-[auto_1fr]">
        <ImageSlot
          label={t('logo')}
          hint={t('logoHint')}
          url={s.logoUrl}
          shape="square"
          upload={images.uploadLogo}
          remove={images.removeLogo}
        />
        <ImageSlot
          label={t('cover')}
          hint={t('coverHint')}
          url={s.coverImageUrl}
          shape="wide"
          upload={images.uploadCover}
          remove={images.removeCover}
        />
      </CardContent>
    </Card>
  );
}

type Mut<V> = {
  mutate: (v: V, o?: { onSuccess?: () => void; onError?: (e: unknown) => void }) => void;
  isPending: boolean;
};

function ImageSlot({
  label,
  hint,
  url,
  shape,
  upload,
  remove,
}: {
  label: string;
  hint: string;
  url: string | null;
  shape: 'square' | 'wide';
  upload: Mut<File>;
  remove: Mut<void>;
}) {
  const t = useTranslations('settings.images');
  const input = useRef<HTMLInputElement>(null);
  const done = (key: 'uploaded' | 'removed') => ({
    onSuccess: () => toast.success(t(key)),
    onError: (e: unknown) => toast.error(errorMessage(e)),
  });
  return (
    <div className="space-y-2">
      <p className="font-bold">{label}</p>
      <div
        className={cn(
          'grid place-items-center overflow-hidden rounded-xl border border-dashed bg-muted',
          shape === 'square' ? 'size-32' : 'aspect-[3/1] w-full',
        )}
      >
        {url ? (
          // eslint-disable-next-line @next/next/no-img-element -- user uploads of unknown size, served by the API
          <img src={url} alt="" className="size-full object-cover" />
        ) : (
          <ImageIcon className="size-8 text-muted-foreground" />
        )}
      </div>
      <p className="max-w-xs text-caption text-muted-foreground">{hint}</p>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" loading={upload.isPending} onClick={() => input.current?.click()}>
          <Upload data-icon="inline-start" /> {url ? t('replace') : t('upload')}
        </Button>
        {url ? (
          <Button
            size="sm"
            variant="ghost"
            loading={remove.isPending}
            onClick={() => remove.mutate(undefined, done('removed'))}
          >
            <Trash2 data-icon="inline-start" /> {t('remove')}
          </Button>
        ) : null}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (file) upload.mutate(file, done('uploaded'));
        }}
      />
    </div>
  );
}

/* ─── Opening hours ───────────────────────────────────────────────────────── */

/**
 * The weekly schedule check-in and the public page both use. One branch (most gyms): edit it
 * here. Several: each branch's summary with a link to edit it on the Branches page.
 */
function OpeningHoursCard() {
  const t = useTranslations('openingHours');
  const { data: branches, isPending } = useBranches();
  const { save, saving } = useSaveHours();
  const summary = useHoursSummary();
  const active = (branches ?? []).filter((b) => b.status === 'ACTIVE');

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('body')}</CardDescription>
      </CardHeader>
      <CardContent>
        {isPending ? (
          <Skeleton className="h-16" />
        ) : active.length === 1 ? (
          <OpeningHoursEditor
            hours={active[0]!.hours}
            saving={saving}
            onSave={(days) =>
              save(active[0]!.id, days).then(
                () => toast.success(t('saved')),
                (err: unknown) => {
                  toast.error(errorMessage(err));
                  throw err;
                },
              )
            }
          />
        ) : active.length ? (
          <ul className="divide-y rounded-xl border">
            {active.map((b) => (
              <li key={b.id} className="flex items-center gap-3 px-3 py-3">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{b.name}</span>
                  <span className="block text-caption text-muted-foreground">
                    {isConfigured(b.hours) ? summary(toDays(b.hours)) : t('notSet')}
                  </span>
                </span>
                <Button asChild variant="outline" size="sm">
                  <Link href={{ pathname: '/branches', query: { branch: b.id, tab: 'hours', edit: 'true' } }}>
                    {t('editOnBranches')}
                  </Link>
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body text-muted-foreground">{t('noBranches')}</p>
        )}
      </CardContent>
    </Card>
  );
}

/* ─── Public page ─────────────────────────────────────────────────────────── */

const publicSchema = updateTenantSchema.pick({
  isListed: true,
  tagline: true,
  description: true,
  showPricesPublicly: true,
  city: true,
  district: true,
  sector: true,
  latitude: true,
  longitude: true,
});
type PublicIn = z.input<typeof publicSchema>;
type PublicOut = z.output<typeof publicSchema>;

function PublicCard({ settings: s }: { settings: TenantSettings }) {
  const t = useTranslations('settings.public');
  const form = useForm<PublicIn, unknown, PublicOut>({
    resolver: zodResolver(publicSchema),
    defaultValues: {
      isListed: s.isListed,
      tagline: s.tagline ?? '',
      description: s.description ?? '',
      showPricesPublicly: s.showPricesPublicly,
      city: s.city ?? '',
      district: s.district ?? '',
      sector: s.sector ?? '',
      latitude: s.latitude,
      longitude: s.longitude,
    },
  });
  const {
    register,
    control,
    setValue,
    getValues,
    formState: { errors, isSubmitting, isDirty },
  } = form;
  const save = useSaveChanged(form);
  const [latitude, longitude] = useWatch({ control, name: ['latitude', 'longitude'] });
  const location = latitude != null && longitude != null ? { latitude, longitude } : null;

  const toggle = (name: 'isListed' | 'showPricesPublicly', label: string) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field orientation="horizontal">
          <FieldContent>
            <FieldLabel htmlFor={`p-${name}`}>{label}</FieldLabel>
          </FieldContent>
          <Switch id={`p-${name}`} checked={!!field.value} onCheckedChange={field.onChange} />
        </Field>
      )}
    />
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('body')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={save} noValidate>
          <FieldGroup>
            <div className="space-y-2">
              {toggle('isListed', t('isListed'))}
              <ListingStatusNotice isListed={s.isListed} listing={s.listing} compact />
            </div>
            <Field>
              <FieldLabel htmlFor="p-tagline">{t('tagline')}</FieldLabel>
              <Input id="p-tagline" placeholder={t('taglinePlaceholder')} {...register('tagline')} />
            </Field>
            <Field>
              <FieldLabel htmlFor="p-description">{t('description')}</FieldLabel>
              <Textarea id="p-description" rows={4} {...register('description')} />
            </Field>
            {toggle('showPricesPublicly', t('showPrices'))}
            <div className="grid gap-5 sm:grid-cols-3">
              <Field>
                <FieldLabel htmlFor="p-city">{t('city')}</FieldLabel>
                <Input id="p-city" {...register('city')} />
              </Field>
              <Field>
                <FieldLabel htmlFor="p-district">{t('district')}</FieldLabel>
                <Input id="p-district" {...register('district')} />
              </Field>
              <Field>
                <FieldLabel htmlFor="p-sector">{t('sector')}</FieldLabel>
                <Input id="p-sector" {...register('sector')} />
              </Field>
            </div>
            <Field data-invalid={!!errors.latitude || !!errors.longitude}>
              <FieldLabel>{t('location')}</FieldLabel>
              <LocationPicker
                label={t('location')}
                value={location}
                onChange={(v) => {
                  setValue('latitude', v?.latitude ?? null, { shouldDirty: true });
                  setValue('longitude', v?.longitude ?? null, { shouldDirty: true });
                }}
                onPlaceResolved={(place) => {
                  if (!getValues('city') && place.city) setValue('city', place.city, { shouldDirty: true });
                  if (!getValues('district') && place.district) {
                    setValue('district', place.district.replace(/ District$/, ''), { shouldDirty: true });
                  }
                }}
              />
              <FieldError errors={[errors.latitude, errors.longitude]} />
            </Field>
            <FormError message={errors.root?.server?.message} />
            <div className="flex justify-end">
              <Button type="submit" loading={isSubmitting} disabled={!isDirty}>
                {t('save')}
              </Button>
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
