'use client';

import { ArrowLeft, MessageCircle, Smartphone } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useEffect, useRef, useState } from 'react';

import { LogoMark } from '@/components/brand/logo-mark';
import { ThemeMenu } from '@/components/theme-menu';
import { FormError } from '@/components/form-error';
import { PhoneInput } from '@/components/phone-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldLabel } from '@/components/ui/field';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMemberAuth, useMemberMe } from '@/features/member-auth/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { site } from '@/lib/site';
import { cn } from '@/lib/utils';
import type { MemberCodeSent, MemberMembership } from '@/shared';

type Channel = 'SMS' | 'WHATSAPP';
const STEPS = ['phone', 'code', 'gym'] as const;

/** Member login: phone → 6-digit code → (several gyms) pick one → the member page at /m. */
export function MemberLogin() {
  const t = useTranslations('memberLogin');
  const router = useRouter();
  const { data: me, isPending } = useMemberMe();
  const [step, setStep] = useQueryState('step', parseAsStringLiteral(STEPS).withDefault('phone'));
  const [phone, setPhone] = useState('');
  const [channel, setChannel] = useState<Channel>('SMS');
  const [sent, setSent] = useState<MemberCodeSent | null>(null);

  // already signed in with a gym chosen: straight to the page
  useEffect(() => {
    if (me && me.selectedMemberId && step !== 'gym') router.replace('/m');
  }, [me, step, router]);

  return (
    <main className="mx-auto min-h-dvh max-w-md space-y-6 px-4 pt-10 pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="relative flex justify-center">
        <LogoMark className="h-10" title={site.name} />
        <ThemeMenu className="absolute top-0 right-0" />
      </div>
      {isPending ? null : step === 'gym' && me ? (
        <GymPicker memberships={me.memberships} onDone={() => router.replace('/m')} />
      ) : step === 'code' && sent ? (
        <CodeStep
          // a new code (resend) restarts the step and its countdown
          key={sent.expiresAt}
          phone={phone}
          channel={channel}
          sent={sent}
          onResent={setSent}
          onBack={() => void setStep(null)}
          onSignedIn={(memberships, selected) =>
            memberships.length > 1 && !selected ? void setStep('gym') : router.replace('/m')
          }
        />
      ) : (
        <PhoneStep
          phone={phone}
          channel={channel}
          onPhone={setPhone}
          onChannel={setChannel}
          onSent={(r) => {
            setSent(r);
            void setStep('code');
          }}
        />
      )}
      <p className="text-center text-caption text-muted-foreground">{t('footer')}</p>
    </main>
  );
}

function sendError(e: unknown, t: ReturnType<typeof useTranslations<'memberLogin'>>) {
  if (!isApiError(e)) return errorMessage(e);
  if (e.code === 'TOO_MANY_CODES') return t('errors.tooMany');
  if (e.code === 'CODE_RECENTLY_SENT')
    return t('errors.recent', { seconds: Number(e.data.retryAfterSeconds) || 60 });
  return Object.values(e.fieldErrors)[0] ?? errorMessage(e);
}

function PhoneStep({
  phone,
  channel,
  onPhone,
  onChannel,
  onSent,
}: {
  phone: string;
  channel: Channel;
  onPhone: (v: string) => void;
  onChannel: (c: Channel) => void;
  onSent: (r: MemberCodeSent) => void;
}) {
  const t = useTranslations('memberLogin');
  const { sendCode } = useMemberAuth();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('subtitle')}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          noValidate
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            sendCode.mutate({ phone: phone.trim(), channel }, { onSuccess: onSent });
          }}
        >
          <Field>
            <FieldLabel htmlFor="ml-phone">{t('phone')}</FieldLabel>
            <PhoneInput id="ml-phone" autoFocus value={phone} onChange={(e) => onPhone(e.target.value)} />
          </Field>
          <Field>
            <FieldLabel>{t('sendBy')}</FieldLabel>
            <ToggleGroup
              type="single"
              variant="outline"
              value={channel}
              onValueChange={(v) => v && onChannel(v as Channel)}
            >
              <ToggleGroupItem value="SMS" className="px-3">
                <Smartphone /> SMS
              </ToggleGroupItem>
              <ToggleGroupItem value="WHATSAPP" className="px-3">
                <MessageCircle /> WhatsApp
              </ToggleGroupItem>
            </ToggleGroup>
          </Field>
          <FormError message={sendCode.error ? sendError(sendCode.error, t) : undefined} />
          <Button
            type="submit"
            size="lg"
            className="w-full"
            disabled={phone.trim().length < 9}
            loading={sendCode.isPending}
          >
            {t('sendCode')}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}

