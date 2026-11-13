'use client';

import {
  ArrowLeft,
  BellRing,
  Eye,
  Info,
  MoreHorizontal,
  Pencil,
  Play,
  Plus,
  Sparkles,
  Trash2,
  TriangleAlert,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/page-header';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan } from '@/features/auth/queries';
import { useMessagingStatus, useReminderMutations, useReminderRules } from '@/features/messaging/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { ReminderRule, ReminderRunResult } from '@/shared';
import { useHasFeature } from '@/features/saas/queries';
import { UpgradeCard } from '@/components/plan/upgrade-card';

import { RuleDialog, hourLabel } from './rule-dialog';
import { RunResultDialog } from './run-result';

/** Rules that message members automatically (expiring, owing, birthdays…), with preview before sending. */
export function RemindersPage() {
  const hasReminders = useHasFeature('reminders');
  const t = useTranslations('messaging.reminders');
  const tt = useTranslations('messaging.reminders.triggers');
  const canEdit = useCan('settings.manage');
  const { data: rules, isPending } = useReminderRules();
  const { data: status } = useMessagingStatus();
  const m = useReminderMutations();
  const [editing, setEditing] = useState<ReminderRule | 'new' | null>(null);
  const [result, setResult] = useState<ReminderRunResult | null>(null);
  const [confirmRun, setConfirmRun] = useState<ReminderRule | 'all' | null>(null);
  const [starterChannel, setStarterChannel] = useState<'WHATSAPP' | 'SMS'>('WHATSAPP');
  const onError = (err: unknown) => toast.error(errorMessage(err));
  const anyActive = !!rules?.some((r) => r.isActive);

  const run = (dryRun: boolean, ruleId?: string) =>
    m.run.mutate(
      { dryRun, ruleId },
      {
        onSuccess: (r) => {
          setConfirmRun(null);
          setResult(r);
        },
        onError,
      },
    );

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/messages">
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Link>
      </Button>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          canEdit && rules?.length ? (
            <>
              <Button
                variant="outline"
                disabled={!anyActive}
                loading={m.run.isPending && m.run.variables?.dryRun}
                onClick={() => run(true)}
              >
                {m.run.isPending && m.run.variables?.dryRun ? null : <Eye data-icon="inline-start" />}{' '}
                {t('previewAll')}
              </Button>
              <Button variant="pop" onClick={() => setEditing('new')}>
                <Plus data-icon="inline-start" /> {t('new')}
              </Button>
            </>
          ) : null
        }
      />
      {hasReminders ? null : <UpgradeCard feature="reminders" />}
      {status?.provider === 'log' ? (
        <Alert variant="info">
          <Info />
          <AlertDescription>{t('logOnly')}</AlertDescription>
        </Alert>
      ) : null}
      <p className="text-caption text-muted-foreground">{t('rulesOfThumb')}</p>

      {isPending || !rules ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !rules.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <BellRing />
            </EmptyMedia>
            <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('emptyBody')}</EmptyDescription>
          </EmptyHeader>
          {canEdit ? (
            <EmptyContent className="space-y-3">
              <ToggleGroup
                type="single"
                variant="outline"
                value={starterChannel}
                onValueChange={(v) => v && setStarterChannel(v as 'WHATSAPP' | 'SMS')}
              >
                <ToggleGroupItem value="WHATSAPP" className="px-3">
                  WhatsApp
                </ToggleGroupItem>
                <ToggleGroupItem value="SMS" className="px-3">
                  SMS
                </ToggleGroupItem>
              </ToggleGroup>
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  variant="pop"
                  loading={m.starter.isPending}
                  onClick={() =>
                    m.starter.mutate(starterChannel, {
                      onSuccess: () => toast.success(t('starterAdded')),
                      onError,
                    })
                  }
                >
                  {m.starter.isPending ? null : <Sparkles data-icon="inline-start" />} {t('starter')}
                </Button>
                <Button variant="outline" onClick={() => setEditing('new')}>
                  <Plus data-icon="inline-start" /> {t('new')}
                </Button>
              </div>
              <p className="flex items-start justify-center gap-1.5 text-caption font-semibold text-warning-soft-foreground">
                <TriangleAlert className="mt-0.5 size-3.5 shrink-0" /> {t('starterNote')}
              </p>
            </EmptyContent>
          ) : null}
        </Empty>
      ) : (
        <Card className="py-0">
          <CardContent className="px-0">
            <ul className="divide-y">
              {rules.map((r) => (
                <li key={r.id} className={cn('flex items-start gap-3 p-4', !r.isActive && 'opacity-60')}>
                  <Switch
                    className="mt-1"
                    aria-label={r.isActive ? t('turnOff') : t('turnOn')}
                    checked={r.isActive}
                    disabled={!canEdit || (m.update.isPending && m.update.variables?.id === r.id)}
                    onCheckedChange={(isActive) =>
                      m.update.mutate(
                        { id: r.id, body: { isActive } },
                        {
                          onSuccess: () => toast.success(isActive ? t('turnedOn') : t('turnedOff')),
                          onError,
                        },
                      )
                    }
                  />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-semibold">{tt(`${r.trigger}.when`, { days: r.days })}</p>
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-muted-foreground">
                      <span>
                        {r.channel === 'WHATSAPP' ? 'WhatsApp' : 'SMS'}
                        {r.channel === 'WHATSAPP' && r.smsFallback ? ` ${t('orSms')}` : ''}
                      </span>
                      <span>“{r.usesTemplate}”</span>
                      <span>{r.immediate ? t('rightAway') : t('at', { time: hourLabel(r.sendHour) })}</span>
                    </p>
                    {r.lastRunOn ? (
                      <p className="text-caption text-muted-foreground">
                        {t('lastRun', { date: formatDate(r.lastRunOn), count: r.lastSent })}
                      </p>
                    ) : null}
                  </div>
                  {!r.isActive ? <Badge variant="neutral">{t('off')}</Badge> : null}
                  {canEdit ? (
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon-sm" aria-label={t('actions')}>
                          <MoreHorizontal />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => setEditing(r)}>
                          <Pencil /> {t('edit')}
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled={!r.isActive} onSelect={() => run(true, r.id)}>
                          <Eye /> {t('preview')}
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled={!r.isActive} onSelect={() => setConfirmRun(r)}>
                          <Play /> {t('runNow')}
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          variant="destructive"
                          onSelect={() =>
                            m.remove.mutate(r.id, { onSuccess: () => toast.success(t('deleted')), onError })
                          }
                        >
                          <Trash2 /> {t('delete')}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  ) : null}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}

      {canEdit && anyActive ? (
        <div className="flex justify-end">
          <Button variant="ghost" onClick={() => setConfirmRun('all')}>
            <Play data-icon="inline-start" /> {t('runAll')}
          </Button>
        </div>
      ) : null}

      {confirmRun ? (
        <ResponsiveDialog
          open
          onOpenChange={(open) => !open && setConfirmRun(null)}
          title={t('confirmTitle')}
          description={
            confirmRun === 'all'
              ? t('confirmAll')
              : t('confirmOne', { rule: tt(`${confirmRun.trigger}.when`, { days: confirmRun.days }) })
          }
          footer={
            <>
              <ResponsiveDialogClose>
                <Button variant="outline">{t('back')}</Button>
              </ResponsiveDialogClose>
              <Button
                variant="outline"
                onClick={() => run(true, confirmRun === 'all' ? undefined : confirmRun.id)}
              >
                <Eye data-icon="inline-start" /> {t('preview')}
              </Button>
              <Button
                loading={m.run.isPending && !m.run.variables?.dryRun}
                onClick={() => run(false, confirmRun === 'all' ? undefined : confirmRun.id)}
              >
                {t('sendNow')}
              </Button>
            </>
          }
        />
      ) : null}
      {editing ? (
        <RuleDialog rule={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />
      ) : null}
      {result ? <RunResultDialog result={result} onClose={() => setResult(null)} /> : null}
    </div>
  );
}
