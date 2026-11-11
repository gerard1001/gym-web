'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { LocationPicker } from '@/components/map';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { branchSchema } from '@/shared';

type FormIn = z.input<typeof branchSchema>;
type FormOut = z.output<typeof branchSchema>;

/** Uses the backend's own `branchSchema`; latitude/longitude come from the map, never typed in. */
export function BranchFormDemo() {
  const {
    register,
    control,
    setValue,
    getValues,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(branchSchema),
    defaultValues: { name: '', address: '', district: '', latitude: null, longitude: null },
  });
  const [latitude, longitude] = useWatch({ control, name: ['latitude', 'longitude'] });
  const location = latitude != null && longitude != null ? { latitude, longitude } : null;

  const onSubmit = handleSubmit(async (values) => {
    await new Promise((r) => setTimeout(r, 600)); // pretend POST /api/branches
    toast.success('Branch saved', {
      description: values.latitude
        ? `${values.name} · ${values.latitude.toFixed(5)}, ${values.longitude?.toFixed(5)}`
        : `${values.name} · no location`,
    });
  });

  return (
    <form onSubmit={onSubmit} noValidate className="rounded-2xl bg-card p-5 ring-1 ring-foreground/8 sm:p-6">
      <FieldGroup>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field data-invalid={!!errors.name} className="sm:col-span-2">
            <FieldLabel htmlFor="branch-name">Branch name *</FieldLabel>
            <Input
              id="branch-name"
              placeholder="Kimihurura"
              aria-invalid={!!errors.name}
              {...register('name')}
            />
            <FieldError errors={[errors.name]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="branch-address">Address</FieldLabel>
            <Input id="branch-address" placeholder="KG 7 Ave, Kigali" {...register('address')} />
          </Field>
          <Field>
            <FieldLabel htmlFor="branch-district">District</FieldLabel>
            <Input id="branch-district" placeholder="Gasabo" {...register('district')} />
          </Field>
        </div>

        <Field data-invalid={!!errors.latitude || !!errors.longitude}>
          <FieldLabel>Location on the map</FieldLabel>
          <FieldDescription>
            Shown on the gym’s public page and used for “gyms near me”. Address and district fill in from the
            pin when empty.
          </FieldDescription>
          <LocationPicker
            label="Branch location"
            value={location}
            invalid={!!errors.latitude || !!errors.longitude}
            onChange={(v) => {
              setValue('latitude', v?.latitude ?? null, { shouldDirty: true, shouldValidate: true });
              setValue('longitude', v?.longitude ?? null, { shouldDirty: true, shouldValidate: true });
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
          <FieldError errors={[errors.latitude, errors.longitude]} />
        </Field>

        <div className="flex justify-end">
          <Button type="submit" loading={isSubmitting}>
            Save branch
          </Button>
        </div>
      </FieldGroup>
    </form>
  );
}
