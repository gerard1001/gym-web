'use client';

import { Users } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { MemberAvatar } from '@/components/member-avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAttendanceNow } from '@/features/attendance/queries';

/**
 * Who is in the gym now (checked in within 2 hours, not checked out). Live: a check-in anywhere
 * refreshes it through the 'attendance' event. `compact` = avatars only (dashboard); otherwise a list.
 */
export function InGymNow({ branchId, compact = false }: { branchId?: string; compact?: boolean }) {
  const t = useTranslations('inGym');
  const { data, isPending } = useAttendanceNow({ branchId });
  const shown = compact ? 8 : 50;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Users className="size-4 text-muted-foreground" />
          {t('title')}
          {data ? (
            <Badge variant={data.total ? 'success' : 'secondary'} className="tabular-nums">
              {data.total}
            </Badge>
          ) : null}
        </CardTitle>
        {data && data.byBranch.length > 1 && !branchId ? (
          <CardDescription>
            {data.byBranch.map((b) => `${b.branchName ?? t('noBranch')} ${b.count}`).join(' · ')}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent>
        {isPending || !data ? (
          <Skeleton className="h-16" />
        ) : !data.items.length ? (
          <p className="text-body text-muted-foreground">{t('empty')}</p>
        ) : compact ? (
          <div className="flex items-center">
            <div className="flex -space-x-2">
              {data.items.slice(0, shown).map((i) => (
                <Link key={i.attendanceId} href={`/members/${i.member.id}`} title={i.member.fullName}>
                  <MemberAvatar
                    name={i.member.fullName}
                    photoUrl={i.member.photoUrl}
                    className="size-9 ring-2 ring-card"
                  />
                </Link>
              ))}
            </div>
            {data.total > shown ? (
              <span className="ml-3 text-caption font-semibold text-muted-foreground">
                +{data.total - shown}
              </span>
            ) : null}
          </div>
        ) : (
          <ul className="divide-y">
            {data.items.slice(0, shown).map((i) => (
              <li key={i.attendanceId} className="flex items-center gap-3 py-2">
                <MemberAvatar name={i.member.fullName} photoUrl={i.member.photoUrl} className="size-8" />
                <Link
                  href={`/members/${i.member.id}`}
                  className="min-w-0 flex-1 truncate font-semibold hover:underline"
                >
                  {i.member.fullName}
                </Link>
                <span className="text-caption text-muted-foreground tabular-nums">
                  {t('minutesIn', { minutes: i.minutesIn })}
                  {i.branchName && !branchId ? ` · ${i.branchName}` : ''}
                </span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
