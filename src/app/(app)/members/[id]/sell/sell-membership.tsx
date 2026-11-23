'use client';

import { createParser, useQueryState } from 'nuqs';

import { ArrowLeft, Info, TriangleAlert, Wallet } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { StartDatePicker } from '@/components/start-date-picker';
import { Money } from '@/components/money';
import { MoneyInput } from '@/components/money-input';
import { PageHeader } from '@/components/page-header';
import { PaymentMethodPicker } from '@/components/payment-method-picker';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { PrerequisiteAlert } from '@/components/prerequisite-alert';

import { PaymentWaitingWarning } from '../payment-waiting';
import { useCan } from '@/features/auth/queries';
import { useSaleDiscounts } from '@/features/discounts/queries';
import { useMember } from '@/features/members/queries';
import { usePlans } from '@/features/plans/queries';
import type { SaleInput } from '@/features/subscriptions/api';
import { useSalePreview, useSellMembership } from '@/features/subscriptions/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formatDate, formatMoney } from '@/lib/format';
import { membershipActionKey } from '@/lib/membership-action';
import { cn } from '@/lib/utils';
import {
  type MemberDetail,
  OVERLAP_RESOLUTIONS,
  type OverlapResolution,
  type PaymentMethod,
  type Plan,
  type PriceOption,
  type SaleCreditOutlook,
  type SubscriptionPreview,
} from '@/shared';
import { useCanAct } from '@/features/saas/queries';

type StartMode = 'DEFAULT' | 'IMMEDIATE' | 'AFTER_CURRENT' | 'CUSTOM';

type SaleState = {
  priceOptionId: string | null;
  startMode: StartMode;
  startDate: string;
  promotionCode: string;
  discountIds: string[];
  discountReason: string;
  onOverlap: OverlapResolution | null;
  overlapReason: string;
  override: boolean;
  price: number | null;
  priceOverrideReason: string;
  takePayment: boolean;
  /** Pay from the payer's credit first (what they already owe, then this membership). */
  useCredit: boolean;
  /** null = follow the price (less the credit used) */
  amount: number | null;
  method: PaymentMethod;
  methodOther: string;
  reference: string;
};

const INITIAL: SaleState = {
  priceOptionId: null,
  startMode: 'DEFAULT',
  startDate: '',
  promotionCode: '',
  discountIds: [],
  discountReason: '',
  onOverlap: null,
  overlapReason: '',
  override: false,
  price: null,
  priceOverrideReason: '',
  takePayment: true,
  useCredit: false,
  amount: null,
  method: 'MTN_MOMO',
  methodOther: '',
  reference: '',
};

/**
 * The sale as the backend wants it; `payment` and `useCredit` only on the real sale (the preview
 * reports the credit either way). `due` = what the desk would take by default.
 */
function toSaleInput(s: SaleState, due: number | undefined, withPayment: boolean): SaleInput | null {
  if (!s.priceOptionId) return null;
  const amount = s.amount ?? due ?? 0;
  return {
    priceOptionId: s.priceOptionId,
    startMode: s.startMode,
    startDate: s.startMode === 'CUSTOM' && s.startDate ? s.startDate : undefined,
    promotionCode: s.promotionCode.trim() || undefined,
    discountIds: s.discountIds,
    discountReason: s.discountIds.length ? s.discountReason.trim() || null : null,
    onOverlap: s.onOverlap ?? undefined,
    overlapReason: s.onOverlap === 'STACK' ? s.overlapReason.trim() || null : null,
    price: s.override && s.price !== null ? s.price : undefined,
    priceOverrideReason: s.override ? s.priceOverrideReason.trim() || null : null,
    useCredit: withPayment && s.useCredit ? true : undefined,
    payment:
      withPayment && s.takePayment && amount > 0
        ? {
            amount,
            method: s.method,
            methodOther: s.method === 'OTHER' ? s.methodOther.trim() || null : null,
            reference: s.reference.trim() || null,
          }
        : undefined,
  };
}

