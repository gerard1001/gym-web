'use client';

import {
  Ban,
  CalendarClock,
  Camera,
  CircleCheck,
  CreditCard,
  DoorOpen,
  MapPin,
  QrCode,
  RotateCcw,
  Search,
  ShieldAlert,
  TriangleAlert,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { MemberAvatar } from '@/components/member-avatar';
import { Money } from '@/components/money';
import { QrScanner } from '@/components/qr-scanner';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { DoorStatusBadge, MembershipStatusMark } from '@/components/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InputGroup, InputGroupAddon, InputGroupButton, InputGroupInput } from '@/components/ui/input-group';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import type { DoorLookup } from '@/features/attendance/api';
import { useCheckIn, useDoorStatus } from '@/features/attendance/queries';
import { useMe } from '@/features/auth/queries';
import { useMemberSearch } from '@/features/members/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { ApiError, errorMessage } from '@/lib/api/errors';
import { formatDate, formatDateTime, formatPhone, formatTime } from '@/lib/format';
import { membershipActionKey } from '@/lib/membership-action';
import { cn } from '@/lib/utils';
import type { CheckInResponse, DoorView } from '@/shared';
import { useCanAct } from '@/features/saas/queries';

/** QR codes look like "GP1-…" (older cards: "GD1-…", "GF1-…"); scanners type them and press Enter. */
const looksLikeQr = (text: string) => /^G[A-Z]\d-\S{6,}$/i.test(text.trim());

/**
 * The front desk: find the member (search, a USB scanner typing the QR text, or the camera),
 * see what the door says, then check them in — or, when blocked, let them in with a reason
 * (attendance.override) or record that they were turned away.
 */
/** `branchId` = the branch this desk counts for (sent on the preview and the check-in). */
export function CheckInDesk({
  branchId,
  initialMemberId,
  embedded = false,
}: {
  branchId?: string;
  /** Open straight on this member (from the top bar's search). */
  initialMemberId?: string;
  /** Inside a dialog: no card or title of its own. */
  embedded?: boolean;
}) {
  const t = useTranslations('attendance.desk');
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const inputRef = useRef<HTMLInputElement>(null);
  const [term, setTerm] = useState('');
  const [who, setWho] = useState<DoorLookup | null>(initialMemberId ? { memberId: initialMemberId } : null);
  const [scanning, setScanning] = useState(false);
  const [last, setLast] = useState<CheckInResponse | null>(null);
  const q = useDebouncedValue(term, 250);
  const searching = !who && !looksLikeQr(q);
  const { data: results = [], isFetching: searchFetching } = useMemberSearch(searching ? q : '');
  const door = useDoorStatus(who, branchId);

  const lookup = (next: DoorLookup) => {
    setWho(next);
    setLast(null);
  };
  const reset = () => {
    setWho(null);
    setTerm('');
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    if (looksLikeQr(term)) lookup({ qr: term.trim() });
    else if (results.length === 1) lookup({ memberId: results[0]!.id });
  };

  const done = (result: CheckInResponse) => {
    setLast(result);
    reset();
  };

  const Shell = embedded ? 'div' : Card;
  return (
    <Shell>
      {embedded ? null : (
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DoorOpen className="size-5" /> {t('title')}
          </CardTitle>
        </CardHeader>
      )}
      <CardContent className={embedded ? 'space-y-4 px-0' : 'space-y-4'}>
        <InputGroup className="h-12">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            ref={inputRef}
            type="search"
            autoFocus
            autoComplete="off"
            value={term}
            onChange={(e) => {
              setTerm(e.target.value);
              if (who) setWho(null);
            }}
            onKeyDown={onKeyDown}
            placeholder={t('search')}
            aria-label={t('search')}
            className="text-title"
          />
          <InputGroupAddon align="inline-end">
            <InputGroupButton size="sm" variant="secondary" onClick={() => setScanning(true)}>
              <Camera data-icon="inline-start" aria-hidden />
              <span className="hidden sm:inline">{t('scan')}</span>
              <span className="sr-only sm:hidden">{t('scan')}</span>
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>

        {searching && q.trim().length >= 2 ? (
          <ul className="divide-y overflow-hidden rounded-xl border">
            {results.length === 0 ? (
              <li className="p-4 text-center text-caption text-muted-foreground">
                {searchFetching ? '…' : t('noMatch')}
              </li>
            ) : (
              results.slice(0, 8).map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-muted/50"
                    onClick={() => lookup({ memberId: m.id })}
                  >
                    <MemberAvatar name={m.fullName} photoUrl={m.photoUrl} className="size-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{m.fullName}</span>
                      {/* status before tapping (active, ending soon, expired…), small so the
                          name keeps the whole width */}
                      <span className="flex min-w-0 items-center gap-1.5 text-caption text-muted-foreground tabular-nums">
                        <MembershipStatusMark status={m.membership.status} />
                        <span className="truncate">
                          · {m.memberNumber} · {formatPhone(m.phone)}
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              ))
            )}
          </ul>
        ) : null}

        {who ? (
          door.isPending ? (
            <Skeleton className="h-56 rounded-2xl" />
          ) : door.error ? (
            <Alert variant="destructive">
              <TriangleAlert />
              <AlertTitle>
                {door.error instanceof ApiError && door.error.code === 'QR_INVALID'
                  ? t('qrInvalid')
                  : errorMessage(door.error)}
              </AlertTitle>
              <AlertDescription>
                <Button variant="outline" size="sm" className="mt-2" onClick={reset}>
                  <RotateCcw data-icon="inline-start" /> {t('again')}
                </Button>
              </AlertDescription>
            </Alert>
          ) : door.data ? (
            <DoorPanel
              view={door.data}
              qr={'qr' in who ? who.qr : undefined}
              branchId={branchId}
              timezone={timezone}
              currency={me?.tenant?.currency ?? 'RWF'}
              onDone={done}
              onCancel={reset}
            />
          ) : null
        ) : last ? (
          <LastResult result={last} timezone={timezone} />
        ) : !term ? (
          <p className="flex items-center gap-2 text-caption text-muted-foreground">
            <QrCode className="size-4" /> {t('hint')}
          </p>
        ) : null}
      </CardContent>

      <ResponsiveDialog
        open={scanning}
        onOpenChange={setScanning}
        title={t('scanTitle')}
        description={t('scanBody')}
        footer={
          <ResponsiveDialogClose>
            <Button variant="outline">{t('close')}</Button>
          </ResponsiveDialogClose>
        }
      >
        {scanning ? (
          <QrScanner
            labels={{
              starting: t('cameraStarting'),
              denied: t('cameraDenied'),
              unsupported: t('cameraUnsupported'),
            }}
            onResult={(text) => {
              setScanning(false);
              setTerm('');
              lookup({ qr: text });
            }}
          />
        ) : null}
      </ResponsiveDialog>
    </Shell>
  );
}

