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
  Star,
  Tags,
  Trash2,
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
import { usePlans, useStarterPlans, useUpdatePlan, useUpdatePriceOption } from '@/features/plans/queries';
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
          <ul className="divide-y overflow-hidden rounded-xl border">
            {options.map((o) => (
              <OptionRow key={o.id} plan={plan} option={o} canManage={canManage && !archived} />
            ))}
          </ul>
          {canManage && !archived ? <RemovedOptions plan={plan} /> : null}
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

/** Options taken off sale: folded away, each can be put back. */
function RemovedOptions({ plan }: { plan: Plan }) {
  const t = useTranslations('plans');
  const update = useUpdatePriceOption();
  const removed = plan.options.filter((o) => o.status === 'ARCHIVED');
  if (!removed.length) return null;
  return (
    <details className="group text-caption">
      <summary className="cursor-pointer list-none font-semibold text-muted-foreground hover:text-foreground [&::-webkit-details-marker]:hidden">
        {t('removedOptions', { count: removed.length })}
      </summary>
      <ul className="mt-2 divide-y rounded-xl border border-dashed">
        {removed.map((o) => (
          <li key={o.id} className="flex items-center gap-3 px-3 py-2">
            <span className="min-w-0 flex-1 truncate text-muted-foreground line-through">{o.label}</span>
            <Money amount={o.price} currency={o.currency} className="text-muted-foreground" />
            <Button
              size="sm"
              variant="outline"
              loading={update.isPending && update.variables?.optionId === o.id}
              onClick={() =>
                update.mutate(
                  { planId: plan.id, optionId: o.id, body: { status: 'ACTIVE' } },
                  {
                    onSuccess: () => toast.success(t('restored', { label: o.label })),
                    onError: (e) => toast.error(errorMessage(e)),
                  },
                )
              }
            >
              {t('putBack')}
            </Button>
          </li>
        ))}
      </ul>
    </details>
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
    <li className="flex items-center">
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex min-w-0 flex-1 items-center gap-3 py-2.5 pr-1 pl-3 text-left hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
      >
        {row}
      </button>
      <OptionMenu plan={plan} option={o} onEdit={() => setOpen(true)} />
      <OptionDialog plan={plan} option={o} open={open} onOpenChange={setOpen} />
    </li>
  );
}

/**
 * Edit, make default, remove: right on the row. Removing takes the option off sale (memberships
 * already sold keep working) with an Undo; the default option first hands that role to another.
 */
function OptionMenu({ plan, option: o, onEdit }: { plan: Plan; option: PriceOption; onEdit: () => void }) {
  const t = useTranslations('plans');
  const update = useUpdatePriceOption();
  const others = plan.options.filter((x) => x.status === 'ACTIVE' && x.id !== o.id).length;
  const patch = (body: { status?: 'ACTIVE' | 'ARCHIVED'; isDefault?: boolean }) =>
    update.mutateAsync({ planId: plan.id, optionId: o.id, body });
  const remove = async () => {
    try {
      await patch({ status: 'ARCHIVED' });
      toast.success(t('optionForm.removed', { label: o.label }), {
        action: {
          label: t('optionForm.undo'),
          onClick: () => void patch({ status: 'ACTIVE' }).catch((e: unknown) => toast.error(errorMessage(e))),
        },
      });
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          className="mr-1.5 shrink-0"
          aria-label={t('optionActions', { label: o.label })}
        >
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuItem onSelect={onEdit}>
          <Pencil /> {t('edit')}
        </DropdownMenuItem>
        {!o.isDefault ? (
          <DropdownMenuItem
            onSelect={() =>
              void patch({ isDefault: true })
                .then(() => toast.success(t('madeDefault', { label: o.label })))
                .catch((e: unknown) => toast.error(errorMessage(e)))
            }
          >
            <Star /> {t('makeDefault')}
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSeparator />
        {others && !o.isDefault ? (
          <DropdownMenuItem variant="destructive" onSelect={() => void remove()}>
            <Trash2 /> {t('optionForm.remove')}
          </DropdownMenuItem>
        ) : (
          <p className="px-2 py-1.5 text-caption text-muted-foreground">
            {others ? t('optionForm.defaultCantRemove') : t('optionForm.onlyOption')}
          </p>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
