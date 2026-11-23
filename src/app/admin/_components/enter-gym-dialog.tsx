'use client';

import { LifeBuoy } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Textarea } from '@/components/ui/textarea';
import { useEnterGym } from '@/features/support/queries';
import { errorMessage } from '@/lib/api/errors';
import { SUPPORT_HOURS, type TenantStatus } from '@/shared';

/**
 * Open a gym as GymPin support: owner-level access (no member export) for SUPPORT_HOURS, read only
 * while the gym is stopped. The optional reason goes into the gym's activity log with every action.
 */
export function EnterGymDialog({
  gym,
  onClose,
}: {
  gym: { id: string; name: string; status: TenantStatus };
  onClose: () => void;
}) {
  const t = useTranslations('admin.support');
  const tc = useTranslations('common');
  const router = useRouter();
  const enter = useEnterGym();
  const [reason, setReason] = useState('');
  const stopped = gym.status !== 'ACTIVE';
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('title', { name: gym.name })}
      description={t(stopped ? 'bodyReadOnly' : 'body', { hours: SUPPORT_HOURS })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant="ink"
            loading={enter.isPending}
            onClick={() =>
              enter.mutate(
                { tenantId: gym.id, reason: reason.trim() || undefined },
                {
                  onSuccess: () => {
                    router.replace('/dashboard');
                    router.refresh();
                  },
                },
              )
            }
          >
            <LifeBuoy data-icon="inline-start" /> {t('open')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Field>
          <FieldLabel htmlFor="support-reason">{t('reason')}</FieldLabel>
          <Textarea
            id="support-reason"
            rows={2}
            maxLength={200}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('reasonPlaceholder')}
          />
          <FieldDescription>{t('reasonHint')}</FieldDescription>
        </Field>
        <FormError message={enter.error ? errorMessage(enter.error) : undefined} />
      </div>
    </ResponsiveDialog>
  );
}
