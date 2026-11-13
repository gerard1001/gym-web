'use client';

import { CalendarX } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsString, useQueryState } from 'nuqs';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useCancelEventSignup } from '@/features/public/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';

/**
 * The cancel link from an event sign-up email (/events/cancel?token=…). Nothing happens until the
 * person confirms: link previews and scanners must not cancel places.
 */
export function CancelSignup() {
  const t = useTranslations('eventCancel');
  const [token] = useQueryState('token', parseAsString.withDefault(''));
  const cancel = useCancelEventSignup();
  const err = cancel.error;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarX className="size-5 text-muted-foreground" /> {t('title')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4 text-body">
        {!token ? (
          <p>{t('missing')}</p>
        ) : cancel.data ? (
          <p className="font-semibold">{t('done', { title: cancel.data.event.title })}</p>
        ) : err ? (
          <p className="text-destructive-soft-foreground">
            {isApiError(err) && err.code === 'LINK_INVALID'
              ? t('invalid')
              : isApiError(err) && err.code === 'EVENT_STARTED'
                ? t('started')
                : errorMessage(err)}
          </p>
        ) : (
          <>
            <p>{t('askGeneric')}</p>
            <Button
              variant="destructive"
              className="w-full"
              loading={cancel.isPending}
              onClick={() => cancel.mutate(token)}
            >
              {t('confirm')}
            </Button>
          </>
        )}
        {cancel.data ? (
          <p className="text-caption text-muted-foreground">
            {formatDateTime(cancel.data.event.startsAt, 'Africa/Kigali')}
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
