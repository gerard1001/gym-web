'use client';

import { CalendarClock } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useTenantSettings } from '@/features/tenant/queries';
import { formatDateTime } from '@/lib/format';

/** GymPin plans to stop or archive this gym: every staff member sees it coming. */
export function PlannedStopBanner() {
  const t = useTranslations('shell.plannedStop');
  const { data } = useTenantSettings();
  const stop = data?.plannedStop;
  if (!stop) return null;
  return (
    <Alert variant="warning" className="mb-6">
      <CalendarClock />
      <AlertTitle>{t(stop.status, { date: formatDateTime(stop.at, data.timezone) })}</AlertTitle>
      <AlertDescription>
        {stop.reason ? <p>{t('reason', { reason: stop.reason })}</p> : null}
        <p>{t('body')}</p>
      </AlertDescription>
    </Alert>
  );
}
