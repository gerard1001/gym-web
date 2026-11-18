'use client';

import { RefreshCw, Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { InvoiceBadge, SaasStatusBadge } from '@/components/plan/plan-parts';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  useAdminSaasMutations,
  useAdminSaasPlans,
  useAdminSaasTenant,
  useAdminSaasTenants,
} from '@/features/saas-admin/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate, formatMoney, toLocalInput, zonedIso } from '@/lib/format';
import {
  PAYMENT_METHODS,
  PAYMENT_METHOD_LABELS,
  SAAS_LIMITS,
  SAAS_STATUSES,
  type PaymentMethod,
  type SaasAdminTenantDetail,
  type SaasAdminTenantRow,
  type SaasInterval,
  type SaasInvoiceInfo,
} from '@/shared';

import { ReasonDialog } from '../_components/reason-dialog';

const RWF = 'RWF';
const FILTERS = ['all', ...SAAS_STATUSES] as const;

function PlanBadges({ row: r }: { row: SaasAdminTenantRow }) {
  const t = useTranslations('admin.gyms');
  return (
    <div className="flex flex-wrap gap-1">
      <SaasStatusBadge status={r.status} />
      {r.pendingPayments ? (
        <Badge variant="warning">{t('pending', { count: r.pendingPayments })}</Badge>
      ) : null}
      {r.cancelAtPeriodEnd ? <Badge variant="neutral">{t('cancelling')}</Badge> : null}
      {r.freeForever ? <Badge variant="success">{t('freeForever')}</Badge> : null}
      {r.discountPercent ? (
        <Badge variant="info">{t('discountBadge', { percent: r.discountPercent })}</Badge>
      ) : null}
    </div>
  );
}

