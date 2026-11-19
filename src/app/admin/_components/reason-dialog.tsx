'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { errorMessage } from '@/lib/api/errors';

/** A reason is required for anything an admin does to a gym's money (it lands in the audit log). */
export function ReasonDialog({
  title,
  description,
  action,
  destructive = true,
  onClose,
  run,
}: {
  title: string;
  description?: string;
  action: string;
  destructive?: boolean;
  onClose: () => void;
  run: (reason: string) => Promise<unknown>;
}) {
  const t = useTranslations('admin');
  const tc = useTranslations('common');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={title}
      description={description}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            disabled={reason.trim().length < 3}
            loading={busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                await run(reason.trim());
                onClose();
              } catch (e) {
                setError(errorMessage(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            {action}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Textarea
          autoFocus
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t('reason')}
          aria-label={t('reason')}
        />
        <FormError message={error ?? undefined} />
      </div>
    </ResponsiveDialog>
  );
}
