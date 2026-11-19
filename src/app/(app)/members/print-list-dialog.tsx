'use client';

import { Download, ExternalLink, Printer } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { LanguageSelect } from '@/components/language-select';
import { ResponsiveDialog } from '@/components/responsive-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useBranches } from '@/features/branches/queries';
import { type MemberPrintQuery, memberPrintUrl } from '@/features/members/queries';
import type { Language } from '@/shared';

const WHICH = ['covered', 'expiring', 'expired', 'all'] as const;
const SORTS = ['name', 'number', 'validUntil'] as const;
const TICKS = [0, 3, 5, 7] as const;
const ORIENTATIONS = ['auto', 'portrait', 'landscape'] as const;

/**
 * "Print list": a PDF of members for the desk when the power or internet is down, optionally with
 * tick boxes for a paper check-in log (entered later as missed visits).
 */
export function PrintListDialog() {
  const t = useTranslations('members.print');
  const { data: branches = [] } = useBranches();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState<
    Required<Pick<MemberPrintQuery, 'which' | 'sort' | 'ticks' | 'orientation'>> & {
      branchId?: string;
      language?: Language;
    }
  >({
    which: 'covered',
    sort: 'name',
    ticks: 0,
    orientation: 'auto',
  });
  const url = memberPrintUrl({
    ...query,
    ticks: query.ticks || undefined,
    orientation: query.orientation === 'auto' ? undefined : query.orientation,
  });
  const set = (patch: Partial<typeof query>) => setQuery((q) => ({ ...q, ...patch }));

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <Button variant="ghost">
          <Printer data-icon="inline-start" /> {t('button')}
        </Button>
      }
      title={t('title')}
      description={t('subtitle')}
      footer={
        <>
          <Button asChild variant="outline">
            <a href={url} download onClick={() => setOpen(false)}>
              <Download data-icon="inline-start" /> {t('download')}
            </a>
          </Button>
          <Button asChild>
            <a href={url} target="_blank" rel="noreferrer" onClick={() => setOpen(false)}>
              <ExternalLink data-icon="inline-start" /> {t('open')}
            </a>
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field>
          <FieldLabel>{t('which')}</FieldLabel>
          <ToggleGroup
            type="single"
            variant="outline"
            className="flex-wrap"
            value={query.which}
            onValueChange={(v) => v && set({ which: v as (typeof WHICH)[number] })}
          >
            {WHICH.map((w) => (
              <ToggleGroupItem key={w} value={w} className="px-3">
                {t(`whichOptions.${w}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="pl-sort">{t('sort')}</FieldLabel>
            <Select value={query.sort} onValueChange={(v) => set({ sort: v as (typeof SORTS)[number] })}>
              <SelectTrigger id="pl-sort" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORTS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {t(`sorts.${s}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
          {branches.length > 1 ? (
            <Field>
              <FieldLabel htmlFor="pl-branch">{t('branch')}</FieldLabel>
              <Select
                value={query.branchId ?? 'all'}
                onValueChange={(v) => set({ branchId: v === 'all' ? undefined : v })}
              >
                <SelectTrigger id="pl-branch" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('allBranches')}</SelectItem>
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
            <FieldLabel htmlFor="pl-language">{t('language')}</FieldLabel>
            <LanguageSelect
              id="pl-language"
              value={query.language ?? null}
              onChange={(language) => set({ language: language ?? undefined })}
              unsetLabel={t('languageMine')}
            />
          </Field>
        </div>
        <Field>
          <FieldLabel>{t('ticks')}</FieldLabel>
          <ToggleGroup
            type="single"
            variant="outline"
            className="flex-wrap"
            value={String(query.ticks)}
            onValueChange={(v) => v && set({ ticks: Number(v) })}
          >
            {TICKS.map((n) => (
              <ToggleGroupItem key={n} value={String(n)} className="px-3">
                {n === 0 ? t('noTicks') : t('tickCount', { count: n })}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </Field>
        <Field>
          <FieldLabel>{t('paper')}</FieldLabel>
          <ToggleGroup
            type="single"
            variant="outline"
            className="flex-wrap"
            value={query.orientation}
            onValueChange={(v) => v && set({ orientation: v as (typeof ORIENTATIONS)[number] })}
          >
            {ORIENTATIONS.map((o) => (
              <ToggleGroupItem key={o} value={o} className="px-3">
                {t(`orientations.${o}`)}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
          <FieldDescription>{t(`orientationHints.${query.orientation}`)}</FieldDescription>
        </Field>
        <Alert variant="info">
          <Printer />
          <AlertDescription>{t('hint')}</AlertDescription>
        </Alert>
      </div>
    </ResponsiveDialog>
  );
}