/**
 * Ending soon is still a member in good standing: green, with the gold "Expiring soon" chip.
 * Amber is kept for what staff should act on (owes money, outside opening hours…).
 */
function onlyEndingSoon(view: Pick<DoorView, 'blocked' | 'issues'>) {
  return !view.blocked && view.issues.length > 0 && view.issues.every((i) => i === 'EXPIRING_SOON');
}

function tone(view: Pick<DoorView, 'blocked' | 'warning' | 'issues'>) {
  return view.blocked ? 'destructive' : view.warning && !onlyEndingSoon(view) ? 'warning' : 'success';
}

function DoorPanel({
  view,
  qr,
  branchId,
  timezone,
  currency,
  onDone,
  onCancel,
}: {
  view: DoorView;
  qr?: string;
  branchId?: string;
  timezone: string;
  currency: string;
  onDone: (result: CheckInResponse) => void;
  onCancel: () => void;
}) {
  const t = useTranslations('attendance.desk');
  const tc = useTranslations('common');
  const canSell = useCanAct('sales', 'subscriptions.manage');
  const canPay = useCanAct('payments', 'payments.record');
  const checkIn = useCheckIn();
  const [overriding, setOverriding] = useState(false);
  const [reason, setReason] = useState('');
  const m = view.membership;
  const kind = tone(view);
  const Icon = kind === 'destructive' ? Ban : kind === 'warning' ? TriangleAlert : CircleCheck;
  const archived = !!view.member.archivedAt;

  const submit = (override?: { reason: string }) =>
    checkIn.mutate(
      {
        ...(qr ? { qr } : { memberId: view.member.id }),
        branchId,
        method: 'MANUAL',
        override,
      },
      {
        onSuccess: (r) => {
          if (r.outcome === 'CHECKED_IN') toast.success(t('checkedIn', { name: r.member.fullName }));
          else if (r.outcome === 'ALREADY_IN') toast.info(t('alreadyIn', { name: r.member.fullName }));
          else toast.error(t('refused', { name: r.member.fullName }));
          onDone(r);
        },
        onError: (err) => toast.error(errorMessage(err)),
      },
    );

  return (
    <div
      className={cn(
        'space-y-4 rounded-2xl p-4 sm:p-5',
        kind === 'destructive' && 'bg-destructive-soft text-destructive-soft-foreground',
        kind === 'warning' && 'bg-warning-soft text-warning-soft-foreground',
        kind === 'success' && 'bg-success-soft text-success-soft-foreground',
      )}
      aria-live="polite"
    >
      <div className="flex items-start gap-4">
        <MemberAvatar
          name={view.member.fullName}
          photoUrl={view.member.photoUrl}
          className="size-20 ring-4 ring-background"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <Link href={`/members/${view.member.id}`} className="block truncate text-h3 hover:underline">
            {view.member.fullName}
          </Link>
          <p className="text-caption tabular-nums opacity-80">
            {view.member.memberNumber} · {formatPhone(view.member.phone)}
          </p>
          {/* everything worth knowing (e.g. owes + outside hours), not only the deciding reason */}
          <div className="flex flex-wrap gap-1.5">
            {(view.issues.length ? view.issues : [view.status]).map((issue) => (
              // "Expiring soon" keeps its gold on the green panel, so it stands out as a heads-up
              <DoorStatusBadge
                key={issue}
                status={issue}
                className={issue === 'EXPIRING_SOON' && kind === 'success' ? undefined : 'bg-background/70'}
              />
            ))}
          </div>
        </div>
        <Button variant="ghost" size="icon-sm" aria-label={t('clear')} onClick={onCancel}>
          <X />
        </Button>
      </div>

      <p className="flex items-start gap-2 text-title">
        <Icon className="mt-0.5 size-5 shrink-0" />
        <span>
          {view.blocked ? t('blocked') : kind === 'warning' ? t('warning') : t('allowed')}
          <span className="block text-body font-medium opacity-90">{view.message}</span>
        </span>
      </p>

      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-body sm:grid-cols-4">
        <Fact label={t('plan')} value={m.planName ?? m.currentPlan ?? '—'} />
        <Fact label={t('validUntil')} value={formatDate(m.validUntil)} />
        {m.visitsLeft !== null ? <Fact label={t('visitsLeft')} value={String(m.visitsLeft)} /> : null}
        <Fact
          label={t('balance')}
          value={view.balance > 0 ? <Money amount={view.balance} currency={currency} /> : t('paidUp')}
        />
        <Fact
          label={t('lastVisit')}
          value={view.lastVisitAt ? formatDateTime(view.lastVisitAt, timezone) : t('never')}
        />
      </dl>

      {archived ? (
        <p className="text-body font-semibold">{t('archived')}</p>
      ) : overriding ? (
        <div className="space-y-2 rounded-xl bg-background p-3 text-foreground">
          <label htmlFor="override-reason" className="text-caption font-semibold">
            {t('overrideReason')}
          </label>
          <Textarea
            id="override-reason"
            autoFocus
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder={t('overridePlaceholder')}
          />
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="outline" onClick={() => setOverriding(false)}>
              {t('back')}
            </Button>
            <Button
              disabled={reason.trim().length < 3}
              loading={checkIn.isPending}
              onClick={() => submit({ reason: reason.trim() })}
            >
              <ShieldAlert data-icon="inline-start" /> {t('letIn')}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {view.blocked ? (
            <>
              {view.canOverride ? (
                <Button
                  size="lg"
                  variant="outline"
                  className="bg-background"
                  onClick={() => setOverriding(true)}
                >
                  <ShieldAlert data-icon="inline-start" /> {t('override')}
                </Button>
              ) : (
                <span className="text-body font-semibold">{t('askManager')}</span>
              )}
              <Button size="lg" variant="destructive" loading={checkIn.isPending} onClick={() => submit()}>
                <Ban data-icon="inline-start" /> {t('turnAway')}
              </Button>
            </>
          ) : (
            <Button
              size="lg"
              variant="pop"
              className="min-w-40"
              loading={checkIn.isPending}
              onClick={() => submit()}
            >
              <CircleCheck data-icon="inline-start" /> {t('checkIn')}
            </Button>
          )}
          {canSell && view.actions.renew ? (
            <Button asChild size="lg" variant="outline" className="bg-background">
              <Link href={`/members/${view.member.id}/sell`}>
                <CalendarClock data-icon="inline-start" /> {tc(membershipActionKey(m.status))}
              </Link>
            </Button>
          ) : null}
          {view.actions.recordPayment ? (
            <Button asChild size="lg" variant="outline" className="bg-background">
              <Link href={`/members/${view.member.id}`}>
                <CreditCard data-icon="inline-start" /> {canPay ? t('recordPayment') : t('openProfile')}
              </Link>
            </Button>
          ) : null}
        </div>
      )}
    </div>
  );
}

