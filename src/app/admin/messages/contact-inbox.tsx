'use client';

import { Check, Inbox, Mail, MessageCircle, Phone, RotateCcw } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { toast } from 'sonner';

import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useAdminMessageStatus, useAdminMessages } from '@/features/platform-admin/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';

const FILTERS = ['NEW', 'HANDLED', 'all'] as const;
const digits = (phone: string) => phone.replace(/[^\d]/g, '');

/** Messages people sent through the site's contact form: answer them, then mark them handled. */
export function ContactInbox() {
  const t = useTranslations('admin.messages');
  const [filter, setFilter] = useQueryState('show', parseAsStringLiteral(FILTERS).withDefault('NEW'));
  const { data, isPending } = useAdminMessages(filter);
  const setStatus = useAdminMessageStatus();

  return (
    <div className="space-y-6">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <ToggleGroup
        type="single"
        variant="outline"
        value={filter}
        onValueChange={(v) => v && void setFilter(v === 'NEW' ? null : (v as (typeof FILTERS)[number]))}
      >
        {FILTERS.map((f) => (
          <ToggleGroupItem key={f} value={f} className="px-3">
            {t(`filters.${f}`)}
            {f === 'NEW' && data?.unread ? (
              <span className="text-muted-foreground tabular-nums">{data.unread}</span>
            ) : null}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      {isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !data?.items.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Inbox />
            </EmptyMedia>
            <EmptyTitle>{filter === 'NEW' ? t('emptyNew') : t('empty')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="space-y-3">
          {data.items.map((m) => {
            const busy = setStatus.isPending && setStatus.variables?.id === m.id;
            const handled = m.status === 'HANDLED';
            return (
              <li key={m.id}>
                <Card className={handled ? 'py-0 opacity-75' : 'py-0'}>
                  <CardContent className="space-y-3 p-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold">{m.name}</p>
                      {m.gymName ? (
                        <span className="text-caption text-muted-foreground">· {m.gymName}</span>
                      ) : null}
                      <Badge
                        variant={
                          m.topic === 'SUPPORT' ? 'warning' : m.topic === 'GYM_SIGNUP' ? 'info' : 'neutral'
                        }
                      >
                        {t(`topics.${m.topic}`)}
                      </Badge>
                      {handled ? (
                        <Badge variant="success">
                          <Check data-icon="inline-start" /> {t('handled')}
                        </Badge>
                      ) : null}
                      <span className="ml-auto text-caption text-muted-foreground">
                        {formatDateTime(m.createdAt)}
                      </span>
                    </div>
                    <p className="text-body break-words whitespace-pre-line">{m.message}</p>
                    <div className="flex flex-wrap gap-2">
                      <Button asChild size="sm" variant="outline">
                        <a href={`mailto:${m.email}`}>
                          <Mail data-icon="inline-start" /> {m.email}
                        </a>
                      </Button>
                      {m.phone ? (
                        <>
                          <Button asChild size="sm" variant="outline">
                            <a href={`https://wa.me/${digits(m.phone)}`} target="_blank" rel="noreferrer">
                              <MessageCircle data-icon="inline-start" /> {t('whatsapp')}
                            </a>
                          </Button>
                          <Button asChild size="sm" variant="ghost">
                            <a href={`tel:${m.phone}`}>
                              <Phone data-icon="inline-start" /> {m.phone}
                            </a>
                          </Button>
                        </>
                      ) : null}
                      <Button
                        size="sm"
                        variant={handled ? 'ghost' : 'default'}
                        className="sm:ml-auto"
                        loading={busy}
                        onClick={() =>
                          setStatus.mutate(
                            { id: m.id, status: handled ? 'NEW' : 'HANDLED' },
                            {
                              onSuccess: () => toast.success(handled ? t('markedNew') : t('markedHandled')),
                              onError: (e) => toast.error(errorMessage(e)),
                            },
                          )
                        }
                      >
                        {handled ? (
                          <>
                            <RotateCcw data-icon="inline-start" /> {t('markNew')}
                          </>
                        ) : (
                          <>
                            <Check data-icon="inline-start" /> {t('markHandled')}
                          </>
                        )}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
