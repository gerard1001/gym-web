'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { ImportRowStatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useUpdateImportRow } from '@/features/imports/queries';
import { errorMessage } from '@/lib/api/errors';
import { IMPORT_FIELDS, type ImportField, type ImportJobDetail, type ImportRowView } from '@/shared';

/** The cell text for a field: a typed-in fix, else what the sheet says. */
export function cellValue(row: ImportRowView, field: ImportField, job: ImportJobDetail) {
  if (row.overrides && field in row.overrides) return row.overrides[field] ?? '';
  const header = job.mapping?.[field];
  return header ? (row.raw[header] ?? '') : '';
}

/** Fix a row's cells as you would in the sheet; it's checked again on save. */
export function RowFixDialog({
  job,
  row: initial,
  onClose,
}: {
  job: ImportJobDetail;
  row: ImportRowView;
  onClose: () => void;
}) {
  const t = useTranslations('imports.fix');
  const tf = useTranslations('imports.fields');
  const tc = useTranslations('common');
  const update = useUpdateImportRow(job.id);
  const [row, setRow] = useState(initial);
  // mapped fields, plus any field with a problem even if it isn't in the file
  const fields = IMPORT_FIELDS.filter((f) => job.mapping?.[f] || row.errors?.[f]);
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((f) => [f, cellValue(initial, f, job)])),
  );

  const save = () => {
    const changed = Object.fromEntries(
      Object.entries(values).filter(([f, v]) => v !== cellValue(row, f as ImportField, job)),
    );
    if (!Object.keys(changed).length) return onClose();
    update.mutate(
      { rowNumber: row.rowNumber, body: { values: changed } },
      {
        onSuccess: (r) => {
          setRow(r.row);
          if (r.row.status === 'VALID') {
            toast.success(t('fixed', { row: r.row.rowNumber }));
            onClose();
          }
        },
      },
    );
  };

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('title', { row: row.rowNumber })}
      description={<ImportRowStatusBadge status={row.status} />}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button loading={update.isPending} onClick={save}>
            {t('save')}
          </Button>
        </>
      }
    >
      <div className="-mx-1 space-y-4 overflow-x-hidden px-1 pb-1 md:max-h-[60dvh] md:overflow-y-auto">
        {row.errors?._ ? <FormError message={row.errors._} /> : null}
        {row.duplicateOf ? (
          <p className="text-caption text-muted-foreground">{t('duplicateOf', { of: row.duplicateOf })}</p>
        ) : null}
        <FieldGroup className="grid gap-4 sm:grid-cols-2">
          {fields.map((f) => {
            const problem = row.errors?.[f];
            return (
              <Field key={f} data-invalid={!!problem}>
                <FieldLabel htmlFor={`fix-${f}`}>{tf(f)}</FieldLabel>
                <Input
                  id={`fix-${f}`}
                  value={values[f] ?? ''}
                  onChange={(e) => setValues((v) => ({ ...v, [f]: e.target.value }))}
                />
                <FieldError errors={problem ? [{ message: problem }] : []} />
              </Field>
            );
          })}
        </FieldGroup>
        <FormError message={update.error ? errorMessage(update.error) : undefined} />
      </div>
    </ResponsiveDialog>
  );
}