function Fact({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-caption opacity-75">{label}</dt>
      <dd className="truncate font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** What just happened, until the next member is looked up. */
function LastResult({ result, timezone }: { result: CheckInResponse; timezone: string }) {
  const t = useTranslations('attendance.desk');
  const variant =
    result.outcome === 'REFUSED' ? 'destructive' : result.outcome === 'ALREADY_IN' ? 'info' : 'success';
  return (
    <Alert variant={variant}>
      {result.outcome === 'REFUSED' ? <Ban /> : <CircleCheck />}
      <AlertTitle>
        {result.outcome === 'CHECKED_IN'
          ? t('checkedInAt', {
              name: result.member.fullName,
              time: formatTime(result.record.checkedInAt, timezone),
            })
          : result.outcome === 'ALREADY_IN'
            ? t('alreadyInAt', {
                name: result.member.fullName,
                time: formatTime(result.record.checkedInAt, timezone),
              })
            : t('refused', { name: result.member.fullName })}
      </AlertTitle>
      <AlertDescription>
        {result.record.overrideReason
          ? t('overrideNote', { reason: result.record.overrideReason })
          : result.message}
        {result.outcome === 'CHECKED_IN' && result.membership.visitsLeft !== null
          ? ` · ${t('visitsLeftAfter', { count: result.membership.visitsLeft })}`
          : ''}
        {result.branch && result.outcome !== 'REFUSED' ? (
          <span className="mt-1 flex items-center gap-1 font-semibold">
            <MapPin className="size-3.5" /> {t('atBranch', { branch: result.branch.name })}
          </span>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}
