'use client';

import { Flag } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useReportPost } from '@/features/public/queries';
import { errorMessage } from '@/lib/api/errors';

/** "Report" under a post: a visitor tells GymPin something is wrong with it. */
export function ReportPost({ slug, postId }: { slug: string; postId: string }) {
  const t = useTranslations('site.gym.report');
  const tc = useTranslations('common');
  const report = useReportPost(slug);
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [sent, setSent] = useState(false);
  if (sent) return <p className="text-caption text-muted-foreground">{t('thanks')}</p>;
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={setOpen}
      trigger={
        <button
          type="button"
          className="inline-flex items-center gap-1 text-caption text-muted-foreground hover:text-foreground"
        >
          <Flag className="size-3" /> {t('link')}
        </button>
      }
      title={t('title')}
      description={t('body')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            disabled={reason.trim().length < 5}
            loading={report.isPending}
            onClick={() =>
              report.mutate(
                { postId, reason: reason.trim() },
                {
                  onSuccess: () => {
                    setOpen(false);
                    setSent(true);
                  },
                },
              )
            }
          >
            {t('send')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Textarea
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t('placeholder')}
          aria-label={t('placeholder')}
        />
        <FormError message={report.error ? errorMessage(report.error) : undefined} />
      </div>
    </ResponsiveDialog>
  );
}
