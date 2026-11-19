'use client';

import { ChevronLeft, ChevronRight, UserX } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';

import { AttendanceLog } from '@/components/attendance-log';
import { InGymNow } from '@/components/in-gym-now';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { useDeviceSetting } from '@/hooks/use-device-setting';
import { formatDate } from '@/lib/format';
import { addDays, todayInTimezone } from '@/shared';
import { useCanAct } from '@/features/saas/queries';

import { BranchBanner } from './branch-banner';
import { CheckInDesk } from './check-in-desk';

const RESULTS = ['all', 'allowed', 'refused', 'voided'] as const;

/** Front desk check-in plus the day's log. Staff without attendance.checkin see the log only. */
export function AttendancePage() {
  const t = useTranslations('attendance');
  const canCheckIn = useCanAct('checkin', 'attendance.checkin');
  const { data: me } = useMe();
  const today = todayInTimezone(me?.tenant?.timezone ?? 'Africa/Kigali');
  const { data: branches = [] } = useBranches();
  const [params, setParams] = useQueryStates(
    {
      date: parseAsString.withDefault(''),
      result: parseAsStringLiteral(RESULTS).withDefault('all'),
      branch: parseAsString.withDefault(''),
      page: parseAsInteger.withDefault(1),
    },
    { history: 'replace' },
  );
  const date = params.date || today;
  const branchId = params.branch || undefined;
  const setDate = (d: string) => void setParams({ date: d === today ? null : d, page: null });

  // the branch this desk checks in at: a locked receptionist's own branch; otherwise this
  // device's choice, else the staff member's branch, else the only branch
  const [stored, setStored] = useDeviceSetting(`gympin.deskBranch.${me?.tenant?.id ?? ''}`);
  const locked = !!me?.branchLocked && !!me.branch;
  const valid = (id: string | null | undefined) => (id && branches.some((b) => b.id === id) ? id : null);
  const deskBranch = locked
    ? me!.branch!.id
    : (valid(stored) ?? valid(me?.branch?.id) ?? (branches.length === 1 ? branches[0]!.id : null));

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Button asChild variant="outline">
            <Link href="/attendance/inactive">
              <UserX data-icon="inline-start" /> {t('inactiveLink')}
            </Link>
          </Button>
        }
      />

      {canCheckIn && branches.length ? (
        <BranchBanner
          branches={branches}
          branchId={deskBranch}
          locked={locked}
          onChange={setStored}
          timeZone={me?.tenant?.timezone ?? 'Africa/Kigali'}
        />
      ) : null}

      <div
        className={
          canCheckIn ? 'grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]' : 'grid gap-6'
        }
      >
        {canCheckIn ? <CheckInDesk branchId={deskBranch ?? undefined} /> : null}
        <InGymNow branchId={deskBranch ?? undefined} />
      </div>

      <AttendanceLog
        title={date === today ? t('todayTitle') : formatDate(date)}
        query={{ from: date, to: date, branchId, result: params.result, page: params.page, pageSize: 50 }}
        onPage={(page) => void setParams({ page: page === 1 ? null : page })}
        toolbar={
          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
            {/* the day: ‹ date › (Today) */}
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                size="icon"
                aria-label={t('prevDay')}
                onClick={() => setDate(addDays(date, -1))}
              >
                <ChevronLeft />
              </Button>
              <Input
                type="date"
                className="w-40"
                max={today}
                aria-label={t('day')}
                value={date}
                onChange={(e) => e.target.value && setDate(e.target.value)}
              />
              <Button
                variant="outline"
                size="icon"
                aria-label={t('nextDay')}
                disabled={date >= today}
                onClick={() => setDate(addDays(date, 1))}
              >
                <ChevronRight />
              </Button>
              {date !== today ? (
                <Button variant="ghost" onClick={() => setDate(today)}>
                  {t('today')}
                </Button>
              ) : null}
            </div>
            {/* what to show */}
            <div className="grid grid-cols-2 gap-2 sm:ml-auto sm:flex">
              {branches.length > 1 ? (
                <Select
                  value={params.branch || 'any'}
                  onValueChange={(v) => void setParams({ branch: v === 'any' ? null : v, page: null })}
                >
                  <SelectTrigger className="w-full sm:w-44" aria-label={t('branch')}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="any">{t('allBranches')}</SelectItem>
                    {branches.map((b) => (
                      <SelectItem key={b.id} value={b.id}>
                        {b.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              ) : null}
              <Select
                value={params.result}
                onValueChange={(v) =>
                  void setParams({ result: v === 'all' ? null : (v as (typeof RESULTS)[number]), page: null })
                }
              >
                <SelectTrigger
                  className={branches.length > 1 ? 'w-full sm:w-40' : 'col-span-2 w-full sm:w-40'}
                  aria-label={t('result')}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {RESULTS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {t(`results.${r}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        }
      />
    </div>
  );
}
