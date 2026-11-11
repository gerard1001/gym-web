'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { useMergeMember } from '@/features/members/queries';
import { errorMessage } from '@/lib/api/errors';

/** Merge a duplicate into the member being viewed (that one is kept). */
export function MergeDialog({
  keep,
  duplicate,
}: {
  keep: { id: string; fullName: string };
  duplicate: { id: string; fullName: string };
}) {
  const t = useTranslations('merge');
  const tc = useTranslations('common');
  const merge = useMergeMember(keep.id);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const names = { keep: keep.fullName, duplicate: duplicate.fullName };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setReason('');
      }}
      trigger={
        <Button size="xs" variant="outline" className="ml-1 bg-card">
          {t('button')}
        </Button>
      }
      title={t('title', names)}
      description={t('body', names)}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant="destructive-solid"
            disabled={reason.trim().length < 3}
            loading={merge.isPending}
            onClick={() =>
              merge.mutate(
                { duplicateId: duplicate.id, reason: reason.trim() },
                {
                  onSuccess: () => {
                    setOpen(false);
                    toast.success(t('merged'));
                  },
                },
              )
            }
          >
            {t('confirm')}
          </Button>
        </>
      }
    >
      <Field>
        <FieldLabel htmlFor="merge-reason">{t('reason')}</FieldLabel>
        <Input
          id="merge-reason"
          placeholder={t('reasonPlaceholder')}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
        />
      </Field>
      <FormError message={merge.error ? errorMessage(merge.error) : undefined} />
    </ResponsiveDialog>
  );
}
