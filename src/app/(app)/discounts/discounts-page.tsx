'use client';

import { Percent, Plus, Ticket, Zap } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDiscounts, usePromotions } from '@/features/discounts/queries';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Discount, Promotion } from '@/shared';
import { HelpTip } from '@/components/help-tip';

import { DiscountDialog } from './discount-dialog';
import { PromotionDialog } from './promotion-dialog';

const TONE: Record<string, 'success' | 'info' | 'neutral' | 'warning' | 'destructive'> = {
  ACTIVE: 'success',
  SCHEDULED: 'info',
  DRAFT: 'neutral',
  PAUSED: 'warning',
  INACTIVE: 'neutral',
  ARCHIVED: 'neutral',
  EXPIRED: 'neutral',
  USED_UP: 'warning',
};

export function DiscountsPage() {
  const t = useTranslations('discounts');
  const th = useTranslations('help');
  const [showAll, setShowAll] = useState(false);
  const discounts = useDiscounts({ status: showAll ? 'all' : 'ACTIVE' });
  const promotions = usePromotions({ state: 'all' });
  const [editing, setEditing] = useState<
    { kind: 'discount'; item?: Discount } | { kind: 'promotion'; item?: Promotion } | null
  >(null);

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <span className="inline-flex items-center gap-1.5">
            {t('title')} <HelpTip>{th('discounts.intro')}</HelpTip>
          </span>
        }
        description={t('subtitle')}
      />
      <Tabs defaultValue="discounts">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <TabsList>
            <TabsTrigger value="discounts">{t('tabs.discounts')}</TabsTrigger>
            <TabsTrigger value="promotions">{t('tabs.promotions')}</TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="discounts" className="space-y-4 pt-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="flex items-center gap-2 text-caption font-semibold">
              <Switch checked={showAll} onCheckedChange={setShowAll} />
              {t('showAll')}
            </label>
            <Button variant="pop" onClick={() => setEditing({ kind: 'discount' })}>
              <Plus data-icon="inline-start" /> {t('newDiscount')}
            </Button>
          </div>
          {discounts.isPending ? (
            <Skeleton className="h-48 rounded-2xl" />
          ) : !discounts.data?.length ? (
            <EmptyState
              icon={<Percent />}
              title={t('emptyDiscounts')}
              body={t('emptyDiscountsBody')}
              action={t('newDiscount')}
              onAction={() => setEditing({ kind: 'discount' })}
            />
          ) : (
            <Card className="py-0">
              <ul className="divide-y">
                {discounts.data.map((d) => (
                  <li key={d.id}>
                    <button
                      type="button"
                      onClick={() => setEditing({ kind: 'discount', item: d })}
                      className="flex w-full flex-wrap items-center gap-3 p-4 text-left hover:bg-muted/50"
                    >
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent font-bold text-accent-foreground">
                        <Percent className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold">{d.name}</span>
                        <span className="block truncate text-caption text-muted-foreground">
                          {d.label} · {t(`scopes.${d.scope}`)}
                          {d.plans.length ? `: ${d.plans.map((p) => p.name).join(', ')}` : ''}
                        </span>
                      </span>
                      <span className="text-right text-caption text-muted-foreground">
                        <span className="block">{validity(t, d.validFrom, d.validUntil)}</span>
                        <span className="block">
                          {t('used', { count: d.usageCount })}
                          {d.usesLeft !== null ? ` · ${t('usesLeft', { count: d.usesLeft })}` : ''}
                        </span>
                      </span>
                      <Badge variant={TONE[d.state] ?? 'neutral'}>{t(`states.${d.state}`)}</Badge>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="promotions" className="space-y-4 pt-4">
          <div className="flex justify-end">
            <Button variant="pop" onClick={() => setEditing({ kind: 'promotion' })}>
              <Plus data-icon="inline-start" /> {t('newPromotion')}
            </Button>
          </div>
          {promotions.isPending ? (
            <Skeleton className="h-48 rounded-2xl" />
          ) : !promotions.data?.length ? (
            <EmptyState
              icon={<Ticket />}
              title={t('emptyPromotions')}
              body={t('emptyPromotionsBody')}
              action={t('newPromotion')}
              onAction={() => setEditing({ kind: 'promotion' })}
            />
          ) : (
            <Card className="py-0">
              <ul className="divide-y">
                {promotions.data.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => setEditing({ kind: 'promotion', item: p })}
                      className="flex w-full flex-wrap items-center gap-3 p-4 text-left hover:bg-muted/50"
                    >
                      <span
                        className={cn(
                          'grid size-10 shrink-0 place-items-center rounded-xl',
                          p.code ? 'bg-pop text-pop-foreground' : 'bg-accent text-accent-foreground',
                        )}
                      >
                        {p.code ? <Ticket className="size-4" /> : <Zap className="size-4" />}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2 font-bold">
                          <span className="truncate">{p.name}</span>
                          {p.code ? (
                            <Badge variant="outline" className="font-mono">
                              {p.code}
                            </Badge>
                          ) : (
                            <Badge variant="secondary">{t('automatic')}</Badge>
                          )}
                        </span>
                        <span className="block truncate text-caption text-muted-foreground">
                          {p.discount.label} · {t(`audiences.${p.audience}`)}
                        </span>
                      </span>
                      <span className="text-right text-caption text-muted-foreground">
                        <span className="block">{validity(t, p.validFrom, p.validUntil)}</span>
                        <span className="block">{t('used', { count: p.usageCount })}</span>
                      </span>
                      <Badge variant={TONE[p.state] ?? 'neutral'}>{t(`states.${p.state}`)}</Badge>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {editing?.kind === 'discount' ? (
        <DiscountDialog discount={editing.item} onClose={() => setEditing(null)} />
      ) : null}
      {editing?.kind === 'promotion' ? (
        <PromotionDialog
          promotion={editing.item}
          onClose={() => setEditing(null)}
          onCreateDiscount={() => setEditing({ kind: 'discount' })}
        />
      ) : null}
    </div>
  );
}

function validity(
  t: ReturnType<typeof useTranslations<'discounts'>>,
  from: string | null,
  until: string | null,
): string {
  if (from && until) return t('validRange', { from: formatDate(from), to: formatDate(until) });
  if (from) return t('from', { date: formatDate(from) });
  if (until) return t('until', { date: formatDate(until) });
  return t('always');
}

function EmptyState({
  icon,
  title,
  body,
  action,
  onAction,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  action: string;
  onAction: () => void;
}) {
  return (
    <Empty className="rounded-2xl border border-dashed bg-card py-14">
      <EmptyHeader>
        <EmptyMedia variant="icon">{icon}</EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{body}</EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button variant="pop" onClick={onAction}>
          <Plus data-icon="inline-start" /> {action}
        </Button>
      </EmptyContent>
    </Empty>
  );
}
