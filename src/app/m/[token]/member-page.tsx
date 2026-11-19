'use client';

import {
  ArrowLeft,
  CalendarCheck,
  CircleCheck,
  Clock,
  Link2Off,
  Receipt,
  RefreshCw,
  Wallet,
  X,
} from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { LogoMark } from '@/components/brand/logo-mark';
import { StartDatePicker } from '@/components/start-date-picker';
import { MembershipStatusBadge } from '@/components/status-badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { WaveBackdrop, WAVE_TONES } from '@/components/wave-surface';
import type { PortalPreviewInput } from '@/features/portal/api';
import {
  MEMBER_SESSION,
  usePortalClaimMutations,
  usePortalMe,
  usePortalPlans,
  usePortalPreview,
} from '@/features/portal/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { daysLeftLabel, formatDate, formatDateTime, formatMoney, formatPhone } from '@/lib/format';
import { site } from '@/lib/site';
import { cn } from '@/lib/utils';
import {
  MEMBER_START_AHEAD_DAYS,
  type PortalClaim,
  type PortalMe,
  type PortalPreview,
  addDays,
  durationLabel,
} from '@/shared';

import { AccountBar } from '../account-bar';
import { ClaimForm } from './claim-form';
import { GymEvents } from './gym-events';
import { GymMessages } from './gym-messages';
import { GymNews } from './gym-news';
import { MyDays } from './my-days';
import { PayDetails } from '@/components/pay-details';
import { accentFor } from '@/lib/brand-color';

type View = { step: 'home' } | { step: 'renew' } | { step: 'pay'; kind: 'RENEW' | 'BALANCE' };

/**
 * The member's own page: status, what's owed, renew or pay the gym directly, then "I paid".
 * Opened from a personal link (/m/<token>) or signed in by phone (/m, `session`).
 */
export function MemberPage({ session = false }: { session?: boolean }) {
  const t = useTranslations('portal');
  const params = useParams<{ token?: string }>();
  const router = useRouter();
  const token = session ? MEMBER_SESSION : (params.token ?? MEMBER_SESSION);
  const me = usePortalMe(token);
  const needsLogin =
    session &&
    isApiError(me.error) &&
    (me.error.code === 'MEMBER_UNAUTHENTICATED' || me.error.status === 401);
  const needsGym = session && isApiError(me.error) && me.error.code === 'MEMBER_REQUIRED';
  useEffect(() => {
    if (needsLogin) router.replace('/m/login');
    else if (needsGym) router.replace('/m/login?step=gym');
  }, [needsLogin, needsGym, router]);
  const [view, setView] = useState<View>({ step: 'home' });
  const [choice, setChoice] = useState<PortalPreviewInput | null>(null);

  if (me.isPending || needsLogin || needsGym)
    return (
      <Shell>
        <Skeleton className="h-96 rounded-2xl" />
      </Shell>
    );
  if (me.error || !me.data) {
    const dead =
      isApiError(me.error) && (me.error.code === 'LINK_INVALID' || me.error.code === 'LINK_EXPIRED');
    return (
      <Shell>
        <Card>
          <CardContent className="space-y-3 py-8 text-center">
            <Link2Off className="mx-auto size-10 text-muted-foreground" />
            <p className="text-title">{dead ? t('deadTitle') : t('errorTitle')}</p>
            <p className="text-body text-muted-foreground">{dead ? t('deadBody') : errorMessage(me.error)}</p>
            {dead ? (
              <Button asChild>
                <Link href="/m/login">{t('loginInstead')}</Link>
              </Button>
            ) : null}
            {!dead ? (
              <Button variant="outline" onClick={() => void me.refetch()}>
                <RefreshCw data-icon="inline-start" /> {t('retry')}
              </Button>
            ) : null}
          </CardContent>
        </Card>
      </Shell>
    );
  }

  const data = me.data;
  const back = () => setView({ step: 'home' });

  return (
    <Shell gym={data.gym}>
      {session ? <AccountBar /> : null}
      {view.step === 'home' ? (
        <Home
          data={data}
          token={token}
          onRenew={() => setView({ step: 'renew' })}
          onPayBalance={() => setView({ step: 'pay', kind: 'BALANCE' })}
        />
      ) : view.step === 'renew' ? (
        <Renew
          token={token}
          data={data}
          choice={choice}
          onChoose={setChoice}
          onBack={back}
          onContinue={() => setView({ step: 'pay', kind: 'RENEW' })}
        />
      ) : (
        <Pay
          token={token}
          data={data}
          kind={view.kind}
          choice={view.kind === 'RENEW' ? choice : null}
          onBack={() => setView(view.kind === 'RENEW' ? { step: 'renew' } : { step: 'home' })}
          onDone={() => {
            toast.success(t('claim.sent'));
            setChoice(null);
            back();
          }}
        />
      )}
    </Shell>
  );
}

