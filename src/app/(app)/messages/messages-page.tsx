'use client';

import { BellRing, FileText, Info } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsInteger, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';

import { MessageLog } from '@/components/message-log';
import { PageHeader } from '@/components/page-header';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/queries';
import { useMessages, useMessagingStatus } from '@/features/messaging/queries';
import { cn } from '@/lib/utils';
import { MESSAGE_STATUSES, OUTBOUND_CHANNELS, type MessageStatus, addDays, todayInTimezone } from '@/shared';

const KINDS = ['all', 'manual', 'test'] as const;

/** Every WhatsApp/SMS the gym sent, with delivery status. Send from a member's profile. */
export function MessagesPage() {
  const t = useTranslations('messaging');
  const tch = useTranslations('messaging.channels');
  const { data: me } = useMe();
  const today = todayInTimezone(me?.tenant?.timezone ?? 'Africa/Kigali');
  const { data: status } = useMessagingStatus();
  const [params, setParams] = useQueryStates(
    {
      from: parseAsString.withDefault(''),
      to: parseAsString.withDefault(''),
      channel: parseAsStringLiteral(OUTBOUND_CHANNELS),
      status: parseAsStringLiteral(MESSAGE_STATUSES),
      kind: parseAsStringLiteral(KINDS).withDefault('all'),
      page: parseAsInteger.withDefault(1),
    },
    { history: 'replace' },
  );
  const from = params.from || addDays(today, -29);
  const to = params.to || today;
  const { data, isPending, isFetching } = useMessages({
    from,
    to,
    channel: params.channel ?? undefined,
    status: params.status ?? undefined,
    kind: params.kind === 'all' ? undefined : params.kind,
    page: params.page,
    pageSize: 50,
  });
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/messages/reminders">
                <BellRing data-icon="inline-start" /> {t('remindersLink')}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link href="/messages/templates">
                <FileText data-icon="inline-start" /> {t('templatesLink')}
              </Link>
            </Button>
          </>
        }
      />
      {status?.provider === 'log' ? (
        <Alert variant="info">
          <Info />
          <AlertDescription>{t('logOnly')}</AlertDescription>
        </Alert>
      ) : null}
      {status ? (
        <p className="text-caption text-muted-foreground tabular-nums">
          {t('send.usage', { sent: status.sentToday, limit: status.dailyLimit })}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Input
          type="date"
          className="w-40"
          aria-label={t('from')}
          max={to}
          value={from}
          onChange={(e) => void setParams({ from: e.target.value || null, page: null })}
        />
        <span className="text-muted-foreground">–</span>
        <Input
          type="date"
          className="w-40"
          aria-label={t('to')}
          max={today}
          value={to}
          onChange={(e) => void setParams({ to: e.target.value || null, page: null })}
        />
        <Select
          value={params.channel ?? 'all'}
          onValueChange={(v) =>
            void setParams({
              channel: v === 'all' ? null : (v as (typeof OUTBOUND_CHANNELS)[number]),
              page: null,
            })
          }
        >
          <SelectTrigger className="w-36" aria-label={t('channel')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t('allChannels')}</SelectItem>
            <SelectItem value="WHATSAPP">WhatsApp</SelectItem>
            <SelectItem value="SMS">SMS</SelectItem>
            <SelectItem value="PUSH">{tch('PUSH')}</SelectItem>
          </SelectContent>
        </Select>
        <Select
          value={params.kind}
          onValueChange={(v) =>
            void setParams({ kind: v === 'all' ? null : (v as (typeof KINDS)[number]), page: null })
          }
        >
          <SelectTrigger className="w-36" aria-label={t('kind')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {KINDS.map((k) => (
              <SelectItem key={k} value={k}>
                {t(`kinds.${k}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {data ? (
        <div className="flex flex-wrap gap-2">
          {Object.entries(data.byStatus).map(([s, n]) => (
            <button
              key={s}
              type="button"
              onClick={() =>
                void setParams({ status: params.status === s ? null : (s as MessageStatus), page: null })
              }
            >
              <Badge variant={params.status === s ? 'default' : 'secondary'} className="h-7">
                {t(`statuses.${s as MessageStatus}`)} · {n}
              </Badge>
            </button>
          ))}
        </div>
      ) : null}

      <Card>
        <CardContent className={cn('transition-opacity', isFetching && 'opacity-60')}>
          {isPending || !data ? <Skeleton className="h-64" /> : <MessageLog items={data.items} />}
          {pages > 1 ? (
            <div className="mt-3 flex items-center justify-end gap-2 text-caption">
              <span className="text-muted-foreground">{t('page', { page: params.page, pages })}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={params.page <= 1}
                onClick={() => void setParams({ page: params.page - 1 })}
              >
                {t('previous')}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={params.page >= pages}
                onClick={() => void setParams({ page: params.page + 1 })}
              >
                {t('next')}
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
