'use client';

import { CalendarClock } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useRenewalsCalendar } from '@/features/calendar/queries';
import { formatMoney } from '@/lib/format';
import { addDays } from '@/shared';

/** "This week: 12 memberships end, 7 not renewed (RWF 210,000)", with a way into the calendar. */
export function RenewalsWeekCard({ today, currency }: { today: string; currency: string }) {
  const t = useTranslations('renewals.week');
  const { data } = useRenewalsCalendar({ from: today, to: addDays(today, 6) });
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CalendarClock className="size-4 text-muted-foreground" /> {t('title')}
        </CardTitle>
        <CardAction>
          <Button asChild size="sm" variant="outline">
            <Link href="/members/renewals">{t('open')}</Link>
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        {!data ? (
          <Skeleton className="h-12" />
        ) : !data.totals.ending ? (
          <p className="text-body text-muted-foreground">{t('none')}</p>
        ) : (
          <div className="space-y-1">
            <p className="text-title">{t('ending', { count: data.totals.ending })}</p>
            <p className="text-body text-muted-foreground">
              {data.totals.notRenewed ? t('notRenewed', { count: data.totals.notRenewed }) : t('allRenewed')}
              {data.totals.notRenewed && data.totals.expectedAmount
                ? ` · ${t('expected', { amount: formatMoney(data.totals.expectedAmount, currency) })}`
                : ''}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
