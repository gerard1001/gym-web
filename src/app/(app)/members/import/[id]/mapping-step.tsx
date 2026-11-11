'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { FormError } from '@/components/form-error';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useBranches } from '@/features/branches/queries';
import type { ImportMappingInput } from '@/features/imports/api';
import { useImportRows, useImportSuggestion, useSetImportMapping } from '@/features/imports/queries';
import { errorMessage } from '@/lib/api/errors';
import { IMPORT_FIELDS, type ImportField, type ImportJobDetail } from '@/shared';

const REQUIRED: ImportField[] = ['fullName', 'phone'];
const NONE = '__none__';

/** Field groups as the user thinks about them. */
const GROUPS: { key: 'member' | 'membership' | 'payment'; fields: ImportField[] }[] = [
  { key: 'member', fields: IMPORT_FIELDS.slice(0, IMPORT_FIELDS.indexOf('plan')) },
  { key: 'membership', fields: ['plan', 'startDate', 'endDate', 'price'] },
  { key: 'payment', fields: ['amountPaid', 'paymentMethod', 'paymentDate', 'paymentReference'] },
];

type Options = Pick<ImportMappingInput, 'dateOrder' | 'duplicates' | 'branchId'>;

/** Which column holds which field, plus how to read dates and what to do with duplicates. */
export function MappingStep({ job, onDone }: { job: ImportJobDetail; onDone: () => void }) {
  const t = useTranslations('imports.mapping');
  const tf = useTranslations('imports.fields');
  const { data: suggestion = {} } = useImportSuggestion(job.id);
  const { data: sample } = useImportRows(job.id, { pageSize: 3 });
  const { data: branches = [] } = useBranches();
  const save = useSetImportMapping(job.id);
  const [mapping, setMapping] = useState<Partial<Record<ImportField, string | null>>>(
    () => job.mapping ?? suggestion,
  );
  const [options, setOptions] = useState<Options>({
    dateOrder: job.options?.dateOrder ?? 'DMY',
    duplicates: job.options?.duplicates ?? 'SKIP',
    branchId: job.options?.branchId ?? null,
  });
  const missing = REQUIRED.filter((f) => !mapping[f]);
  const used = new Map<string, ImportField>();
  for (const f of IMPORT_FIELDS) if (mapping[f]) used.set(mapping[f]!, f);
  const example = (header: string | null | undefined) =>
    header ? sample?.items.map((r) => r.raw[header]).find((v) => v && v.trim()) : undefined;

  const submit = () =>
    save.mutate({ mapping, ...options, plans: job.options?.plans ?? [] }, { onSuccess: onDone });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t('title')}</CardTitle>
          <CardDescription>{t('subtitle', { count: job.headers.length })}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-8">
          {GROUPS.map((g) => (
            <section key={g.key} className="space-y-3">
              <p className="overline">{t(`groups.${g.key}`)}</p>
              <div className="grid gap-4 sm:grid-cols-2">
                {g.fields.map((f) => {
                  const value = mapping[f] ?? null;
                  const eg = example(value);
                  return (
                    <Field key={f} data-invalid={REQUIRED.includes(f) && !value && save.isError}>
                      <FieldLabel htmlFor={`map-${f}`}>
                        {tf(f)}
                        {REQUIRED.includes(f) ? <span className="text-destructive">*</span> : null}
                      </FieldLabel>
                      <Select
                        value={value ?? NONE}
                        onValueChange={(v) => setMapping((m) => ({ ...m, [f]: v === NONE ? null : v }))}
                      >
                        <SelectTrigger id={`map-${f}`} className="w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NONE}>{t('notInFile')}</SelectItem>
                          {job.headers.map((h) => (
                            <SelectItem key={h} value={h}>
                              {h}
                              {used.get(h) && used.get(h) !== f ? ` (${tf(used.get(h)!)})` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {eg ? (
                        <FieldDescription className="truncate">
                          {t('example', { value: eg })}
                        </FieldDescription>
                      ) : null}
                    </Field>
                  );
                })}
              </div>
            </section>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('optionsTitle')}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <Field>
            <FieldLabel>{t('dateOrder')}</FieldLabel>
            <ToggleGroup
              type="single"
              variant="outline"
              className="flex-wrap"
              value={options.dateOrder}
              onValueChange={(v) => v && setOptions((o) => ({ ...o, dateOrder: v as Options['dateOrder'] }))}
            >
              {(['DMY', 'MDY', 'YMD'] as const).map((d) => (
                <ToggleGroupItem key={d} value={d} className="px-3">
                  {t(`dateOrders.${d}`)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <FieldDescription>{t('dateOrderHint')}</FieldDescription>
          </Field>
          <Field>
            <FieldLabel>{t('duplicates')}</FieldLabel>
            <ToggleGroup
              type="single"
              variant="outline"
              className="flex-wrap"
              value={options.duplicates}
              onValueChange={(v) =>
                v && setOptions((o) => ({ ...o, duplicates: v as Options['duplicates'] }))
              }
            >
              <ToggleGroupItem value="SKIP" className="px-3">
                {t('duplicatesSkip')}
              </ToggleGroupItem>
              <ToggleGroupItem value="IMPORT" className="px-3">
                {t('duplicatesImport')}
              </ToggleGroupItem>
            </ToggleGroup>
            <FieldDescription>{t('duplicatesHint')}</FieldDescription>
          </Field>
          {branches.length > 1 ? (
            <Field>
              <FieldLabel htmlFor="map-branch">{t('branch')}</FieldLabel>
              <Select
                value={options.branchId ?? NONE}
                onValueChange={(v) => setOptions((o) => ({ ...o, branchId: v === NONE ? null : v }))}
              >
                <SelectTrigger id="map-branch" className="w-full sm:w-72">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>{t('noBranch')}</SelectItem>
                  {branches.map((b) => (
                    <SelectItem key={b.id} value={b.id}>
                      {b.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldDescription>{t('branchHint')}</FieldDescription>
            </Field>
          ) : null}
        </CardContent>
      </Card>

      <FormError message={save.error ? errorMessage(save.error) : undefined} />
      <div className="flex flex-wrap items-center justify-end gap-3">
        {missing.length ? (
          <span className="text-caption text-muted-foreground">
            {t('missing', { fields: missing.map((f) => tf(f)).join(', ') })}
          </span>
        ) : null}
        <Button size="lg" disabled={missing.length > 0} loading={save.isPending} onClick={submit}>
          {t('check', { count: job.counts.total })}
        </Button>
      </div>
    </div>
  );
}
