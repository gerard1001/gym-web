'use client';

import { ArrowLeft, CircleAlert, CircleCheck, Clock, FileText, Lock, Sparkles, X } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { HelpTip } from '@/components/help-tip';
import { PageHeader } from '@/components/page-header';
import { PayDetails } from '@/components/pay-details';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMe } from '@/features/auth/queries';
import { useSaasMutations, useSaasOverview, useSaasPlans } from '@/features/saas/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formatDate, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  SAAS_FEATURES,
  addDays,
  SAAS_LIMITS,
  type SaasArea,
  type SaasFeature,
  type SaasInterval,
  type SaasInvoiceInfo,
  type SaasLimit,
  type SaasOverview,
  type SaasPlanInfo,
} from '@/shared';

import { InvoiceBadge, PlanPrice, PlanSpecs, SaasStatusBadge } from '@/components/plan/plan-parts';

import { ReportPaymentDialog } from './report-payment-dialog';

const RWF = 'RWF';

/** The gym's GymPin plan: status, usage, invoices, how to pay, and changing plan (owner). */
export function BillingPage() {
  const t = useTranslations('billing');
  const { data, isPending, isError, error } = useSaasOverview();
  const [upgrade] = useQueryState('upgrade', parseAsStringLiteral(SAAS_FEATURES));
  const loaded = !!data;

  // Links from banners and toasts point at #plans / #invoices; those sections only exist once the
  // data is in, after the browser has already given up on the hash. Scroll then (or to the plans
  // when sent here to upgrade for a feature).
  useEffect(() => {
    if (!loaded) return;
    const id = window.location.hash.slice(1) || (upgrade ? 'plans' : '');
    if (id) document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [loaded, upgrade]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/settings">
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Link>
      </Button>
      <PageHeader title={t('title')} description={t('subtitle')} />
      {isPending ? (
        <Skeleton className="h-[36rem] rounded-2xl" />
      ) : isApiError(error) && error.code === 'BILLING_OFF' ? (
        <Alert variant="info">
          <Sparkles />
          <AlertDescription>{t('off')}</AlertDescription>
        </Alert>
      ) : isError || !data ? (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertDescription>{errorMessage(error)}</AlertDescription>
        </Alert>
      ) : (
        <>
          {upgrade && charging(data) && !data.plan.features.includes(upgrade) ? (
            <Alert variant="info">
              <Sparkles />
              <AlertTitle>
                {t('upgradeFor', { feature: t(`features.${upgrade}`), plan: data.plan.name })}
              </AlertTitle>
              <AlertDescription>{t('upgradeForBody')}</AlertDescription>
            </Alert>
          ) : null}
          {data.freeAccess ? (
            <Alert variant="success">
              <Sparkles />
              <AlertTitle>{t(`free.${data.freeAccess}`)}</AlertTitle>
              <AlertDescription>{t(`freeBody.${data.freeAccess}`)}</AlertDescription>
            </Alert>
          ) : null}
          {/* Free (early access / founding gym): the note above says it all; no price, renewal or cancel. */}
          {data.freeAccess ? null : <CurrentPlan data={data} />}
          {data.freeAccess && !data.invoices.length ? null : <Invoices data={data} />}
          <Usage data={data} />
          <Plans data={data} highlight={upgrade} />
        </>
      )}
    </div>
  );
}

/** Plans can be bought / paid: billing ON and the gym isn't on free access. */
function charging(data: SaasOverview) {
  return data.billing === 'ON' && !data.freeAccess;
}

/** What is paused now, or (while an invoice is late) what pauses after the grace days and when. */
function PausedInfo({ data }: { data: SaasOverview }) {
  return (
    <>
      <PausedNow data={data} />
      {data.endsIfUnpaidOn ? (
        <p className="text-caption font-semibold text-destructive-soft-foreground">
          <EndsIfUnpaid date={data.endsIfUnpaidOn} />
        </p>
      ) : null}
    </>
  );
}

function EndsIfUnpaid({ date }: { date: string }) {
  const t = useTranslations('billing');
  return <>{t('endsIfUnpaid', { date: formatDate(date) })}</>;
}

function PausedNow({ data }: { data: SaasOverview }) {
  const t = useTranslations('billing');
  const ta = useTranslations('plan.areas');
  const list = (areas: SaasArea[]) => areas.map((a) => ta(a)).join(', ');
  if (data.readOnly)
    return (
      <Alert variant="destructive">
        <Lock />
        <AlertDescription>{t('readOnly')}</AlertDescription>
      </Alert>
    );
  if (data.paused.length)
    return (
      <Alert variant="warning">
        <Lock />
        <AlertDescription>{t('pausedNow', { areas: list(data.paused) })}</AlertDescription>
      </Alert>
    );
  const firstDue = data.invoices
    .filter((i) => i.status === 'OPEN' && i.overdue)
    .map((i) => i.dueOn)
    .sort()[0];
  if (data.status === 'PAST_DUE' && firstDue && data.pausedIfUnpaid.length)
    return (
      <Alert variant="warning">
        <CircleAlert />
        <AlertDescription>
          {t('pausedIfUnpaid', {
            date: formatDate(addDays(firstDue, data.graceDays)),
            areas: list(data.pausedIfUnpaid),
          })}
        </AlertDescription>
      </Alert>
    );
  return null;
}

function useIsOwner() {
  return useMe().data?.role === 'OWNER';
}

function CurrentPlan({ data }: { data: SaasOverview }) {
  const t = useTranslations('billing');
  const th = useTranslations('help.billing');
  const owner = useIsOwner();
  const { cancel, resume } = useSaasMutations();
  const [confirmCancel, setConfirmCancel] = useState(false);
  const price = data.interval === 'YEAR' ? data.plan.annualPrice : data.plan.monthlyPrice;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          {data.plan.name}{' '}
          {data.freeAccess ? null : (
            <>
              <SaasStatusBadge status={data.status} /> <HelpTip>{th('status')}</HelpTip>
            </>
          )}
        </CardTitle>
        {charging(data) ? (
          <CardDescription>
            {t(data.interval === 'YEAR' ? 'perYear' : 'perMonth', { price: formatMoney(price, RWF) })}
            {data.vatRate ? ` · ${t('plusVat', { rate: data.vatRate })}` : null}
          </CardDescription>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-3 text-body">
        {data.discountPercent > 0 && charging(data) ? (
          <p className="font-semibold text-success-soft-foreground">
            {t('discount', { percent: data.discountPercent })}
          </p>
        ) : null}
        {!charging(data) ? null : data.status === 'TRIALING' && data.trialEndsAt ? (
          <p>{t('trialEnds', { date: formatDate(data.trialEndsAt), days: data.trialDaysLeft ?? 0 })}</p>
        ) : data.currentPeriodEnd ? (
          <p>
            {data.cancelAtPeriodEnd
              ? t('endsOn', { date: formatDate(data.currentPeriodEnd) })
              : t('renewsOn', { date: formatDate(data.currentPeriodEnd) })}
          </p>
        ) : null}
        {data.scheduledChange ? (
          <p className="text-muted-foreground">
            {t('scheduled', {
              plan: data.scheduledChange.plan.name,
              interval: t(`interval.${data.scheduledChange.interval}`),
              date: formatDate(data.scheduledChange.from),
            })}
          </p>
        ) : null}
        {data.creditBalance > 0 ? (
          <p>{t('credit', { amount: formatMoney(data.creditBalance, RWF) })}</p>
        ) : null}
        <PausedInfo data={data} />
        {owner && charging(data) && data.status !== 'TRIALING' ? (
          <div className="pt-1">
            {data.cancelAtPeriodEnd ? (
              <Button
                variant="outline"
                loading={resume.isPending}
                onClick={() => resume.mutate(undefined, { onSuccess: () => toast.success(t('resumed')) })}
              >
                {t('resume')}
              </Button>
            ) : data.status !== 'CANCELLED' ? (
              <Button
                variant="ghost"
                className="-ml-3 text-muted-foreground"
                onClick={() => setConfirmCancel(true)}
              >
                {t('cancel')}
              </Button>
            ) : null}
          </div>
        ) : null}
        <FormError message={resume.error ? errorMessage(resume.error) : undefined} />
      </CardContent>
      <ResponsiveDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title={t('cancelTitle')}
        description={t('cancelBody', { date: formatDate(data.currentPeriodEnd) })}
        footer={
          <>
            <ResponsiveDialogClose>
              <Button variant="outline">{t('keep')}</Button>
            </ResponsiveDialogClose>
            <Button
              variant="destructive"
              loading={cancel.isPending}
              onClick={() =>
                cancel.mutate(undefined, {
                  onSuccess: () => {
                    setConfirmCancel(false);
                    toast.success(t('cancelled'));
                  },
                })
              }
            >
              {t('cancelConfirm')}
            </Button>
          </>
        }
      >
        <FormError message={cancel.error ? errorMessage(cancel.error) : undefined} />
      </ResponsiveDialog>
    </Card>
  );
}

function Invoices({ data }: { data: SaasOverview }) {
  const t = useTranslations('billing');
  const [paying, setPaying] = useState<SaasInvoiceInfo | null>(null);
  const open = data.invoices.filter((i) => i.status === 'OPEN');

  return (
    <Card id="invoices" className="scroll-mt-20">
      <CardHeader>
        <CardTitle>{t('invoices')}</CardTitle>
        <CardDescription>
          {data.amountDue > 0
            ? t('amountDue', { amount: formatMoney(data.amountDue, RWF) })
            : t('nothingDue')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {open.length && charging(data) ? (
          <div className="space-y-2">
            <p className="font-semibold">{t('howToPay')}</p>
            <PayDetails payTo={data.payTo} amount={data.amountDue} currency={RWF} />
          </div>
        ) : null}
        {data.invoices.length ? (
          <ul className="divide-y rounded-xl ring-1 ring-border">
            {data.invoices.map((inv) => (
              <li key={inv.id} className="space-y-2 p-3">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">
                      {inv.number} <InvoiceBadge invoice={inv} />
                    </p>
                    <p className="text-caption text-muted-foreground">
                      {inv.description} · {formatDate(inv.periodStart)} – {formatDate(inv.periodEnd)}
                    </p>
                    <p className="text-caption text-muted-foreground">
                      {inv.status === 'OPEN'
                        ? t('dueOn', { date: formatDate(inv.dueOn) })
                        : inv.paidAt
                          ? t('paidOn', { date: formatDate(inv.paidAt) })
                          : null}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold tabular-nums">{formatMoney(inv.total, RWF)}</p>
                    {inv.status === 'OPEN' && inv.amountDue !== inv.total ? (
                      <p className="text-caption text-muted-foreground tabular-nums">
                        {t('left', { amount: formatMoney(inv.amountDue, RWF) })}
                      </p>
                    ) : null}
                  </div>
                </div>
                {inv.payments.length ? (
                  <ul className="space-y-1">
                    {inv.payments.map((p) => (
                      <li key={p.id} className="flex flex-wrap items-center gap-2 text-caption">
                        <PaymentBadge status={p.status} />
                        <span className="tabular-nums">{formatMoney(p.amount, RWF)}</span>
                        <span className="text-muted-foreground">
                          {formatDate(p.paidAt)} · {p.reference ?? p.payerPhone}
                        </span>
                        {p.status === 'REJECTED' && p.rejectReason ? (
                          <span className="text-destructive-soft-foreground">
                            {t('rejectedBecause', { reason: p.rejectReason })}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                ) : null}
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/settings/billing/invoices/${inv.id}`}>
                      <FileText data-icon="inline-start" /> {t('view')}
                    </Link>
                  </Button>
                  {inv.status === 'OPEN' && charging(data) ? (
                    <Button size="sm" variant="pop" onClick={() => setPaying(inv)}>
                      {t('reportPaid')}
                    </Button>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-body text-muted-foreground">{t('noInvoices')}</p>
        )}
      </CardContent>
      {paying ? <ReportPaymentDialog invoice={paying} onClose={() => setPaying(null)} /> : null}
    </Card>
  );
}

function PaymentBadge({ status }: { status: 'PENDING' | 'CONFIRMED' | 'REJECTED' }) {
  const t = useTranslations('billing.paymentStatus');
  const map = {
    PENDING: ['warning', Clock],
    CONFIRMED: ['success', CircleCheck],
    REJECTED: ['destructive', X],
  } as const;
  const [variant, Icon] = map[status];
  return (
    <Badge variant={variant}>
      <Icon data-icon="inline-start" /> {t(status)}
    </Badge>
  );
}

function Usage({ data }: { data: SaasOverview }) {
  const t = useTranslations('billing');
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('usage')}</CardTitle>
        <CardDescription>{t('usageBody')}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5 sm:grid-cols-2">
        {SAAS_LIMITS.map((limit) => {
          const used = data.usage[limit];
          const max = data.limits[limit];
          const over = data.overLimits.includes(limit);
          return (
            <div key={limit} className="space-y-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-semibold">{t(`limits.${limit}`)}</span>
                <span
                  className={cn(
                    'text-caption tabular-nums',
                    over && 'font-bold text-destructive-soft-foreground',
                  )}
                >
                  {max === null ? t('usedUnlimited', { used }) : t('usedOf', { used, max })}
                </span>
              </div>
              {max === null ? null : <Progress value={Math.min(100, (used / Math.max(1, max)) * 100)} />}
              {over ? (
                <p className="text-caption text-destructive-soft-foreground">{t('overLimit')}</p>
              ) : null}
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}

function Plans({ data, highlight }: { data: SaasOverview; highlight: SaasFeature | null }) {
  const t = useTranslations('billing');
  const owner = useIsOwner();
  const plans = useSaasPlans();
  const [interval, setInterval] = useState<SaasInterval>(data.interval);
  const [choosing, setChoosing] = useState<SaasPlanInfo | null>(null);
  const list = (plans.data ?? []).filter((p) => p.status === 'ACTIVE');

  return (
    <Card id="plans" className="scroll-mt-20">
      <CardHeader>
        <CardTitle>{charging(data) ? t('plans') : t('plansLater')}</CardTitle>
        <CardDescription>
          {!charging(data) ? t('plansLaterBody') : owner ? t('plansBody') : t('ownerOnly')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ToggleGroup
          type="single"
          variant="outline"
          value={interval}
          onValueChange={(v) => v && setInterval(v as SaasInterval)}
        >
          <ToggleGroupItem value="MONTH" className="px-3">
            {t('interval.MONTH')}
          </ToggleGroupItem>
          <ToggleGroupItem value="YEAR" className="px-3">
            {t('interval.YEAR')}
          </ToggleGroupItem>
        </ToggleGroup>
        {plans.isPending ? (
          <Skeleton className="h-72 rounded-2xl" />
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {list.map((p) => {
              const current =
                p.id === data.plan.id && interval === data.interval && data.status !== 'TRIALING';
              const hasIt = highlight ? p.features.includes(highlight) : false;
              return (
                <div
                  key={p.id}
                  className={cn(
                    'flex flex-col gap-3 rounded-2xl p-4 ring-1 ring-border',
                    p.id === data.plan.id && charging(data) && 'ring-2 ring-primary',
                    hasIt && 'bg-pop/10 ring-pop',
                  )}
                >
                  <div>
                    <p className="flex items-center gap-2 text-title">
                      {p.name}
                      {p.id === data.plan.id && charging(data) ? (
                        <Badge variant="secondary">{t('current')}</Badge>
                      ) : null}
                    </p>
                    {p.description ? (
                      <p className="text-caption text-muted-foreground">{p.description}</p>
                    ) : null}
                  </div>
                  <PlanPrice plan={p} interval={interval} />
                  <PlanSpecs plan={p} />
                  {charging(data) ? (
                    <Button
                      className="mt-auto"
                      variant={hasIt ? 'pop' : current ? 'outline' : 'default'}
                      disabled={!owner || current}
                      onClick={() => setChoosing(p)}
                    >
                      {current ? t('currentPlan') : t('choose', { plan: p.name })}
                    </Button>
                  ) : null}
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
      {choosing ? (
        <ChangePlanDialog data={data} plan={choosing} interval={interval} onClose={() => setChoosing(null)} />
      ) : null}
    </Card>
  );
}

function ChangePlanDialog({
  data,
  plan,
  interval,
  onClose,
}: {
  data: SaasOverview;
  plan: SaasPlanInfo;
  interval: SaasInterval;
  onClose: () => void;
}) {
  const t = useTranslations('billing');
  const tc = useTranslations('common');
  const { changePlan } = useSaasMutations();
  const cur = data.interval === 'YEAR' ? data.plan.annualPrice / 12 : data.plan.monthlyPrice;
  const next = interval === 'YEAR' ? plan.annualPrice / 12 : plan.monthlyPrice;
  const what =
    data.status === 'TRIALING'
      ? t('changeTrial')
      : next > cur
        ? t('changeUpgrade')
        : t('changeLater', { date: formatDate(data.currentPeriodEnd) });

  const err = changePlan.error;
  const over =
    isApiError(err) && err.code === 'OVER_PLAN_LIMITS'
      ? ((err.data.over as { limit: string; used: number; max: number }[] | undefined) ?? [])
      : [];

  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('changeTitle', { plan: plan.name, interval: t(`interval.${interval}`) })}
      description={what}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            loading={changePlan.isPending}
            onClick={() =>
              changePlan.mutate(
                { planId: plan.id, interval },
                {
                  onSuccess: (r) => {
                    toast.success(
                      r.effective === 'NOW'
                        ? t('changedNow', { plan: plan.name })
                        : t('changedLater', { plan: plan.name, date: formatDate(r.scheduledChange?.from) }),
                    );
                    onClose();
                  },
                },
              )
            }
          >
            {t('confirmChange')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <PlanPrice plan={plan} interval={interval} />
        {over.length ? (
          <Alert variant="destructive">
            <CircleAlert />
            <AlertTitle>{t('overTitle')}</AlertTitle>
            <AlertDescription>
              <ul className="list-disc pl-4">
                {over.map((o) => (
                  <li key={o.limit}>
                    {t('overItem', {
                      limit: (SAAS_LIMITS as readonly string[]).includes(o.limit)
                        ? t(`limits.${o.limit as SaasLimit}`)
                        : o.limit,
                      used: o.used,
                      max: o.max,
                    })}
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        ) : (
          <FormError message={err ? errorMessage(err) : undefined} />
        )}
      </div>
    </ResponsiveDialog>
  );
}