type ShellGym = { name: string; logoUrl: string | null; coverUrl: string | null; brandColor: string | null };

/** The member page frame, in the gym's colours: cover photo, logo and name on top. */
function Shell({ gym, children }: { gym?: ShellGym; children: React.ReactNode }) {
  const t = useTranslations('portal');
  return (
    <main
      className="mx-auto min-h-dvh max-w-md space-y-5 px-4 pt-6 pb-[max(2rem,env(safe-area-inset-bottom))]"
      style={{ '--gym-accent': accentFor(gym?.brandColor) } as React.CSSProperties}
    >
      {gym ? (
        <div className="space-y-3">
          {gym.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- signed, resized WebP
            <img src={gym.coverUrl} alt="" className="h-28 w-full rounded-2xl object-cover" />
          ) : null}
          <p className="flex items-center gap-2">
            {gym.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element -- signed, resized WebP
              <img src={gym.logoUrl} alt="" className="size-8 rounded-lg object-cover" />
            ) : null}
            <span className="overline">{gym.name}</span>
          </p>
        </div>
      ) : null}
      {children}
      <p className="flex items-center justify-center gap-1.5 pt-4 text-caption text-muted-foreground">
        <LogoMark className="h-5" /> {t('poweredBy', { name: site.name })}
      </p>
    </main>
  );
}

