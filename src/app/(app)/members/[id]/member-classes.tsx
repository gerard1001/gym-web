'use client';

import { CalendarDays } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { BookingStatusBadge } from '@/components/status-badge';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMemberClassBookings } from '@/features/classes/queries';
import { formatDayShort } from '@/lib/format';
import { cn } from '@/lib/utils';

/** A member's class bookings: upcoming (soonest first) or past (latest first). */
export function MemberClasses({ memberId }: { memberId: string }) {
  const t = useTranslations('classes.member');
  const [past, setPast] = useState(false);
  const { data, isPending } = useMemberClassBookings(memberId, past);

  return (
    <Card>
      <CardContent className="space-y-3">
        <ToggleGroup
          type="single"
          variant="outline"
          value={past ? 'past' : 'upcoming'}
          onValueChange={(v) => v && setPast(v === 'past')}
        >
          <ToggleGroupItem value="upcoming" className="px-3">
            {t('upcoming')}
          </ToggleGroupItem>
          <ToggleGroupItem value="past" className="px-3">
            {t('past')}
          </ToggleGroupItem>
        </ToggleGroup>
        {isPending || !data ? (
          <Skeleton className="h-32" />
        ) : !data.length ? (
          <p className="flex items-center gap-2 text-body text-muted-foreground">
            <CalendarDays className="size-4" /> {t('empty')}
          </p>
        ) : (
          <ul className="divide-y">
            {data.map((b) => {
              const cancelled = b.session.status === 'CANCELLED';
              return (
                <li key={b.id}>
                  <Link
                    href={`/classes/sessions/${b.session.id}`}
                    className={cn(
                      'flex items-center gap-3 py-2.5 hover:bg-muted/50',
                      cancelled && 'opacity-60',
                    )}
                  >
                    <span className="w-28 shrink-0 text-caption tabular-nums">
                      <span className="block font-bold">
                        {formatDayShort(b.session.startsAt.slice(0, 10))}
                      </span>
                      {b.session.startsAt.slice(11, 16)}–{b.session.endsAt.slice(11, 16)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{b.session.className}</span>
                      {cancelled ? (
                        <span className="block text-caption text-muted-foreground">
                          {t('cancelledSession')}
                        </span>
                      ) : null}
                    </span>
                    <BookingStatusBadge status={b.status} />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
