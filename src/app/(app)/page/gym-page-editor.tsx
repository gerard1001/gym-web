'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ExternalLink, Settings } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { AMENITY_ICONS } from '@/components/gym-page/amenity-icon';
import { ListingStatusNotice } from '@/components/gym-page/listing-status';
import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { PhoneInput } from '@/components/phone-input';
import { TagInput } from '@/components/tag-input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useGymPage, useGymPageMutations } from '@/features/gym-page/queries';
import { DEFAULT_ACCENT, accentFor, isUsableAccent } from '@/lib/brand-color';
import { formatPhone } from '@/lib/format';
import { errorMessage } from '@/lib/api/errors';
import { applyServerErrors } from '@/lib/forms';
import { cn } from '@/lib/utils';
import { GYM_AMENITIES, GYM_SOCIAL_NETWORKS, type GymPageEditor, gymPageSchema } from '@/shared';

import { AddressSection } from './address-section';
import { EventsSection } from './events-section';
import { PhotosSection } from './photos-section';
import { PostsSection } from './posts-section';
import { TeamSection } from './team-section';

const TABS = ['page', 'posts', 'events'] as const;

/** "My gym page": what visitors see on the public gym page, plus posts for visitors and members. */
export function GymPageEditorScreen() {
  const t = useTranslations('gymPage');
  const { data, isPending } = useGymPage();
  const { resubmitListing: resubmit } = useGymPageMutations();
  const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(TABS).withDefault('page'));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          data ? (
            <>
              <Button asChild variant="ghost">
                <Link href="/settings">
                  <Settings data-icon="inline-start" /> {t('basics')}
                </Link>
              </Button>
              <Button asChild variant="outline">
                <a href={data.publicUrl} target="_blank" rel="noreferrer">
                  <ExternalLink data-icon="inline-start" /> {t('viewPage')}
                </a>
              </Button>
            </>
          ) : null
        }
      />
      {data ? (
        <ListingStatusNotice
          isListed={data.isListed}
          listing={data.listing}
          onResubmit={() =>
            resubmit.mutate(undefined, {
              onSuccess: () => toast.success(t('resubmitted')),
              onError: (e) => toast.error(errorMessage(e)),
            })
          }
          resubmitting={resubmit.isPending}
        />
      ) : null}
      {isPending || !data ? (
        <Skeleton className="h-[36rem] rounded-2xl" />
      ) : (
        <Tabs
          value={tab}
          onValueChange={(v) => void setTab(v === 'page' ? null : (v as (typeof TABS)[number]))}
        >
          <TabsList>
            <TabsTrigger value="page">{t('tabs.page')}</TabsTrigger>
            <TabsTrigger value="events">{t('tabs.events')}</TabsTrigger>
            <TabsTrigger value="posts">
              {t('tabs.posts')}
              {data.posts.published ? <Badge variant="secondary">{data.posts.published}</Badge> : null}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="page" className="space-y-6 pt-4">
            <AddressSection editor={data} />
            <DetailsForm editor={data} />
            <PhotosSection editor={data} />
            <TeamSection editor={data} />
          </TabsContent>
          <TabsContent value="events" className="pt-4">
            <EventsSection />
          </TabsContent>
          <TabsContent value="posts" className="pt-4">
            <PostsSection editor={data} />
          </TabsContent>
        </Tabs>
      )}
    </div>
  );
}

type FormIn = z.input<typeof gymPageSchema>;
type FormOut = z.output<typeof gymPageSchema>;

