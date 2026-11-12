'use client';

import {
  Archive,
  ArchiveRestore,
  Eye,
  EyeOff,
  MoreHorizontal,
  Pencil,
  Plus,
  Sparkles,
  Tags,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { Money } from '@/components/money';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useCan, useMe } from '@/features/auth/queries';
import { usePlans, useStarterPlans, useUpdatePlan } from '@/features/plans/queries';
import { errorMessage } from '@/lib/api/errors';
import { cn } from '@/lib/utils';
import type { Plan, PriceOption } from '@/shared';

import { OptionDialog } from './option-dialog';
import { PlanDialog } from './plan-dialog';

export function PlansPage() {
  const t = useTranslations('plans');
  const canManage = useCan('plans.manage');
  const currency = useMe().data?.tenant?.currency ?? 'RWF';
  const [showArchived, setShowArchived] = useState(false);
  const { data: plans, isPending } = usePlans(showArchived);
  const starter = useStarterPlans();

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle', { currency })}
        actions={
          <>
            <label className="flex items-center gap-2 text-caption font-semibold">
              <Switch checked={showArchived} onCheckedChange={setShowArchived} />
              {t('showArchived')}
            </label>
            {canManage ? (
              <PlanDialog
                trigger={
                  <Button variant="pop">
                    <Plus data-icon="inline-start" /> {t('add')}
                  </Button>
                }
              />
            ) : null}
          </>
        }
      />

      {isPending ? (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-64 rounded-2xl" />
          ))}
        </div>
      ) : !plans?.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Tags />
            </EmptyMedia>
            <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('starterBody')}</EmptyDescription>
          </EmptyHeader>
          {canManage ? (
            <EmptyContent className="flex-row flex-wrap justify-center gap-2">
              <Button
                variant="pop"
                loading={starter.isPending}
                onClick={() =>
                  starter.mutate(undefined, { onError: (err) => toast.error(errorMessage(err)) })
                }
              >
                <Sparkles data-icon="inline-start" /> {t('starter')}
              </Button>
              <PlanDialog trigger={<Button variant="outline">{t('add')}</Button>} />
            </EmptyContent>
          ) : null}
        </Empty>
      ) : (
        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} canManage={canManage} />
          ))}
        </div>
      )}
    </div>
  );
}

function PlanCard({ plan, canManage }: { plan: Plan; canManage: boolean }) {
  const t = useTranslations('plans');
  const update = useUpdatePlan();
  const archived = plan.status === 'ARCHIVED';
  const options = plan.options.filter((o) => o.status === 'ACTIVE' || archived);
  const [editOpen, setEditOpen] = useState(false);

  const setStatus = (status: 'ACTIVE' | 'ARCHIVED') =>
    update.mutate({ id: plan.id, body: { status } }, { onError: (err) => toast.error(errorMessage(err)) });

  return (
    <Card className={cn(archived && 'opacity-70')}>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          {plan.name}
          {archived ? <Badge variant="neutral">{t('archived')}</Badge> : null}
        </CardTitle>
        <CardDescription className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1">
            {plan.isPublic ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
            {plan.isPublic ? t('public') : t('private')}
          </span>
          {plan.activeMembers !== undefined ? (
            <span>{t('activeMembers', { count: plan.activeMembers })}</span>
          ) : null}
        </CardDescription>
        {canManage ? (
          <CardAction>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" aria-label={`${plan.name} actions`}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onSelect={() => setEditOpen(true)}>
                  <Pencil /> {t('edit')}
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                {archived ? (
                  <DropdownMenuItem onSelect={() => setStatus('ACTIVE')}>
                    <ArchiveRestore /> {t('unarchive')}
                  </DropdownMenuItem>
                ) : (
                  <DropdownMenuItem variant="destructive" onSelect={() => setStatus('ARCHIVED')}>
                    <Archive /> {t('archive')}
                  </DropdownMenuItem>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
            <PlanDialog plan={plan} open={editOpen} onOpenChange={setEditOpen} />
          </CardAction>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-4">
        {plan.description ? <p className="text-body text-muted-foreground">{plan.description}</p> : null}
        {plan.benefits.length ? (
          <ul className="flex flex-wrap gap-1.5">
            {plan.benefits.map((b) => (
              <li key={b}>
                <Badge variant="secondary">{b}</Badge>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="space-y-2">
          <p className="overline">{t('options')}</p>
          <ul className="divide-y rounded-xl border overflow-hidden">
            {options.map((o) => (
              <OptionRow key={o.id} plan={plan} option={o} canManage={canManage && !archived} />
            ))}
          </ul>
          {canManage && !archived ? (
            <OptionDialog
              plan={plan}
              trigger={
                <Button variant="ghost" size="sm" className="-ml-2">
                  <Plus data-icon="inline-start" /> {t('optionForm.add')}
                </Button>
              }
            />
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
}

function OptionRow({ plan, option: o, canManage }: { plan: Plan; option: PriceOption; canManage: boolean }) {
  const t = useTranslations('plans');
  const [open, setOpen] = useState(false);
  const detail =
    o.pricingKind === 'PERIOD' && o.durationValue && o.durationUnit
      ? t('duration', { value: o.durationValue, unit: t(`units.${o.durationUnit}`) })
      : o.pricingKind === 'VISIT_PACK'
        ? t('visits', { count: o.visitLimit ?? 0, days: o.validityDays ?? 0 })
        : t(`kinds.${o.pricingKind}`);
  const row = (
    <>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 font-semibold">
          {o.label}
          {o.isDefault ? (
            <Badge variant="outline" className="h-5 text-[0.6875rem]">
              {t('default')}
            </Badge>
          ) : null}
        </span>
        <span className="block text-caption text-muted-foreground">{detail}</span>
      </span>
      <span className="text-right">
        {o.salePrice !== null ? (
          <Money
            amount={o.basePrice}
            currency={o.currency}
            className="block text-caption text-muted-foreground line-through"
          />
        ) : null}
        <Money amount={o.price} currency={o.currency} className="font-bold" />
      </span>
    </>
  );
  if (!canManage) return <li className="flex items-center gap-3 px-3 py-2.5">{row}</li>;
  return (
    <li>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
      >
        {row}
      </button>
      <OptionDialog plan={plan} option={o} open={open} onOpenChange={setOpen} />
    </li>
  );
}
