'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { type CalendarMode, MemberCalendarView } from '@/components/calendar/member-calendar';
import { monthRange } from '@/components/calendar/month-grid';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePortalCalendar } from '@/features/portal/queries';
import { todayInTimezone } from '@/shared';

const TZ = 'Africa/Kigali';

/** "My days": the member's own calendar (memberships, visits, payments) on their page. */
export function MyDays({ token, currency }: { token: string; currency: string }) {
  const t = useTranslations('portal');
  const today = todayInTimezone(TZ);
  const [mode, setMode] = useState<CalendarMode>('month');
  const [month, setMonth] = useState(today.slice(0, 7));
  const [year, setYear] = useState(today.slice(0, 4));
  const range = mode === 'year' ? { from: `${year}-01-01`, to: `${year}-12-31` } : monthRange(month);
  const { data, isFetching } = usePortalCalendar(token, range);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('myDays')}</CardTitle>
      </CardHeader>
      <CardContent>
        <MemberCalendarView
          data={data}
          loading={isFetching}
          mode={mode}
          onMode={(m) => {
            setMode(m);
            if (m === 'year') setYear(month.slice(0, 4));
          }}
          cursor={mode === 'year' ? year : month}
          onCursor={(c) => (mode === 'year' && c.length === 4 ? setYear(c) : setMonth(c))}
          currency={currency}
          timeZone={TZ}
        />
      </CardContent>
    </Card>
  );
}