function CodeStep({
  phone,
  channel,
  sent,
  onResent,
  onBack,
  onSignedIn,
}: {
  phone: string;
  channel: Channel;
  sent: MemberCodeSent;
  onResent: (r: MemberCodeSent) => void;
  onBack: () => void;
  onSignedIn: (memberships: MemberMembership[], selected: string | null) => void;
}) {
  const t = useTranslations('memberLogin');
  const { verify, sendCode } = useMemberAuth();
  const [digits, setDigits] = useState<string[]>(Array(6).fill(''));
  const [wait, setWait] = useState(sent.resendAfterSeconds);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (wait <= 0) return;
    const id = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(id);
  }, [wait]);

  const submit = (code: string) =>
    verify.mutate(
      { phone: phone.trim(), code, platform: 'web' },
      {
        onSuccess: (r) => onSignedIn(r.memberships, r.selectedMemberId),
        onError: () => {
          setDigits(Array(6).fill(''));
          boxes.current[0]?.focus();
        },
      },
    );

  const set = (i: number, value: string) => {
    const clean = value.replace(/\D/g, '');
    if (!clean) {
      setDigits((d) => d.map((x, j) => (j === i ? '' : x)));
      return;
    }
    // typing one digit, or pasting several (e.g. the whole code from the SMS)
    const next = [...digits];
    for (let k = 0; k < clean.length && i + k < 6; k++) next[i + k] = clean[k]!;
    setDigits(next);
    const filled = next.join('');
    if (filled.length === 6) submit(filled);
    else boxes.current[Math.min(i + clean.length, 5)]?.focus();
  };

  const err = verify.error;
  const message = !err
    ? undefined
    : isApiError(err) && err.code === 'CODE_WRONG'
      ? t('errors.wrong', { left: Number(err.data.attemptsLeft) || 0 })
      : isApiError(err) && err.code === 'CODE_EXPIRED'
        ? t('errors.expired')
        : isApiError(err) && err.code === 'NO_MEMBERSHIP'
          ? t('errors.noMembership')
          : errorMessage(err);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('codeTitle')}</CardTitle>
        <CardDescription>
          {t(sent.channel === 'WHATSAPP' ? 'codeSentWhatsapp' : 'codeSentSms', { to: sent.sentTo })}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex justify-between gap-2" role="group" aria-label={t('code')}>
          {digits.map((d, i) => (
            <input
              key={i}
              ref={(el) => {
                boxes.current[i] = el;
              }}
              autoFocus={i === 0}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              aria-label={t('digit', { n: i + 1 })}
              value={d}
              disabled={verify.isPending}
              onChange={(e) => set(i, e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Backspace' && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
              }}
              onFocus={(e) => e.target.select()}
              className={cn(
                'h-14 w-full min-w-0 rounded-xl border border-input bg-card text-center text-h2 tabular-nums outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50',
                message && 'border-destructive',
              )}
            />
          ))}
        </div>
        <FormError message={message} />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Button type="button" variant="ghost" size="sm" className="-ml-2" onClick={onBack}>
            <ArrowLeft data-icon="inline-start" /> {t('changeNumber')}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={wait > 0}
            loading={sendCode.isPending}
            onClick={() => sendCode.mutate({ phone: phone.trim(), channel }, { onSuccess: onResent })}
          >
            {wait > 0 ? t('resendIn', { seconds: wait }) : t('resend')}
          </Button>
        </div>
        {sendCode.error ? <FormError message={sendError(sendCode.error, t)} /> : null}
      </CardContent>
    </Card>
  );
}

/** Members of several gyms choose which one to open (they can switch later). */
function GymPicker({ memberships, onDone }: { memberships: MemberMembership[]; onDone: () => void }) {
  const t = useTranslations('memberLogin');
  const { select } = useMemberAuth();
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('pickGym')}</CardTitle>
        <CardDescription>{t('pickGymBody')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="space-y-2">
          {memberships.map((m) => (
            <li key={m.memberId}>
              <button
                type="button"
                disabled={select.isPending}
                onClick={() => select.mutate(m.memberId, { onSuccess: onDone })}
                className="flex w-full items-center gap-3 rounded-xl p-3 text-left ring-1 ring-border transition hover:ring-brand-300 disabled:opacity-60"
              >
                {m.gym.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element -- small PNG logo from the API
                  <img src={m.gym.logoUrl} alt="" className="size-10 rounded-lg object-cover" />
                ) : (
                  <span
                    className="grid size-10 place-items-center rounded-lg font-bold text-white"
                    style={{ background: m.gym.brandColor ?? 'var(--pop)' }}
                  >
                    {m.gym.name.slice(0, 1)}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{m.gym.name}</span>
                  <span className="block truncate text-caption text-muted-foreground">
                    {m.membership.currentPlan ?? t('noPlan')}
                    {m.membership.daysLeft !== null && m.membership.daysLeft >= 0
                      ? ` · ${t('daysLeft', { count: m.membership.daysLeft })}`
                      : ''}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
        <FormError message={select.error ? errorMessage(select.error) : undefined} />
      </CardContent>
    </Card>
  );
}
