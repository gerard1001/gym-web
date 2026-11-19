'use client';

import { CircleCheck, CircleX, Download, Link2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group';
import { Spinner } from '@/components/ui/spinner';
import { PAGE_QR_URL, useGymPageMutations, useSlugCheck } from '@/features/gym-page/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { errorMessage, isApiError } from '@/lib/api/errors';
import type { GymPageEditor } from '@/shared';

/** The part of the public link before the address, e.g. "gympin.app/gyms/". */
function hostPrefix(publicUrl: string, slug: string) {
  return publicUrl.replace(/^https?:\/\//, '').replace(new RegExp(`${slug}/?$`), '');
}

/**
 * The page's address (gympin.app/gyms/<slug>), checked live while typing. Old addresses keep
 * working (they redirect), so a change never breaks printed posters or shared links.
 */
export function AddressSection({ editor }: { editor: GymPageEditor }) {
  const t = useTranslations('gymPage.address');
  const { setSlug } = useGymPageMutations();
  const [slug, setSlugText] = useState(editor.slug);
  const typed = slug.trim().toLowerCase();
  const debounced = useDebouncedValue(typed, 300);
  const changed = debounced !== editor.slug;
  const { data: check, isFetching } = useSlugCheck(debounced, changed);
  const settled = debounced === typed;
  const ok = changed && settled && !!check?.available && check.slug === debounced;
  const prefix = hostPrefix(editor.publicUrl, editor.slug);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Link2 className="size-4 text-muted-foreground" /> {t('title')}
        </CardTitle>
        <CardDescription>{t('body')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <Field data-invalid={changed && settled && check && !check.available ? true : undefined}>
          <FieldLabel htmlFor="page-slug">{t('label')}</FieldLabel>
          <div className="flex flex-col gap-2 sm:flex-row">
            <InputGroup className="sm:max-w-lg">
              <InputGroupAddon>
                <InputGroupText className="font-normal text-muted-foreground">{prefix}</InputGroupText>
              </InputGroupAddon>
              <InputGroupInput
                id="page-slug"
                value={slug}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onChange={(e) => setSlugText(e.target.value.toLowerCase().replace(/\s+/g, '-'))}
              />
            </InputGroup>
            <Button
              disabled={!ok}
              loading={setSlug.isPending}
              onClick={() =>
                setSlug.mutate(debounced, {
                  onSuccess: () => toast.success(t('saved')),
                  onError: (e) =>
                    toast.error(
                      isApiError(e) && e.code === 'SLUG_TAKEN'
                        ? (e.fieldErrors.slug ?? errorMessage(e))
                        : errorMessage(e),
                    ),
                })
              }
            >
              {t('save')}
            </Button>
          </div>
          {changed && typed.length >= 3 ? (
            <p className="flex items-center gap-1.5 text-caption font-semibold" aria-live="polite">
              {!settled || isFetching ? (
                <>
                  <Spinner className="size-3.5" /> {t('checking')}
                </>
              ) : check?.available ? (
                <span className="flex items-center gap-1.5 text-success-soft-foreground">
                  <CircleCheck className="size-3.5" /> {t('available', { url: `${prefix}${check.slug}` })}
                </span>
              ) : check ? (
                <span className="flex items-center gap-1.5 text-destructive-soft-foreground">
                  <CircleX className="size-3.5" /> {check.reason}
                </span>
              ) : null}
            </p>
          ) : (
            <FieldDescription>{t('hint')}</FieldDescription>
          )}
        </Field>

        {editor.oldAddresses.length ? (
          <div className="space-y-1">
            <p className="text-caption font-semibold">{t('oldTitle')}</p>
            <ul className="flex flex-wrap gap-2">
              {editor.oldAddresses.map((a) => (
                <li key={a} className="rounded-full bg-muted px-3 py-1 font-mono text-caption">
                  {prefix}
                  {a}
                </li>
              ))}
            </ul>
            <p className="text-caption text-muted-foreground">{t('oldHint')}</p>
          </div>
        ) : null}

        <Button asChild variant="outline">
          <a href={PAGE_QR_URL} download={`${editor.slug}-qr.png`}>
            <Download data-icon="inline-start" /> {t('qr')}
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