function Home({
  data,
  token,
  onRenew,
  onPayBalance,
}: {
  data: PortalMe;
  token: string;
  onRenew: () => void;
  onPayBalance: () => void;
}) {
  const t = useTranslations('portal');
  const { cancel } = usePortalClaimMutations(token);
  const m = data.membership;
  const currency = data.gym.currency;
  const pending = data.claims.filter((c) => c.status === 'PENDING');
  const tone =
    m.status === 'ACTIVE'
      ? 'success'
      : m.status === 'EXPIRING_SOON'
        ? 'warning'
        : m.status === 'EXPIRED'
          ? 'destructive'
          : 'neutral';
  const { surface, ink } = WAVE_TONES[tone];
  const canPay = !!data.payTo?.enabled && data.canClaim && !data.member.archived;

  return (
    <>
      <div className="space-y-1">
        <h1 className="text-h1">
          {t('hello', { name: data.member.fullName.split(' ')[0] ?? data.member.fullName })}
        </h1>
        <p className="text-caption text-muted-foreground tabular-nums">{data.member.memberNumber}</p>
      </div>

      <div className={cn('relative isolate space-y-3 overflow-hidden rounded-2xl p-5', surface)}>
        <WaveBackdrop className={ink} />
        <MembershipStatusBadge status={m.status} className="bg-card/70" />
        <p className="text-h2 text-foreground">{m.currentPlan ?? t('noPlan')}</p>
        <p className={cn('text-body font-semibold', ink)}>
          {m.validUntil ? t('validUntil', { date: formatDate(m.validUntil) }) : t('noMembership')}
          {m.daysLeft !== null && m.daysLeft >= 0 ? ` · ${daysLeftLabel(m.daysLeft)}` : ''}
        </p>
      </div>

      {data.balance > 0 ? (
        <Alert variant="warning">
          <Wallet />
          <AlertTitle>{t('owe', { amount: formatMoney(data.balance, currency) })}</AlertTitle>
          {canPay ? (
            <AlertDescription>
              <Button size="sm" variant="outline" className="mt-2" onClick={onPayBalance}>
                {t('payBalance')}
              </Button>
            </AlertDescription>
          ) : null}
        </Alert>
      ) : null}

      {canPay ? (
        <Button size="lg" variant="pop" className="w-full" onClick={onRenew}>
          <CalendarCheck data-icon="inline-start" />{' '}
          {m.status === 'ACTIVE' || m.status === 'EXPIRING_SOON' ? t('renewLabel') : t('getMembership')}
        </Button>
      ) : !data.payTo?.enabled ? (
        <p className="rounded-xl bg-muted/50 p-3 text-body text-muted-foreground">
          {t('payAtDesk', { phone: data.gym.phone })}
        </p>
      ) : !data.canClaim && pending.length ? (
        <p className="rounded-xl bg-muted/50 p-3 text-body text-muted-foreground">{t('tooManyPending')}</p>
      ) : null}

      {data.claims.length ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('claimsTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {data.claims.map((c) => (
                <ClaimRow
                  key={c.id}
                  claim={c}
                  currency={currency}
                  cancelling={cancel.isPending && cancel.variables === c.id}
                  onCancel={() =>
                    cancel.mutate(c.id, {
                      onSuccess: () => toast.success(t('claim.cancelled')),
                      onError: (err) => toast.error(errorMessage(err)),
                    })
                  }
                />
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <GymEvents token={token} currency={currency} />

      <GymNews token={token} />

      <MyDays token={token} currency={currency} />

      <GymMessages token={token} />

      {data.payments.length ? (
        <Card>
          <CardHeader>
            <CardTitle>{t('paymentsTitle')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {data.payments.map((p) => (
                <li key={p.receiptNumber} className="flex items-center gap-3 py-2.5">
                  <Receipt className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1">
                    <span className="block text-body font-semibold tabular-nums">
                      {formatMoney(p.amount, currency)}
                    </span>
                    <span className="block text-caption text-muted-foreground">
                      {formatDate(p.paidOn)} · {p.receiptNumber}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <p className="text-center text-caption text-muted-foreground">
        {t('linkValid', { date: formatDate(data.linkExpiresAt) })}
      </p>
    </>
  );
}

function ClaimRow({
  claim: c,
  currency,
  cancelling,
  onCancel,
}: {
  claim: PortalClaim;
  currency: string;
  cancelling: boolean;
  onCancel: () => void;
}) {
  const t = useTranslations('portal');
  const tone = {
    PENDING: 'info',
    CONFIRMED: 'success',
    REJECTED: 'destructive',
    CANCELLED: 'neutral',
  } as const;
  const Icon = c.status === 'CONFIRMED' ? CircleCheck : c.status === 'PENDING' ? Clock : X;
  return (
    <li className="space-y-1 py-3">
      <div className="flex items-center gap-2">
        <span className="min-w-0 flex-1 truncate font-semibold">
          {c.kind === 'RENEW' ? (c.planName ?? t('claim.renewal')) : t('claim.balance')} ·{' '}
          {formatMoney(c.amount, currency)}
        </span>
        <Badge variant={tone[c.status]}>
          <Icon data-icon="inline-start" /> {t(`claim.status.${c.status}`)}
        </Badge>
      </div>
      <p className="text-caption text-muted-foreground tabular-nums">
        {formatDateTime(c.paidAt)} · {c.reference ?? formatPhone(c.payerPhone)}
      </p>
      {c.kind === 'RENEW' && c.startDate ? (
        <p className="text-caption text-muted-foreground">
          {t('claim.startsOn', { date: formatDate(c.startDate) })}
        </p>
      ) : null}
      {c.status === 'REJECTED' && c.rejectReason ? (
        <p className="text-caption text-destructive-soft-foreground">
          {t('claim.rejectedBecause', { reason: c.rejectReason })}
        </p>
      ) : null}
      {c.status === 'PENDING' ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-caption text-muted-foreground">{t('claim.waiting')}</p>
          <Button size="sm" variant="ghost" loading={cancelling} onClick={onCancel}>
            {t('claim.cancel')}
          </Button>
        </div>
      ) : null}
    </li>
  );
}

function Renew({
  token,
  data,
  choice,
  onChoose,
  onBack,
  onContinue,
}: {
  token: string;
  data: PortalMe;
  choice: PortalPreviewInput | null;
  onChoose: (c: PortalPreviewInput | null) => void;
  onBack: () => void;
  onContinue: () => void;
}) {
  const t = useTranslations('portal.renew');
  const currency = data.gym.currency;
  const plans = usePortalPlans(token);
  const preview = usePortalPreview(token, choice);
  const [code, setCode] = useState(choice?.promotionCode ?? '');
  // the last good preview: its taken days stay on the calendar while a chosen day doesn't fit
  const [known, setKnown] = useState<PortalPreview | undefined>(preview.data);
  if (preview.data && preview.data !== known) setKnown(preview.data);

  const pick = (priceOptionId: string) =>
    onChoose({ priceOptionId, promotionCode: code.trim() || undefined, startDate: choice?.startDate });

  return (
    <>
      <Button variant="ghost" size="sm" className="-ml-2" onClick={onBack}>
        <ArrowLeft data-icon="inline-start" /> {t('back')}
      </Button>
      <h1 className="text-h2">{t('title')}</h1>
      {plans.isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !plans.data?.length ? (
        <p className="text-body text-muted-foreground">{t('noPlans', { phone: data.gym.phone })}</p>
      ) : (
        <div className="space-y-4" role="radiogroup" aria-label={t('title')}>
          {plans.data.map((plan) => (
            <div key={plan.id} className="space-y-2">
              <p className="font-bold">{plan.name}</p>
              {plan.description ? (
                <p className="text-caption text-muted-foreground">{plan.description}</p>
              ) : null}
              {plan.options.map((o) => {
                const on = choice?.priceOptionId === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    role="radio"
                    aria-checked={on}
                    onClick={() => pick(o.id)}
                    className={cn(
                      'flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors',
                      on ? 'border-primary bg-accent ring-1 ring-primary' : 'bg-card hover:bg-muted/50',
                    )}
                  >
                    <span className="min-w-0">
                      <span className="block font-semibold">{o.label}</span>
                      <span className="block text-caption text-muted-foreground">
                        {o.durationValue && o.durationUnit
                          ? durationLabel(o.durationValue, o.durationUnit)
                          : null}
                        {o.visitLimit ? ` · ${t('visits', { count: o.visitLimit })}` : ''}
                      </span>
                    </span>
                    <span className="shrink-0 text-right tabular-nums">
                      {o.onSale ? (
                        <span className="block text-caption text-muted-foreground line-through">
                          {formatMoney(o.basePrice, currency)}
                        </span>
                      ) : null}
                      <span className="block font-bold">{formatMoney(o.price, currency)}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      )}

      <div className="flex gap-2">
        <Input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder={t('promo')}
          aria-label={t('promo')}
          autoCapitalize="characters"
        />
        <Button
          variant="outline"
          disabled={!choice || (code.trim() || undefined) === choice.promotionCode}
          onClick={() => choice && onChoose({ ...choice, promotionCode: code.trim() || undefined })}
        >
          {t('apply')}
        </Button>
      </div>

      {choice && known ? (
        <StartChoice
          preview={known}
          value={choice.startDate ?? null}
          onChange={(startDate) => onChoose({ ...choice, startDate: startDate ?? undefined })}
        />
      ) : null}

      {choice ? (
        preview.isPending ? (
          <Skeleton className="h-32 rounded-2xl" />
        ) : preview.error ? (
          <StartError error={preview.error} onUse={(startDate) => onChoose({ ...choice, startDate })} />
        ) : preview.data ? (
          <Card className={cn('transition-opacity', preview.isFetching && 'opacity-60')}>
            <CardContent className="space-y-2">
              <p className="font-bold">
                {preview.data.planName} · {preview.data.option.label}
              </p>
              <p className="text-body">
                {t('dates', {
                  from: formatDate(preview.data.startDate),
                  to: formatDate(preview.data.endDate),
                })}
              </p>
              {preview.data.discountAmount > 0 ? (
                <p className="text-caption text-success-soft-foreground">
                  {t('saved', { amount: formatMoney(preview.data.discountAmount, currency) })}
                </p>
              ) : null}
              {preview.data.discounts.notApplied?.length ? (
                <p className="text-caption text-warning-soft-foreground">
                  {preview.data.discounts.notApplied.map((n) => n.message).join(' · ')}
                </p>
              ) : null}
              <p className="text-h2 tabular-nums">{formatMoney(preview.data.price, currency)}</p>
              <Button size="lg" variant="pop" className="w-full" onClick={onContinue}>
                {t('continue')}
              </Button>
            </CardContent>
          </Card>
        ) : null
      ) : null}
    </>
  );
}

/** When the new membership starts: after the current one (default) or on a day they pick. */
function StartChoice({
  preview,
  value,
  onChange,
}: {
  preview: PortalPreview;
  value: string | null;
  onChange: (startDate: string | null) => void;
}) {
  const t = useTranslations('portal.renew');
  const today = addDays(preview.latestStartDate, -MEMBER_START_AHEAD_DAYS);
  const options = [
    { custom: false, label: t('startAfter') },
    { custom: true, label: t('startPick') },
  ];
  return (
    <div className="space-y-2">
      <p className="font-bold">{t('starts')}</p>
      <div role="radiogroup" aria-label={t('starts')} className="grid grid-cols-2 gap-2">
        {options.map((o) => {
          const on = (value !== null) === o.custom;
          return (
            <button
              key={String(o.custom)}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.custom ? (value ?? preview.firstFreeDate) : null)}
              className={cn(
                'rounded-xl border p-3 text-left text-sm font-semibold transition-colors',
                on ? 'border-primary bg-accent ring-1 ring-primary' : 'bg-card hover:bg-muted/50',
              )}
            >
              {o.label}
            </button>
          );
        })}
      </div>
      {value !== null ? (
        <StartDatePicker
          value={value}
          onChange={onChange}
          taken={preview.takenRanges}
          firstFreeDate={preview.firstFreeDate}
          min={today}
          max={preview.latestStartDate}
          range={preview.startDate === value ? { start: preview.startDate, end: preview.endDate } : null}
        />
      ) : null}
    </div>
  );
}

/** A chosen day that doesn't fit: say why, and offer the first free day. */
function StartError({ error, onUse }: { error: unknown; onUse: (startDate: string) => void }) {
  const t = useTranslations('portal.renew');
  if (isApiError(error) && error.code === 'OVERLAP') {
    const free = typeof error.data.firstFreeDate === 'string' ? error.data.firstFreeDate : null;
    return (
      <Alert variant="warning">
        <AlertDescription className="space-y-2">
          <p>{t('overlap')}</p>
          {free ? (
            <Button size="sm" variant="outline" onClick={() => onUse(free)}>
              {t('useFirstFree', { date: formatDate(free) })}
            </Button>
          ) : null}
        </AlertDescription>
      </Alert>
    );
  }
  const field = isApiError(error) ? error.fieldErrors.startDate : undefined;
  return (
    <Alert variant="destructive">
      <AlertDescription>{field ?? errorMessage(error)}</AlertDescription>
    </Alert>
  );
}

function Pay({
  token,
  data,
  kind,
  choice,
  onBack,
  onDone,
}: {
  token: string;
  data: PortalMe;
  kind: 'RENEW' | 'BALANCE';
  choice: PortalPreviewInput | null;
  onBack: () => void;
  onDone: () => void;
}) {
  const t = useTranslations('portal.pay');
  const preview = usePortalPreview(token, kind === 'RENEW' ? choice : null);
  const amount = kind === 'RENEW' ? (preview.data?.price ?? 0) : data.balance;
  const [paid, setPaid] = useState(false);

  if (!data.payTo) return null;
  return (
    <>
      <Button variant="ghost" size="sm" className="-ml-2" onClick={onBack}>
        <ArrowLeft data-icon="inline-start" /> {t('back')}
      </Button>
      <h1 className="text-h2">{paid ? t('claimTitle') : t('title')}</h1>
      {kind === 'RENEW' && preview.data ? (
        <p className="text-caption text-muted-foreground">
          {preview.data.planName} · {preview.data.option.label} · {formatDate(preview.data.startDate)} –{' '}
          {formatDate(preview.data.endDate)}
        </p>
      ) : null}
      {paid ? (
        <ClaimForm
          token={token}
          payTo={data.payTo}
          currency={data.gym.currency}
          timeZone="Africa/Kigali"
          memberPhone={data.member.phone}
          defaultAmount={amount}
          target={
            kind === 'RENEW'
              ? {
                  kind,
                  planId: choice?.planId,
                  priceOptionId: choice?.priceOptionId,
                  promotionCode: choice?.promotionCode,
                  startDate: choice?.startDate,
                }
              : { kind }
          }
          onDone={onDone}
        />
      ) : (
        <>
          <PayDetails payTo={data.payTo} amount={amount} currency={data.gym.currency} />
          <Button size="lg" className="w-full" onClick={() => setPaid(true)}>
            {t('iPaid')}
          </Button>
        </>
      )}
    </>
  );
}