export function SellMembership() {
  const { id } = useParams<{ id: string }>();
  const member = useMember(id);
  const plans = usePlans();

  if (member.isPending || plans.isPending) return <Skeleton className="h-[40rem] rounded-2xl" />;
  if (!member.data) return null;
  return <SaleForm member={member.data} plans={(plans.data ?? []).filter((p) => p.status === 'ACTIVE')} />;
}

/** YYYY-MM-DD only; anything else is ignored. */
const parseAsIsoDate = createParser({
  parse: (v) => (/^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null),
  serialize: (v: string) => v,
});

function SaleForm({ member, plans }: { member: MemberDetail; plans: Plan[] }) {
  const t = useTranslations('sell');
  const tc = useTranslations('common');
  // "Renew membership" for someone who has had one, else "Add membership"
  const action = membershipActionKey(member.membership.status);
  const router = useRouter();
  const canOverride = useCan('subscriptions.override_price');
  const canAdjust = useCan('subscriptions.adjust');
  const canManagePlans = useCan('plans.manage');
  const canPay = useCanAct('payments', 'payments.record');
  const sell = useSellMembership(member.id);
  // From the member calendar: "sell from this day" → a custom start date
  const [start] = useQueryState('start', parseAsIsoDate);
  const [state, setState] = useState<SaleState>(() =>
    start ? { ...INITIAL, startMode: 'CUSTOM', startDate: start } : INITIAL,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = <K extends keyof SaleState>(key: K, value: SaleState[K]) => {
    setState((s) => ({ ...s, [key]: value }));
    setErrors((e) => {
      const { [key]: _gone, ...rest } = e;
      return rest;
    });
  };

  // Preview everything except the payment (it doesn't change the price) and debounce typing.
  const previewInput = useMemo(() => toSaleInput(state, undefined, false), [state]);
  const debounced = useDebouncedValue(previewInput, 350);
  const preview = useSalePreview(member.id, debounced);
  const p = preview.data;
  // Preview problems tied to a field (unknown promotion code, bad date) show on that field.
  const previewFieldErrors = isApiError(preview.error) ? preview.error.fieldErrors : {};
  const fieldError = (key: string) => errors[key] ?? previewFieldErrors[key];
  const previewError = Object.keys(previewFieldErrors).length ? null : preview.error;

  const option = plans.flatMap((pl) => pl.options).find((o) => o.id === state.priceOptionId);
  const discounts = useSaleDiscounts(option?.planId ?? null);
  const currency = option?.currency ?? 'RWF';
  const credit = p?.credit;
  const hasCredit = !!credit && credit.available > 0;
  const creditToThis = state.useCredit && hasCredit ? credit.toThis : 0;
  // The desk takes what the credit doesn't cover, unless typed otherwise.
  const due = p ? Math.max(p.price - creditToThis, 0) : undefined;
  const amount = state.amount ?? due ?? 0;
  // Ask how to handle an overlap once one is found, and keep the choice visible after picking
  // (the preview then reports the dates with the choice applied).
  const overlapActive = (!!p && p.overlapsWith.length > 0) || !!state.onOverlap;
  // e.g. 409 REPLACE_NOT_POSSIBLE: the preview fails, but the choice must stay on screen to change it
  const overlapError =
    isApiError(preview.error) && preview.error.code.startsWith('REPLACE') ? preview.error.message : undefined;
  const needsOverlapChoice = !!p && p.overlapsWith.length > 0 && !state.onOverlap;
  const paying = canPay && state.takePayment && amount > 0;

  const submit = async () => {
    const body = toSaleInput(state, due, canPay);
    if (!body) return setErrors({ planId: t('choosePlanFirst') });
    try {
      const created = await sell.mutateAsync(body);
      toast.success(t('sold', { plan: created.planName, name: member.fullName }), {
        description: created.creditUsed?.amount
          ? t('soldWithCredit', { amount: formatMoney(created.creditUsed.amount, created.currency) })
          : undefined,
        action: created.payment
          ? {
              label: t('printReceipt'),
              onClick: () => router.push(`/payments/${created.payment!.id}/receipt`),
            }
          : undefined,
      });
      router.replace(`/members/${member.id}`);
    } catch (err) {
      setErrors(
        isApiError(err)
          ? { ...err.fieldErrors, _: err.fieldErrors._ ?? errorMessage(err) }
          : { _: errorMessage(err) },
      );
    }
  };

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href={`/members/${member.id}`}>
          <ArrowLeft data-icon="inline-start" /> {member.fullName}
        </Link>
      </Button>
      <PageHeader title={tc(action)} description={t('subtitle', { name: member.fullName })} />
      <PaymentWaitingWarning
        member={member}
        currency={member.subscriptions[0]?.currency ?? 'RWF'}
        linkToProfile
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="space-y-6">
          {/* 1. plan */}
          <Card>
            <CardHeader>
              <CardTitle>{t('choosePlan')}</CardTitle>
            </CardHeader>
            <CardContent>
              {plans.length === 0 ? (
                <PrerequisiteAlert
                  title={t('noPlansTitle')}
                  action={
                    canManagePlans ? (
                      <Button asChild size="sm" variant="outline">
                        <Link href="/plans">{t('managePlans')}</Link>
                      </Button>
                    ) : null
                  }
                >
                  {canManagePlans ? t('noPlans') : t('noPlansAsk')}
                </PrerequisiteAlert>
              ) : (
                <PlanChooser
                  plans={plans}
                  value={state.priceOptionId}
                  label={t('choosePlan')}
                  onChange={(id) =>
                    setState((st) => ({ ...st, priceOptionId: id, discountIds: [], onOverlap: null }))
                  }
                />
              )}
              {errors.planId || errors.priceOptionId ? (
                <p className="mt-3 text-caption font-semibold text-destructive-soft-foreground">
                  {errors.planId ?? errors.priceOptionId}
                </p>
              ) : null}
            </CardContent>
          </Card>

          {overlapActive ? (
            <OverlapChoice
              preview={p}
              value={state.onOverlap}
              reason={state.overlapReason}
              currency={currency}
              canAdjust={canAdjust}
              error={fieldError('onOverlap') ?? fieldError('overlapReason') ?? overlapError}
              onChange={(v) => set('onOverlap', v)}
              onReason={(v) => set('overlapReason', v)}
            />
          ) : null}

          {/* 2. dates & price */}
          <Card>
            <CardContent>
              <FieldGroup>
                <Field>
                  <FieldLabel>{t('start')}</FieldLabel>
                  <ToggleGroup
                    type="single"
                    variant="outline"
                    value={state.startMode}
                    onValueChange={(v) => {
                      if (!v) return;
                      set('startMode', v as StartMode);
                      // a chosen day starts on the first free one, never overlapping
                      if (v === 'CUSTOM' && !state.startDate && p) set('startDate', p.firstFreeDate);
                    }}
                    className="flex-wrap"
                  >
                    {(['DEFAULT', 'IMMEDIATE', 'AFTER_CURRENT', 'CUSTOM'] as const)
                      .filter((m) => m !== 'AFTER_CURRENT' || !!member.membership.validUntil)
                      .map((m) => (
                        <ToggleGroupItem key={m} value={m} className="px-3">
                          {t(`startModes.${m}`)}
                        </ToggleGroupItem>
                      ))}
                  </ToggleGroup>
                  {member.membership.validUntil ? (
                    <FieldDescription>
                      {t('currentUntil', { date: formatDate(member.membership.validUntil) })}
                    </FieldDescription>
                  ) : null}
                </Field>
                {state.startMode === 'CUSTOM' ? (
                  <Field data-invalid={!!fieldError('startDate')}>
                    <FieldLabel htmlFor="startDate">{t('startDate')}</FieldLabel>
                    <StartDatePicker
                      value={state.startDate || null}
                      onChange={(d) => set('startDate', d)}
                      taken={p?.takenRanges ?? []}
                      firstFreeDate={p?.firstFreeDate}
                      range={
                        p && state.startDate && p.startDate === state.startDate
                          ? { start: p.startDate, end: p.endDate }
                          : null
                      }
                      allowTaken
                    />
                    <FieldError>{fieldError('startDate')}</FieldError>
                  </Field>
                ) : null}

                <Field data-invalid={!!fieldError('promotionCode')}>
                  <FieldLabel htmlFor="promotionCode">{t('promo')}</FieldLabel>
                  <Input
                    id="promotionCode"
                    className="max-w-xs uppercase"
                    placeholder={t('promoPlaceholder')}
                    value={state.promotionCode}
                    onChange={(e) => set('promotionCode', e.target.value.toUpperCase())}
                  />
                  <FieldDescription>{t('promoHint')}</FieldDescription>
                  <FieldError>{fieldError('promotionCode')}</FieldError>
                </Field>

                {option && discounts.data?.length ? (
                  <Field data-invalid={!!fieldError('discountIds')}>
                    <FieldLabel>{t('discounts')}</FieldLabel>
                    <FieldDescription>{t('discountsHint')}</FieldDescription>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {discounts.data.map((d) => {
                        const checked = state.discountIds.includes(d.id);
                        return (
                          <label
                            key={d.id}
                            className={cn(
                              'flex cursor-pointer items-start gap-3 rounded-xl border p-3',
                              checked ? 'border-primary bg-accent' : 'bg-card hover:border-brand-300',
                            )}
                          >
                            <Checkbox
                              className="mt-0.5"
                              checked={checked}
                              onCheckedChange={(v) =>
                                set(
                                  'discountIds',
                                  v === true
                                    ? [...state.discountIds, d.id]
                                    : state.discountIds.filter((id) => id !== d.id),
                                )
                              }
                            />
                            <span className="min-w-0">
                              <span className="block font-semibold">{d.name}</span>
                              <span className="block text-caption text-muted-foreground">{d.label}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                    <FieldError>{fieldError('discountIds')}</FieldError>
                  </Field>
                ) : null}
                {state.discountIds.length ? (
                  <Field>
                    <FieldLabel htmlFor="discountReason">{t('discountReason')}</FieldLabel>
                    <Input
                      id="discountReason"
                      value={state.discountReason}
                      onChange={(e) => set('discountReason', e.target.value)}
                    />
                  </Field>
                ) : null}

                {canOverride ? (
                  <>
                    <Field orientation="horizontal">
                      <FieldContent>
                        <FieldLabel htmlFor="override">{t('specialPrice')}</FieldLabel>
                      </FieldContent>
                      <Switch
                        id="override"
                        checked={state.override}
                        onCheckedChange={(v) => set('override', v)}
                      />
                    </Field>
                    {state.override ? (
                      <div className="grid gap-5 sm:grid-cols-[14rem_1fr]">
                        <Field data-invalid={!!fieldError('price')}>
                          <FieldLabel htmlFor="price">{t('price')}</FieldLabel>
                          <MoneyInput
                            id="price"
                            currency={currency}
                            value={state.price}
                            onChange={(v) => set('price', v)}
                          />
                          <FieldError>{fieldError('price')}</FieldError>
                        </Field>
                        <Field data-invalid={!!fieldError('priceOverrideReason')}>
                          <FieldLabel htmlFor="priceOverrideReason">{t('priceReason')}</FieldLabel>
                          <Textarea
                            id="priceOverrideReason"
                            rows={2}
                            placeholder={t('priceReasonPlaceholder')}
                            value={state.priceOverrideReason}
                            onChange={(e) => set('priceOverrideReason', e.target.value)}
                          />
                          <FieldError>{fieldError('priceOverrideReason')}</FieldError>
                        </Field>
                      </div>
                    ) : null}
                  </>
                ) : null}
              </FieldGroup>
            </CardContent>
          </Card>

          {/* 3. payment */}
          {canPay ? (
            <Card>
              <CardContent>
                <FieldGroup>
                  {hasCredit ? (
                    // money the payer already has with the gym: hard to miss, so it gets used
                    <label
                      htmlFor="useCredit"
                      className={cn(
                        'flex cursor-pointer items-start gap-3 rounded-2xl bg-success-soft p-4 text-success-soft-foreground ring-1 ring-success/25 transition',
                        state.useCredit && 'ring-2 ring-success',
                      )}
                    >
                      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-background/70">
                        <Wallet className="size-5.5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-caption font-bold tracking-wide uppercase">
                          {p?.billingAccount
                            ? t('creditTitleAccount', { name: p.billingAccount.name })
                            : t('creditTitle')}
                        </span>
                        <span className="block text-h3 font-extrabold tabular-nums">
                          {t('creditAvailable', { amount: formatMoney(credit.available, currency) })}
                        </span>
                        <span className="mt-0.5 block text-body text-foreground">
                          {state.useCredit ? (
                            <CreditSplit credit={credit} currency={currency} />
                          ) : (
                            t('creditHint')
                          )}
                        </span>
                      </span>
                      <Switch
                        id="useCredit"
                        className="mt-1"
                        checked={state.useCredit}
                        onCheckedChange={(v) => {
                          set('useCredit', v);
                          set('amount', null); // follow the new amount due
                        }}
                      />
                    </label>
                  ) : null}
                  <Field orientation="horizontal">
                    <FieldContent>
                      <FieldLabel htmlFor="takePayment">{t('takePayment')}</FieldLabel>
                    </FieldContent>
                    <Switch
                      id="takePayment"
                      checked={state.takePayment}
                      onCheckedChange={(v) => set('takePayment', v)}
                    />
                  </Field>
                  {state.takePayment ? (
                    <>
                      <Field data-invalid={!!errors['payment.amount']}>
                        <FieldLabel htmlFor="amount">{t('amount')}</FieldLabel>
                        <MoneyInput
                          id="amount"
                          className="max-w-xs"
                          currency={currency}
                          value={amount || null}
                          onChange={(v) => set('amount', v)}
                        />
                        <FieldError>{errors['payment.amount']}</FieldError>
                      </Field>
                      <Field>
                        <FieldLabel>{t('method')}</FieldLabel>
                        <PaymentMethodPicker value={state.method} onChange={(m) => set('method', m)} />
                      </Field>
                      {state.method === 'OTHER' ? (
                        <Field data-invalid={!!errors['payment.methodOther']}>
                          <FieldLabel htmlFor="methodOther">{t('methodOther')}</FieldLabel>
                          <Input
                            id="methodOther"
                            value={state.methodOther}
                            onChange={(e) => set('methodOther', e.target.value)}
                          />
                          <FieldError>{errors['payment.methodOther']}</FieldError>
                        </Field>
                      ) : null}
                      {state.method !== 'CASH' ? (
                        <Field>
                          <FieldLabel htmlFor="reference">{t('reference')}</FieldLabel>
                          <Input
                            id="reference"
                            className="max-w-sm"
                            placeholder={t('referencePlaceholder')}
                            value={state.reference}
                            onChange={(e) => set('reference', e.target.value)}
                          />
                        </Field>
                      ) : null}
                    </>
                  ) : null}
                </FieldGroup>
              </CardContent>
            </Card>
          ) : null}
        </div>

        {/* summary: sticky on desktop, after the form on phones */}
        <div className="space-y-4 lg:sticky lg:top-6">
          <Summary
            preview={p}
            loading={preview.isFetching}
            error={previewError}
            amount={paying ? amount : 0}
            fromCredit={creditToThis}
            currency={currency}
          />
          <FormError message={errors._} />
          <Button
            size="lg"
            className="w-full"
            disabled={!p || needsOverlapChoice}
            loading={sell.isPending}
            onClick={() => void submit()}
          >
            {tc(action)}
            {paying ? ' ·' : null}
            {paying ? <Money amount={amount} currency={currency} /> : null}
          </Button>
        </div>
      </div>
    </div>
  );
}

function Summary({
  preview,
  loading,
  error,
  amount,
  fromCredit,
  currency,
}: {
  preview: SubscriptionPreview | undefined;
  loading: boolean;
  error: unknown;
  amount: number;
  /** Credit that goes to this membership. */
  fromCredit: number;
  currency: string;
}) {
  const t = useTranslations('sell');
  if (!preview) {
    return (
      <Card>
        <CardContent className="text-body text-muted-foreground">
          {error ? errorMessage(error) : loading ? <Skeleton className="h-24" /> : t('choosePlanFirst')}
        </CardContent>
      </Card>
    );
  }
  const remaining = preview.price - fromCredit - amount;
  return (
    <Card className={cn('transition-opacity', loading && 'opacity-70')}>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          {t('summary')}
          <Badge variant="secondary">{t(`kinds.${preview.kind}`)}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <p className="font-bold">
            {preview.planName} · {preview.priceOption.label}
          </p>
          <p className="text-caption text-muted-foreground tabular-nums">
            {formatDate(preview.startDate)} – {formatDate(preview.endDate)}
          </p>
        </div>

        {preview.overlapsWith.length && !preview.onOverlap ? (
          <Alert variant="warning">
            <TriangleAlert />
            <AlertDescription>{t('chooseOverlap')}</AlertDescription>
          </Alert>
        ) : null}

        <dl className="space-y-2 text-body">
          <Row label={t('listPrice')} amount={preview.listPrice} currency={currency} />
          {preview.saleSaving > 0 ? (
            <Row label={t('saleSaving')} amount={-preview.saleSaving} currency={currency} discount />
          ) : null}
          {preview.discounts.applied.map((d, i) => (
            <Row key={i} label={d.label} amount={-d.amount} currency={currency} discount />
          ))}
          {preview.overridden ? (
            <Row label={t('specialPrice')} amount={preview.price} currency={currency} />
          ) : null}
          <Separator />
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-title">{t('total')}</dt>
            <dd>
              <Money amount={preview.price} currency={currency} className="text-h3" />
            </dd>
          </div>
          {fromCredit > 0 ? <Row label={t('fromCredit')} amount={fromCredit} currency={currency} /> : null}
          {amount > 0 || fromCredit > 0 ? (
            <>
              {amount > 0 ? <Row label={t('paidNow')} amount={amount} currency={currency} /> : null}
              {remaining > 0 ? (
                <Row label={t('remaining')} amount={remaining} currency={currency} warn />
              ) : null}
              {remaining < 0 ? <Row label={t('creditKept')} amount={-remaining} currency={currency} /> : null}
            </>
          ) : null}
        </dl>

        {preview.discounts.notApplied.map((d, i) => (
          <p key={i} className="flex gap-2 text-caption text-muted-foreground">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            {d.message}
          </p>
        ))}
      </CardContent>
    </Card>
  );
}

/** Where the credit goes: what the payer already owes first, then this membership. */
function CreditSplit({ credit, currency }: { credit: SaleCreditOutlook; currency: string }) {
  const t = useTranslations('sell');
  const m = (v: number) => formatMoney(v, currency);
  return (
    <span>
      {credit.toAlreadyOwed > 0
        ? credit.toThis > 0
          ? t('creditSplitBoth', { owed: m(credit.toAlreadyOwed), this: m(credit.toThis) })
          : t('creditSplitOwedOnly', { owed: m(credit.toAlreadyOwed) })
        : t('creditSplitThis', { this: m(credit.toThis) })}
      {credit.left > 0 ? ` ${t('creditLeft', { left: m(credit.left) })}` : null}
    </span>
  );
}

function Row({
  label,
  amount,
  currency,
  discount,
  warn,
}: {
  label: string;
  amount: number;
  currency: string;
  discount?: boolean;
  warn?: boolean;
}) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={cn('font-semibold', discount && 'text-link', warn && 'text-warning-soft-foreground')}>
        {amount < 0 ? '− ' : null}
        <Money amount={Math.abs(amount)} currency={currency} />
      </dd>
    </div>
  );
}

function OverlapChoice({
  preview,
  value,
  reason,
  currency,
  canAdjust,
  error,
  onChange,
  onReason,
}: {
  preview: SubscriptionPreview | undefined;
  value: OverlapResolution | null;
  reason: string;
  currency: string;
  canAdjust: boolean;
  error?: string;
  onChange: (v: OverlapResolution) => void;
  onReason: (v: string) => void;
}) {
  const t = useTranslations('sell');
  // REPLACE and STACK change other memberships, so they need subscriptions.adjust
  const choices = OVERLAP_RESOLUTIONS.filter((c) => c === 'START_AFTER' || canAdjust);
  const names = preview
    ? [...new Set([...preview.overlapsWith, ...preview.replaces].map((o) => o.planName))].join(', ')
    : '';
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TriangleAlert className="size-4 text-warning" /> {t('overlapTitle')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {names ? (
          <p className="text-body text-muted-foreground">{t('overlapBody', { plans: names })}</p>
        ) : null}
        <div role="radiogroup" className="grid gap-2 sm:grid-cols-3">
          {choices.map((c) => (
            <button
              key={c}
              type="button"
              role="radio"
              aria-checked={value === c}
              onClick={() => onChange(c)}
              className={cn(
                'rounded-xl border p-3 text-left transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                value === c
                  ? 'border-primary bg-accent ring-1 ring-primary'
                  : 'bg-card hover:border-brand-300',
              )}
            >
              <span className="block font-semibold">{t(`overlapChoices.${c}.title`)}</span>
              <span className="block text-caption text-muted-foreground">
                {t(`overlapChoices.${c}.body`)}
              </span>
            </button>
          ))}
        </div>
        {value === 'REPLACE' && preview?.replaces.length ? (
          <ul className="space-y-2 rounded-xl bg-muted p-3 text-caption">
            {preview.replaces.map((r) => (
              <li key={r.id}>
                <p className="font-semibold">
                  {t('replaceLine', {
                    plan: r.planName,
                    date: formatDate(r.newEndDate),
                    old: formatDate(r.endDate),
                  })}
                </p>
                {r.problem ? (
                  <p className="text-destructive-soft-foreground">{r.problem}</p>
                ) : r.unusedDays > 0 ? (
                  <p className="text-muted-foreground">
                    {t('unused', { days: r.unusedDays, value: formatMoney(r.unusedValue, currency) })}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        ) : null}
        {value === 'STACK' ? (
          <Field>
            <FieldLabel htmlFor="overlapReason">{t('stackReason')}</FieldLabel>
            <Input
              id="overlapReason"
              placeholder={t('stackReasonPlaceholder')}
              value={reason}
              onChange={(e) => onReason(e.target.value)}
            />
          </Field>
        ) : null}
        {error ? (
          <p className="text-caption font-semibold text-destructive-soft-foreground">{error}</p>
        ) : null}
      </CardContent>
    </Card>
  );
}

/**
 * Plans as one calm list to choose from: a plan with one price is a single row (name, length,
 * what's included, price); a plan with several prices gets a header and a row per price. Longer
 * periods also show what they come to a month, which is how members compare.
 */
function PlanChooser({
  plans,
  value,
  label,
  onChange,
}: {
  plans: Plan[];
  value: string | null;
  label: string;
  onChange: (priceOptionId: string) => void;
}) {
  const t = useTranslations('sell');
  const tp = useTranslations('plans');
  const detail = (o: PriceOption) =>
    o.pricingKind === 'PERIOD' && o.durationValue && o.durationUnit
      ? tp('duration', { value: o.durationValue, unit: tp(`units.${o.durationUnit}`) })
      : o.pricingKind === 'VISIT_PACK'
        ? tp('visits', { count: o.visitLimit ?? 0, days: o.validityDays ?? 0 })
        : tp(`kinds.${o.pricingKind}`);
  const months = (o: PriceOption) =>
    o.pricingKind !== 'PERIOD' || !o.durationValue
      ? 0
      : o.durationUnit === 'MONTH'
        ? o.durationValue
        : o.durationUnit === 'YEAR'
          ? o.durationValue * 12
          : 0;
  const included = (plan: Plan) =>
    plan.benefits.length
      ? plan.benefits.slice(0, 3).join(', ') +
        (plan.benefits.length > 3 ? ` +${plan.benefits.length - 3}` : '')
      : null;

  const row = (plan: Plan, o: PriceOption, single: boolean) => {
    const selected = value === o.id;
    const m = months(o);
    return (
      <button
        key={o.id}
        type="button"
        role="radio"
        aria-checked={selected}
        onClick={() => onChange(o.id)}
        className={cn(
          'flex w-full items-center gap-3.5 py-3.5 pr-4 text-left transition-colors focus-visible:bg-muted/60 focus-visible:outline-none sm:pr-5',
          single ? 'pl-4 sm:pl-5' : 'pl-8 sm:pl-12',
          selected ? 'bg-accent/60 shadow-[inset_3px_0_0_var(--color-primary)]' : 'hover:bg-muted/40',
        )}
      >
        <span
          aria-hidden
          className={cn(
            'grid size-5 shrink-0 place-items-center rounded-full border-2 transition-colors',
            selected ? 'border-primary' : 'border-input',
          )}
        >
          {selected ? <span className="size-2.5 rounded-full bg-primary" /> : null}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{single ? plan.name : o.label}</span>
          <span className="block truncate text-caption text-muted-foreground">
            {[single && o.label !== plan.name ? o.label : null, detail(o), single ? included(plan) : null]
              .filter((x, i, all) => x && all.indexOf(x) === i)
              .join(' · ')}
          </span>
        </span>
        <span className="shrink-0 text-right">
          {o.salePrice !== null ? (
            <Money
              amount={o.basePrice}
              currency={o.currency}
              className="block text-caption text-muted-foreground line-through"
            />
          ) : null}
          <Money
            amount={o.price}
            currency={o.currency}
            className="block font-heading text-[1.0625rem] font-extrabold"
          />
          {m >= 2 ? (
            <span className="block text-caption text-muted-foreground tabular-nums">
              {t('perMonth', { amount: formatMoney(Math.round(o.price / m / 100) * 100, o.currency) })}
            </span>
          ) : null}
        </span>
      </button>
    );
  };

  return (
    <div role="radiogroup" aria-label={label} className="divide-y overflow-hidden rounded-xl border">
      {plans.map((plan) => {
        const options = plan.options.filter((o) => o.status === 'ACTIVE');
        if (!options.length) return null;
        if (options.length === 1) return row(plan, options[0]!, true);
        return (
          <div key={plan.id} className="divide-y">
            <div className="bg-muted/30 px-4 py-2.5 sm:px-5">
              <p className="font-bold">{plan.name}</p>
              {included(plan) ? (
                <p className="truncate text-caption text-muted-foreground">{included(plan)}</p>
              ) : null}
            </div>
            {options.map((o) => row(plan, o, false))}
          </div>
        );
      })}
    </div>
  );
}