export function GymsTab() {
  const t = useTranslations('admin.gyms');
  const tb = useTranslations('billing');
  const [{ status, q }, setParams] = useQueryStates(
    { status: parseAsStringLiteral(FILTERS).withDefault('all'), q: parseAsString.withDefault('') },
    { history: 'replace' },
  );
  const { data, isPending } = useAdminSaasTenants({ status, q: q || undefined });
  const [open, setOpen] = useState<SaasAdminTenantRow | null>(null);

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <InputGroup className="sm:max-w-xs">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            value={q}
            onChange={(e) => void setParams({ q: e.target.value || null })}
            placeholder={t('search')}
            aria-label={t('search')}
          />
        </InputGroup>
        <ToggleGroup
          type="single"
          variant="outline"
          className="flex-wrap"
          value={status}
          onValueChange={(v) =>
            v && void setParams({ status: v === 'all' ? null : (v as (typeof FILTERS)[number]) })
          }
        >
          {FILTERS.map((s) => (
            <ToggleGroupItem key={s} value={s} className="px-3">
              {s === 'all' ? t('all') : tb(`status.${s}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>
      {isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : (
        <>
          {/* phones: one tappable card per gym */}
          <ul className="space-y-2 md:hidden">
            {(data ?? []).map((r) => (
              <li key={r.tenantId}>
                <button
                  type="button"
                  onClick={() => setOpen(r)}
                  className="w-full space-y-2 rounded-2xl bg-card p-4 text-left ring-1 ring-foreground/8 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                  <span className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{r.gymName}</span>
                      <span className="block truncate text-caption text-muted-foreground">
                        {r.plan.name} · {tb(`interval.${r.interval}`)}
                      </span>
                    </span>
                    {r.amountDue ? (
                      <span className="shrink-0 font-bold tabular-nums">{formatMoney(r.amountDue, RWF)}</span>
                    ) : null}
                  </span>
                  <PlanBadges row={r} />
                  <span className="block text-caption text-muted-foreground">
                    {t('until')}: {formatDate(r.trialEndsAt ?? r.currentPeriodEnd)} · {t('members')}:{' '}
                    {r.members}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <Card className="hidden overflow-x-auto py-0 md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">{t('gym')}</TableHead>
                  <TableHead>{t('plan')}</TableHead>
                  <TableHead>{t('status')}</TableHead>
                  <TableHead>{t('until')}</TableHead>
                  <TableHead className="text-right">{t('due')}</TableHead>
                  <TableHead className="px-4 text-right">{t('members')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {(data ?? []).map((r) => (
                  <TableRow key={r.tenantId} className="cursor-pointer" onClick={() => setOpen(r)}>
                    <TableCell className="px-4">
                      <p className="font-semibold">{r.gymName}</p>
                      <p className="text-caption text-muted-foreground">{r.owner?.email ?? '—'}</p>
                    </TableCell>
                    <TableCell>
                      {r.plan.name} · {tb(`interval.${r.interval}`)}
                    </TableCell>
                    <TableCell>
                      <PlanBadges row={r} />
                    </TableCell>
                    <TableCell className="tabular-nums">
                      {formatDate(r.trialEndsAt ?? r.currentPeriodEnd)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {r.amountDue ? formatMoney(r.amountDue, RWF) : '—'}
                    </TableCell>
                    <TableCell className="px-4 text-right tabular-nums">{r.members}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}
      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {open ? <TenantDetail row={open} /> : null}
        </SheetContent>
      </Sheet>
    </div>
  );
}

type Action = 'credit' | 'removeCredit' | 'trial' | 'plan' | 'deal' | null;

function TenantDetail({ row }: { row: SaasAdminTenantRow }) {
  const id = row.tenantId;
  const t = useTranslations('admin.gyms');
  const tb = useTranslations('billing');
  const { data, isPending } = useAdminSaasTenant(id);
  const m = useAdminSaasMutations();
  const [action, setAction] = useState<Action>(null);
  const [recording, setRecording] = useState<SaasInvoiceInfo | null>(null);
  const [voiding, setVoiding] = useState<SaasInvoiceInfo | null>(null);

  if (isPending || !data)
    return (
      <div className="p-4">
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    );

  return (
    <>
      <SheetHeader>
        <SheetTitle className="flex flex-wrap items-center gap-2">
          {data.gym.name} <SaasStatusBadge status={data.status} />
        </SheetTitle>
        <p className="text-caption text-muted-foreground">
          {data.gym.email} · {data.gym.phone}
        </p>
      </SheetHeader>
      <div className="space-y-6 px-4 pb-8">
        <dl className="grid grid-cols-2 gap-3 text-body">
          <Info label={t('plan')} value={`${data.plan.name} · ${tb(`interval.${data.interval}`)}`} />
          <Info
            label={data.status === 'TRIALING' ? t('trialEnds') : t('periodEnds')}
            value={formatDate(data.trialEndsAt ?? data.currentPeriodEnd)}
          />
          <Info label={t('due')} value={formatMoney(data.amountDue, RWF)} />
          <Info label={t('credit')} value={formatMoney(data.creditBalance, RWF)} />
          {data.freeAccess || data.discountPercent ? (
            <Info
              label={t('deal')}
              value={
                data.freeAccess === 'FOUNDING_GYM'
                  ? t('freeForever')
                  : t('discountBadge', { percent: data.discountPercent })
              }
            />
          ) : null}
          {SAAS_LIMITS.map((l) => (
            <Info
              key={l}
              label={tb(`limits.${l}`)}
              value={`${data.usage[l]} / ${data.limits[l] ?? '∞'}${data.overLimits.includes(l) ? ' ⚠' : ''}`}
            />
          ))}
        </dl>
        {data.scheduledChange ? (
          <p className="text-caption text-muted-foreground">
            {tb('scheduled', {
              plan: data.scheduledChange.plan.name,
              interval: tb(`interval.${data.scheduledChange.interval}`),
              date: formatDate(data.scheduledChange.from),
            })}
          </p>
        ) : null}

        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => setAction('credit')}>
            {t('addCredit')}
          </Button>
          {data.removableCredit > 0 ? (
            <Button size="sm" variant="outline" onClick={() => setAction('removeCredit')}>
              {t('removeCredit')}
            </Button>
          ) : null}
          <Button size="sm" variant="outline" onClick={() => setAction('trial')}>
            {t('extendTrial')}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setAction('plan')}>
            {t('changePlan')}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setAction('deal')}>
            {t('deal')}
          </Button>
          {/* Billing steps only run while billing mode is On. */}
          {data.billing === 'ON' ? (
            <Button
              size="sm"
              variant="ghost"
              loading={m.refreshTenant.isPending}
              onClick={() => m.refreshTenant.mutate(id, { onSuccess: () => toast.success(t('refreshed')) })}
            >
              <RefreshCw data-icon="inline-start" /> {t('refresh')}
            </Button>
          ) : null}
        </div>

        <section className="space-y-2">
          <p className="font-semibold">{tb('invoices')}</p>
          {data.invoices.length ? (
            <ul className="divide-y rounded-xl ring-1 ring-border">
              {data.invoices.map((inv) => (
                <li key={inv.id} className="space-y-2 p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="flex flex-wrap items-center gap-2 font-semibold">
                        <span className="font-mono">{inv.number}</span> <InvoiceBadge invoice={inv} />
                      </p>
                      <p className="text-caption text-muted-foreground">
                        {inv.description} · {tb('dueOn', { date: formatDate(inv.dueOn) })}
                      </p>
                    </div>
                    <p className="text-right tabular-nums">
                      <span className="font-bold">{formatMoney(inv.total, RWF)}</span>
                      {inv.status === 'OPEN' ? (
                        <span className="block text-caption text-muted-foreground">
                          {tb('left', { amount: formatMoney(inv.amountDue, RWF) })}
                        </span>
                      ) : null}
                    </p>
                  </div>
                  {inv.payments.map((p) => (
                    <p key={p.id} className="text-caption text-muted-foreground">
                      {tb(`paymentStatus.${p.status}`)} · {formatMoney(p.amount, RWF)} ·{' '}
                      {formatDate(p.paidAt)} · {p.reference ?? p.payerPhone}
                    </p>
                  ))}
                  {inv.status === 'OPEN' ? (
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={() => setRecording(inv)}>
                        {t('recordPayment')}
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setVoiding(inv)}>
                        {t('void')}
                      </Button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-caption text-muted-foreground">{tb('noInvoices')}</p>
          )}
        </section>
      </div>

      {action === 'deal' ? (
        <DealDialog row={row} detail={data} onClose={() => setAction(null)} />
      ) : action ? (
        <TenantActionDialog detail={data} action={action} onClose={() => setAction(null)} />
      ) : null}
      {recording ? <RecordPaymentDialog invoice={recording} onClose={() => setRecording(null)} /> : null}
      {voiding ? (
        <ReasonDialog
          title={t('voidTitle', { number: voiding.number })}
          description={t('voidBody')}
          action={t('void')}
          onClose={() => setVoiding(null)}
          run={(reason) => m.voidInvoice.mutateAsync({ invoiceId: voiding.id, reason })}
        />
      ) : null}
    </>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

function TenantActionDialog({
  detail,
  action,
  onClose,
}: {
  detail: SaasAdminTenantDetail;
  action: Exclude<Action, null | 'deal'>;
  onClose: () => void;
}) {
  const t = useTranslations('admin.gyms');
  const tb = useTranslations('billing');
  const tc = useTranslations('common');
  const th = useTranslations('help.admin');
  const m = useAdminSaasMutations();
  const plans = useAdminSaasPlans();
  const [amount, setAmount] = useState<number | null>(null);
  const [days, setDays] = useState('7');
  const [planId, setPlanId] = useState(detail.plan.id);
  const [interval, setInterval] = useState<SaasInterval>(detail.interval);
  const [reason, setReason] = useState('');
  const id = detail.gym.id;
  const removing = action === 'removeCredit';
  const mutation =
    action === 'credit'
      ? m.credit
      : removing
        ? m.removeCredit
        : action === 'trial'
          ? m.extendTrial
          : m.changePlan;
  const valid =
    reason.trim().length >= 3 &&
    (action === 'credit'
      ? !!amount
      : removing
        ? !!amount && amount <= detail.removableCredit
        : action === 'trial'
          ? Number(days) >= 1 && Number(days) <= 90
          : !!planId);

  const submit = () => {
    const r = reason.trim();
    const done = { onSuccess: () => (toast.success(t('saved')), onClose()) };
    if (action === 'credit') m.credit.mutate({ id, body: { amount: amount ?? 0, reason: r } }, done);
    else if (removing) m.removeCredit.mutate({ id, body: { amount: amount ?? 0, reason: r } }, done);
    else if (action === 'trial') m.extendTrial.mutate({ id, body: { days: Number(days), reason: r } }, done);
    else m.changePlan.mutate({ id, body: { planId, interval, reason: r } }, done);
  };

  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={
        action === 'credit'
          ? t('addCredit')
          : removing
            ? t('removeCredit')
            : action === 'trial'
              ? t('extendTrial')
              : t('changePlan')
      }
      description={
        action === 'credit'
          ? `${detail.gym.name}. ${th('credit')}`
          : removing
            ? `${detail.gym.name}. ${th('removeCredit')}`
            : action === 'trial'
              ? `${detail.gym.name}. ${th('extendTrial')}`
              : detail.gym.name
      }
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button disabled={!valid} loading={mutation.isPending} onClick={submit}>
            {tc('save')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {action === 'credit' || removing ? (
          <Field data-invalid={removing && !!amount && amount > detail.removableCredit}>
            <FieldLabel htmlFor="a-amount">{t('creditAmount')}</FieldLabel>
            <MoneyInput id="a-amount" currency={RWF} value={amount} onChange={setAmount} />
            {removing ? (
              <FieldDescription>
                {t('removeMax', { amount: formatMoney(detail.removableCredit, RWF) })}
              </FieldDescription>
            ) : null}
          </Field>
        ) : action === 'trial' ? (
          <Field>
            <FieldLabel htmlFor="a-days">{t('days')}</FieldLabel>
            <Input
              id="a-days"
              type="number"
              min={1}
              max={90}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="w-28"
            />
          </Field>
        ) : (
          <>
            <Field>
              <FieldLabel>{t('plan')}</FieldLabel>
              <Select value={planId} onValueChange={setPlanId}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {(plans.data ?? []).map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name}
                      {p.status === 'ARCHIVED' ? ` (${t('archived')})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <ToggleGroup
              type="single"
              variant="outline"
              value={interval}
              onValueChange={(v) => v && setInterval(v as SaasInterval)}
            >
              <ToggleGroupItem value="MONTH" className="px-3">
                {tb('interval.MONTH')}
              </ToggleGroupItem>
              <ToggleGroupItem value="YEAR" className="px-3">
                {tb('interval.YEAR')}
              </ToggleGroupItem>
            </ToggleGroup>
          </>
        )}
        <Field>
          <FieldLabel htmlFor="a-reason">{t('reasonLabel')}</FieldLabel>
          <Textarea id="a-reason" rows={2} value={reason} onChange={(e) => setReason(e.target.value)} />
        </Field>
        <FormError message={mutation.error ? errorMessage(mutation.error) : undefined} />
      </div>
    </ResponsiveDialog>
  );
}

/** A payment GymPin received directly (not reported by the gym). */
function RecordPaymentDialog({ invoice, onClose }: { invoice: SaasInvoiceInfo; onClose: () => void }) {
  const t = useTranslations('admin.gyms');
  const tc = useTranslations('common');
  const { recordPayment } = useAdminSaasMutations();
  const [now] = useState(() => toLocalInput(new Date().toISOString(), 'Africa/Kigali'));
  const [amount, setAmount] = useState<number | null>(invoice.amountDue);
  const [method, setMethod] = useState<PaymentMethod>('MTN_MOMO');
  const [reference, setReference] = useState('');
  const [paidAt, setPaidAt] = useState(now);
  const [note, setNote] = useState('');
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('recordTitle', { number: invoice.number })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            disabled={!amount}
            loading={recordPayment.isPending}
            onClick={() =>
              recordPayment.mutate(
                {
                  invoiceId: invoice.id,
                  body: {
                    amount: amount ?? 0,
                    method,
                    reference: reference.trim() || null,
                    paidAt: paidAt ? zonedIso(paidAt, 'Africa/Kigali') : undefined,
                    note: note.trim() || undefined,
                  },
                },
                { onSuccess: () => (toast.success(t('saved')), onClose()) },
              )
            }
          >
            {t('recordPayment')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field>
          <FieldLabel htmlFor="r-amount">{t('amount')}</FieldLabel>
          <MoneyInput id="r-amount" currency={RWF} value={amount} onChange={setAmount} />
        </Field>
        <Field>
          <FieldLabel>{t('method')}</FieldLabel>
          <Select value={method} onValueChange={(v) => setMethod(v as PaymentMethod)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {PAYMENT_METHODS.map((pm) => (
                <SelectItem key={pm} value={pm}>
                  {PAYMENT_METHOD_LABELS[pm]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="r-ref">{t('reference')}</FieldLabel>
          <Input id="r-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="r-when">{t('paidAt')}</FieldLabel>
          <Input
            id="r-when"
            type="datetime-local"
            max={now}
            value={paidAt}
            onChange={(e) => setPaidAt(e.target.value)}
            className="w-56"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="r-note">{t('note')}</FieldLabel>
          <Textarea id="r-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <FormError message={recordPayment.error ? errorMessage(recordPayment.error) : undefined} />
      </div>
    </ResponsiveDialog>
  );
}

/** Founding gym (never charged) and/or a lasting discount on its invoices, with a note why. */
function DealDialog({
  row,
  detail,
  onClose,
}: {
  row: SaasAdminTenantRow;
  detail: SaasAdminTenantDetail;
  onClose: () => void;
}) {
  const t = useTranslations('admin.gyms');
  const tc = useTranslations('common');
  const { deal } = useAdminSaasMutations();
  const [freeForever, setFreeForever] = useState(row.freeForever);
  const [percent, setPercent] = useState(String(row.discountPercent || 0));
  const [note, setNote] = useState(row.dealNote ?? '');
  const n = Number(percent);
  const valid = Number.isInteger(n) && n >= 0 && n <= 100;
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('dealTitle', { gym: detail.gym.name })}
      description={t('dealBody')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            disabled={!valid}
            loading={deal.isPending}
            onClick={() =>
              deal.mutate(
                {
                  id: detail.gym.id,
                  body: { freeForever, discountPercent: n, note: note.trim() || undefined },
                },
                { onSuccess: () => (toast.success(t('saved')), onClose()) },
              )
            }
          >
            {tc('save')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <label className="flex items-start gap-3">
          <Switch checked={freeForever} onCheckedChange={setFreeForever} className="mt-0.5" />
          <span>
            <span className="flex items-center gap-1 font-semibold">{t('freeForever')}</span>
            <span className="block text-caption text-muted-foreground">{t('freeForeverHint')}</span>
          </span>
        </label>
        <Field>
          <FieldLabel htmlFor="d-percent" className="flex items-center gap-1">
            {t('discountPercent')}
          </FieldLabel>
          <Input
            id="d-percent"
            type="number"
            min={0}
            max={100}
            disabled={freeForever}
            value={percent}
            onChange={(e) => setPercent(e.target.value)}
            className="w-28"
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="d-note">{t('dealNote')}</FieldLabel>
          <Textarea id="d-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>
        <FormError message={deal.error ? errorMessage(deal.error) : undefined} />
      </div>
    </ResponsiveDialog>
  );
}
