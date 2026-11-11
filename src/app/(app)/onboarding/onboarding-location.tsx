'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import { type z } from 'zod';

import { FormError } from '@/components/form-error';
import { LocationPicker } from '@/components/map';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useCan, useMe } from '@/features/auth/queries';
import { useTenantSettings, useUpdateTenant } from '@/features/tenant/queries';
import { applyServerErrors } from '@/lib/forms';
import { updateTenantSchema } from '@/shared';

// The location part of the shared gym settings schema.
const schema = updateTenantSchema
  .pick({ city: true, district: true, sector: true, latitude: true, longitude: true, isListed: true })
  .refine((v) => v.latitude != null && v.longitude != null, {
    path: ['latitude'],
    message: 'Drop a pin on your gym’s entrance (or skip for now)',
  });
type FormIn = z.input<typeof schema>;
type FormOut = z.output<typeof schema>;

/** First step after registering: put the gym on the map (PATCH /tenant). */
export function OnboardingLocation() {
  const t = useTranslations('onboarding');
  const tc = useTranslations('common');
  const router = useRouter();
  const { data: me } = useMe();
  const canManage = useCan('settings.manage');
  const settings = useTenantSettings();
  const update = useUpdateTenant();

  const {
    register,
    control,
    setValue,
    getValues,
    reset,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(schema),
    defaultValues: { city: '', district: '', sector: '', latitude: null, longitude: null, isListed: true },
  });

  // Prefill once the gym's current settings arrive.
  const loaded = settings.data;
  useEffect(() => {
    if (!loaded) return;
    reset({
      city: loaded.city ?? '',
      district: loaded.district ?? '',
      sector: loaded.sector ?? '',
      latitude: loaded.latitude,
      longitude: loaded.longitude,
      isListed: loaded.latitude === null ? true : loaded.isListed,
    });
  }, [loaded, reset]);

  const [latitude, longitude] = useWatch({ control, name: ['latitude', 'longitude'] });
  const location = latitude != null && longitude != null ? { latitude, longitude } : null;

  if (!canManage) {
    return (
      <Alert variant="info">
        <AlertDescription>{t('noPermission')}</AlertDescription>
      </Alert>
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      await update.mutateAsync(values);
      toast.success(t('saved'));
      router.push('/dashboard');
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <header className="space-y-2">
        <p className="overline">{t('eyebrow')}</p>
        <h1 className="text-h1">{t('title', { gym: me?.tenant?.name ?? '' })}</h1>
        <p className="text-body text-muted-foreground">{t('subtitle')}</p>
      </header>

      {settings.isPending ? (
        <Skeleton className="h-[32rem] rounded-2xl" />
      ) : (
        <Card>
          <CardContent>
            <form onSubmit={onSubmit} noValidate>
              <FieldGroup>
                <Field data-invalid={!!errors.latitude}>
                  <LocationPicker
                    label={t('title', { gym: me?.tenant?.name ?? '' })}
                    value={location}
                    invalid={!!errors.latitude || !!errors.longitude}
                    onChange={(v) => {
                      setValue('latitude', v?.latitude ?? null, { shouldDirty: true, shouldValidate: true });
                      setValue('longitude', v?.longitude ?? null, {
                        shouldDirty: true,
                        shouldValidate: true,
                      });
                    }}
                    onPlaceResolved={(place) => {
                      if (!getValues('city') && place.city)
                        setValue('city', place.city, { shouldDirty: true });
                      if (!getValues('district') && place.district) {
                        setValue('district', place.district.replace(/ District$/, ''), { shouldDirty: true });
                      }
                    }}
                  />
                  <FieldError errors={[errors.latitude, errors.longitude]} />
                </Field>

                <div className="grid gap-5 sm:grid-cols-3">
                  <Field data-invalid={!!errors.city}>
                    <FieldLabel htmlFor="city">{t('city')}</FieldLabel>
                    <Input id="city" placeholder={t('cityPlaceholder')} {...register('city')} />
                    <FieldError errors={[errors.city]} />
                  </Field>
                  <Field data-invalid={!!errors.district}>
                    <FieldLabel htmlFor="district">{t('district')}</FieldLabel>
                    <Input id="district" {...register('district')} />
                    <FieldError errors={[errors.district]} />
                  </Field>
                  <Field data-invalid={!!errors.sector}>
                    <FieldLabel htmlFor="sector">{t('sector')}</FieldLabel>
                    <Input id="sector" {...register('sector')} />
                    <FieldError errors={[errors.sector]} />
                  </Field>
                </div>

                <Controller
                  control={control}
                  name="isListed"
                  render={({ field }) => (
                    <Field orientation="horizontal" className="rounded-xl bg-muted p-4">
                      <FieldContent>
                        <FieldLabel htmlFor="isListed">{t('listed')}</FieldLabel>
                        <FieldDescription>{t('listedHint')}</FieldDescription>
                      </FieldContent>
                      <Switch id="isListed" checked={!!field.value} onCheckedChange={field.onChange} />
                    </Field>
                  )}
                />

                <FormError message={errors.root?.server?.message} />

                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                  <Button asChild variant="ghost">
                    <Link href="/dashboard">{tc('skip')}</Link>
                  </Button>
                  <Button type="submit" loading={isSubmitting}>
                    {t('submit')}
                  </Button>
                </div>
              </FieldGroup>
            </form>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