/** Amenities, activities, links and colour: one form, one Save. */
function DetailsForm({ editor }: { editor: GymPageEditor }) {
  const t = useTranslations('gymPage');
  const ta = useTranslations('gymPage.amenities');
  const { update } = useGymPageMutations();
  const s = editor.socialLinks;
  const form = useForm<FormIn, unknown, FormOut>({
    resolver: zodResolver(gymPageSchema),
    defaultValues: {
      amenities: editor.amenities,
      activities: editor.activities,
      brandColor: editor.brandColor,
      socialLinks: {
        instagram: s.instagram ?? null,
        facebook: s.facebook ?? null,
        tiktok: s.tiktok ?? null,
        x: s.x ?? null,
        youtube: s.youtube ?? null,
        website: s.website ?? null,
        whatsapp: s.whatsapp ? formatPhone(s.whatsapp) : '',
      },
    },
  });
  const { control, register, handleSubmit, setError, reset, getValues, formState } = form;
  const { errors, isSubmitting, isDirty } = formState;
  const color = useWatch({ control, name: 'brandColor' });
  const nullIfEmpty = (v: unknown) => (typeof v === 'string' && v.trim() === '' ? null : v);

  const save = handleSubmit(async (values) => {
    try {
      await update.mutateAsync(values);
      reset(getValues());
      toast.success(t('saved'));
    } catch (e) {
      applyServerErrors(e, setError);
    }
  });

  return (
    <form onSubmit={save} noValidate className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('amenitiesTitle')}</CardTitle>
          <CardDescription>{t('amenitiesBody')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Controller
            control={control}
            name="amenities"
            render={({ field }) => {
              const on = new Set(field.value ?? []);
              return (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {GYM_AMENITIES.map((a) => {
                    const Icon = AMENITY_ICONS[a];
                    const checked = on.has(a);
                    return (
                      <button
                        key={a}
                        type="button"
                        role="checkbox"
                        aria-checked={checked}
                        onClick={() => field.onChange(checked ? [...on].filter((x) => x !== a) : [...on, a])}
                        className={cn(
                          'flex items-center gap-2 rounded-xl p-2.5 text-left text-body ring-1 ring-border transition-colors',
                          checked ? 'bg-accent font-semibold ring-2 ring-primary' : 'hover:bg-muted',
                        )}
                      >
                        <Icon
                          className={cn(
                            'size-4 shrink-0',
                            checked ? 'text-primary' : 'text-muted-foreground',
                          )}
                        />
                        {ta(a)}
                      </button>
                    );
                  })}
                </div>
              );
            }}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('activitiesTitle')}</CardTitle>
          <CardDescription>{t('activitiesBody')}</CardDescription>
        </CardHeader>
        <CardContent>
          <Controller
            control={control}
            name="activities"
            render={({ field }) => (
              <Field data-invalid={!!errors.activities}>
                <TagInput
                  value={field.value ?? []}
                  onChange={field.onChange}
                  max={12}
                  placeholder={t('activitiesPlaceholder')}
                  removeLabel={(tag) => t('removeTag', { tag })}
                />
                <FieldError errors={[errors.activities as { message?: string } | undefined]} />
              </Field>
            )}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('linksTitle')}</CardTitle>
          <CardDescription>{t('linksBody')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            {GYM_SOCIAL_NETWORKS.map((n) => (
              <Field key={n} data-invalid={!!errors.socialLinks?.[n]}>
                <FieldLabel htmlFor={`sl-${n}`}>{t(`networks.${n}`)}</FieldLabel>
                <Input
                  id={`sl-${n}`}
                  type="url"
                  inputMode="url"
                  placeholder={t(`networkPlaceholders.${n}`)}
                  {...register(`socialLinks.${n}`, { setValueAs: nullIfEmpty })}
                />
                <FieldError errors={[errors.socialLinks?.[n]]} />
              </Field>
            ))}
            <Field data-invalid={!!errors.socialLinks?.whatsapp}>
              <FieldLabel htmlFor="sl-whatsapp">{t('networks.whatsapp')}</FieldLabel>
              <PhoneInput id="sl-whatsapp" {...register('socialLinks.whatsapp')} />
              <FieldError errors={[errors.socialLinks?.whatsapp]} />
            </Field>
          </div>
          <Controller
            control={control}
            name="brandColor"
            render={({ field }) => (
              <Field data-invalid={!!errors.brandColor}>
                <FieldLabel htmlFor="brand-color">{t('color')}</FieldLabel>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="color"
                    aria-label={t('color')}
                    value={field.value ?? DEFAULT_ACCENT}
                    onChange={(e) => field.onChange(e.target.value)}
                    className="size-10 cursor-pointer rounded-lg border-0 bg-transparent p-0"
                  />
                  <Input
                    id="brand-color"
                    value={field.value ?? ''}
                    onChange={(e) => field.onChange(e.target.value || null)}
                    placeholder={DEFAULT_ACCENT}
                    className="w-32 font-mono"
                  />
                  <span
                    className="rounded-full px-3 py-1 text-caption font-bold text-white"
                    style={{ background: accentFor(color) }}
                  >
                    {t('colorSample')}
                  </span>
                  {field.value ? (
                    <Button type="button" variant="ghost" size="sm" onClick={() => field.onChange(null)}>
                      {t('colorReset')}
                    </Button>
                  ) : null}
                </div>
                <FieldDescription>
                  {color && !isUsableAccent(color) ? t('colorTooLight') : t('colorHint')}
                </FieldDescription>
                <FieldError errors={[errors.brandColor]} />
              </Field>
            )}
          />
        </CardContent>
      </Card>

      <FormError message={errors.root?.server?.message} />
      <div className="sticky bottom-20 z-10 flex justify-end lg:bottom-4">
        <Button type="submit" loading={isSubmitting} disabled={!isDirty} className="shadow-lg">
          {t('save')}
        </Button>
      </div>
    </form>
  );
}
