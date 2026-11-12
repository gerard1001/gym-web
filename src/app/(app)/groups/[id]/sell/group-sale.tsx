'use client';

import { ArrowLeft, CircleCheck, CircleSlash, Layers } from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { Money } from '@/components/money';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { PrerequisiteAlert } from '@/components/prerequisite-alert';
import { useCan, useMe } from '@/features/auth/queries';
import type { GroupSaleInput } from '@/features/groups/api';
import { useGroup, useGroupSale } from '@/features/groups/queries';
import { usePlans } from '@/features/plans/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import {
  type GroupDetail,
  type GroupSaleLine,
  type GroupSaleResponse,
  OVERLAP_RESOLUTIONS,
  type OverlapResolution,
  type Plan,
} from '@/shared';

type StartMode = 'DEFAULT' | 'IMMEDIATE' | 'CUSTOM';

export function GroupSale() {
  const { id } = useParams<{ id: string }>();
  const group = useGroup(id);
  const plans = usePlans();
  if (group.isPending || plans.isPending || !group.data)
    return <Skeleton className="h-[36rem] rounded-2xl" />;
  return <SaleForm group={group.data} plans={(plans.data ?? []).filter((p) => p.status === 'ACTIVE')} />;
}

function SaleForm({ group, plans }: { group: GroupDetail; plans: Plan[] }) {
  const t = useTranslations('groups.sale');
  const ts = useTranslations('sell');
  const canAdjust = useCan('subscriptions.adjust');
  const canManagePlans = useCan('plans.manage');
  const currency = useMe().data?.tenant?.currency ?? 'RWF';
  const sale = useGroupSale(group.id);
  const current = group.members.filter((m) => !m.leftAt);

  const [optionId, setOptionId] = useState<string | null>(null);
  const [everyone, setEveryone] = useState(true);
  const [memberIds, setMemberIds] = useState<Set<string>>(new Set());
  const [startMode, setStartMode] = useState<StartMode>('DEFAULT');
  const [startDate, setStartDate] = useState('');
  const [onOverlap, setOnOverlap] = useState<OverlapResolution | 'SKIP'>('SKIP');
  const [overlapReason, setOverlapReason] = useState('');
  const [invoice, setInvoice] = useState(false);
  const [preview, setPreview] = useState<GroupSaleResponse | null>(null);
  const [done, setDone] = useState<GroupSaleResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // any change invalidates the preview: staff confirm exactly what they saw
  const edit =
    <T,>(setter: (v: T) => void) =>
    (v: T) => {
      setter(v);
      setPreview(null);
      setError(null);
    };

  const body = (dryRun: boolean): GroupSaleInput | null => {
    if (!optionId) return null;
    return {
      priceOptionId: optionId,
      memberIds: everyone ? undefined : [...memberIds],
      startMode,
      startDate: startMode === 'CUSTOM' && startDate ? startDate : undefined,
      onOverlap: onOverlap === 'SKIP' ? undefined : onOverlap,
      overlapReason: onOverlap === 'STACK' ? overlapReason.trim() || null : null,
      invoice: invoice && group.billingAccount ? { issue: true } : undefined,
      dryRun,
    };
  };

  const run = (dryRun: boolean) => {
    const b = body(dryRun);
    if (!b) return;
    sale.mutate(b, {
      onSuccess: (r) => {
        if (r.dryRun) setPreview(r);
        else {
          setDone(r);
          toast.success(t('done', { count: r.created.length }));
        }
      },
      onError: (err) =>
        setError(
          isApiError(err) ? (Object.values(err.fieldErrors)[0] ?? errorMessage(err)) : errorMessage(err),
        ),
    });
  };

  if (done) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('done', { count: done.created.length })} description={group.name} />
        <ResultList title={t('created')} lines={done.created} />
        <SkippedList result={done} />
        <Button asChild>
          <Link href={`/groups/${group.id}`}>{t('backToGroup')}</Link>
        </Button>
      </div>
    );
  }

  const ready =
    !!optionId &&
    (everyone || memberIds.size > 0) &&
    (onOverlap !== 'STACK' || overlapReason.trim().length > 2);

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href={`/groups/${group.id}`}>
          <ArrowLeft data-icon="inline-start" /> {group.name}
        </Link>
      </Button>
      <PageHeader title={t('title', { group: group.name })} />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>1. {t('step1')}</CardTitle>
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
                  {canManagePlans ? t('noPlansBody') : t('noPlansAsk')}
                </PrerequisiteAlert>
              ) : (
                <div role="radiogroup" className="space-y-4">
                  {plans.map((plan) => (
                    <div key={plan.id} className="space-y-2">
                      <p className="font-bold">{plan.name}</p>
                      <div className="grid gap-2 sm:grid-cols-2">
                        {plan.options
                          .filter((o) => o.status === 'ACTIVE')
                          .map((o) => (
                            <button
                              key={o.id}
                              type="button"
                              role="radio"
                              aria-checked={optionId === o.id}
                              onClick={() => edit(setOptionId)(o.id)}
                              className={cn(
                                'flex items-center justify-between gap-3 rounded-xl border p-3 text-left',
                                optionId === o.id
                                  ? 'border-primary bg-accent ring-1 ring-primary'
                                  : 'bg-card hover:border-brand-300',
                              )}
                            >
                              <span className="font-semibold">{o.label}</span>
                              <Money amount={o.price} currency={o.currency} className="font-bold" />
                            </button>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>2. {t('step2')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <ToggleGroup
                type="single"
                variant="outline"
                value={everyone ? 'all' : 'some'}
                onValueChange={(v) => v && edit(setEveryone)(v === 'all')}
              >
                <ToggleGroupItem value="all" className="px-3">
                  {t('everyone', { count: current.length })}
                </ToggleGroupItem>
                <ToggleGroupItem value="some" className="px-3">
                  {t('choose')}
                </ToggleGroupItem>
              </ToggleGroup>
              {everyone ? null : (
                <ul className="max-h-72 divide-y overflow-y-auto rounded-xl border">
                  {current.map((m) => (
                    <li key={m.id}>
                      <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-muted/50">
                        <Checkbox
                          checked={memberIds.has(m.id)}
                          onCheckedChange={(v) => {
                            const next = new Set(memberIds);
                            if (v === true) next.add(m.id);
                            else next.delete(m.id);
                            edit(setMemberIds)(next);
                          }}
                        />
                        <span className="flex-1 font-semibold">{m.fullName}</span>
                        <span className="text-caption text-muted-foreground">{m.memberNumber}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>3. {t('step3')}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <ToggleGroup
                  type="single"
                  variant="outline"
                  value={startMode}
                  onValueChange={(v) => v && edit(setStartMode)(v as StartMode)}
                  className="flex-wrap"
                >
                  {(['DEFAULT', 'IMMEDIATE', 'CUSTOM'] as const).map((m) => (
                    <ToggleGroupItem key={m} value={m} className="px-3">
                      {ts(`startModes.${m}`)}
                    </ToggleGroupItem>
                  ))}
                </ToggleGroup>
                {startMode === 'CUSTOM' ? (
                  <Input
                    type="date"
                    className="max-w-xs"
                    value={startDate}
                    onChange={(e) => edit(setStartDate)(e.target.value)}
                  />
                ) : null}
              </div>

              <div className="space-y-2">
                <p className="text-body text-muted-foreground">{t('overlapIntro')}</p>
                <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
                  {(['SKIP', ...OVERLAP_RESOLUTIONS] as const)
                    .filter((c) => c === 'SKIP' || c === 'START_AFTER' || canAdjust)
                    .map((c) => (
                      <button
                        key={c}
                        type="button"
                        role="radio"
                        aria-checked={onOverlap === c}
                        onClick={() => edit(setOnOverlap)(c)}
                        className={cn(
                          'rounded-xl border p-3 text-left text-sm',
                          onOverlap === c
                            ? 'border-primary bg-accent ring-1 ring-primary'
                            : 'bg-card hover:border-brand-300',
                        )}
                      >
                        <span className="block font-semibold">
                          {c === 'SKIP' ? t('skipOverlaps') : ts(`overlapChoices.${c}.title`)}
                        </span>
                        {c === 'SKIP' ? null : (
                          <span className="block text-caption text-muted-foreground">
                            {ts(`overlapChoices.${c}.body`)}
                          </span>
                        )}
                      </button>
                    ))}
                </div>
                {onOverlap === 'STACK' ? (
                  <Input
                    aria-label={t('stackReason')}
                    placeholder={t('stackReason')}
                    value={overlapReason}
                    onChange={(e) => edit(setOverlapReason)(e.target.value)}
                  />
                ) : null}
              </div>

              {group.billingAccount ? (
                <Field orientation="horizontal">
                  <FieldContent>
                    <FieldLabel htmlFor="gs-invoice">{t('invoice')}</FieldLabel>
                    <FieldDescription>
                      {t('invoiceHint', { account: group.billingAccount.name })}
                    </FieldDescription>
                  </FieldContent>
                  <Switch id="gs-invoice" checked={invoice} onCheckedChange={edit(setInvoice)} />
                </Field>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4 lg:sticky lg:top-6">
          {preview ? (
            <>
              <Card>
                <CardContent className="space-y-1">
                  <p className="text-caption text-muted-foreground">
                    {preview.plan.name} · {preview.priceOption.label}
                  </p>
                  <p className="text-h3">
                    {t('summary', { count: preview.totals.count })} ·{' '}
                    <Money amount={preview.totals.amount} currency={currency} />
                  </p>
                </CardContent>
              </Card>
              <ResultList title={t('willCreate')} lines={preview.wouldCreate} />
              <SkippedList result={preview} />
            </>
          ) : null}
          <FormError message={error ?? undefined} />
          {preview ? (
            <Button
              size="lg"
              className="w-full"
              disabled={!preview.totals.count}
              loading={sale.isPending}
              onClick={() => run(false)}
            >
              {t('confirm', { count: preview.totals.count })}
            </Button>
          ) : (
            <Button
              size="lg"
              className="w-full"
              disabled={!ready}
              loading={sale.isPending}
              onClick={() => run(true)}
            >
              {sale.isPending ? t('previewing') : t('preview')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

function ResultList({ title, lines }: { title: string; lines: GroupSaleLine[] }) {
  const t = useTranslations('groups.sale');
  const currency = useMe().data?.tenant?.currency ?? 'RWF';
  if (!lines.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CircleCheck className="size-4 text-success" /> {title} ({lines.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {lines.map((l) => (
            <li key={l.memberId} className="space-y-0.5 py-2 text-caption">
              <div className="flex justify-between gap-3">
                <span className="font-semibold">{l.fullName}</span>
                <Money amount={l.price} currency={currency} className="font-bold" />
              </div>
              <p className="text-muted-foreground tabular-nums">
                {formatDate(l.startDate)} – {formatDate(l.endDate)}
                {l.discounts.length ? ` · ${l.discounts.join(', ')}` : ''}
              </p>
              {l.stacked ? (
                <Badge variant="outline" className="h-5">
                  <Layers data-icon="inline-start" /> {t('stacked')}
                </Badge>
              ) : null}
              {l.replaces.map((r) => (
                <p key={r.id} className="text-warning-soft-foreground">
                  {t('replaces', { plan: r.planName, date: formatDate(r.newEndDate) })}
                </p>
              ))}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function SkippedList({ result }: { result: GroupSaleResponse }) {
  const t = useTranslations('groups.sale');
  if (!result.skipped.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CircleSlash className="size-4 text-muted-foreground" /> {t('skipped')} ({result.skipped.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {result.skipped.map((s) => (
            <li key={s.memberId} className="py-2 text-caption">
              <p className="font-semibold">{s.fullName ?? s.memberId}</p>
              <p className="text-muted-foreground">{s.message}</p>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
