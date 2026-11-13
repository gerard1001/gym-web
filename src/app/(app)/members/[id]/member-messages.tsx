'use client';

import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { MessageLog } from '@/components/message-log';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useCan, useMe } from '@/features/auth/queries';
import { useMemberConsents, useMessages, useSetConsent } from '@/features/messaging/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDateTime } from '@/lib/format';
import { addDays, type MessageChannel, todayInTimezone } from '@/shared';

/** What the member agreed to receive, per channel, and the messages sent to them. */
export function MemberMessages({ memberId }: { memberId: string }) {
  const t = useTranslations('messaging.member');
  const canEdit = useCan('members.edit');
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const today = todayInTimezone(timezone);
  const { data: consents, isPending } = useMemberConsents(memberId);
  const setConsent = useSetConsent(memberId);
  const { data: messages, isPending: loadingLog } = useMessages({
    memberId,
    from: addDays(today, -364),
    to: today,
    pageSize: 100,
  });

  const toggle = (channel: MessageChannel, field: 'utility' | 'marketing', value: boolean) =>
    setConsent.mutate(
      { channel, [field]: value },
      { onSuccess: () => toast.success(t('saved')), onError: (err) => toast.error(errorMessage(err)) },
    );

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-1">{t('consentTitle')}</CardTitle>
          <CardDescription>{t('consentBody')}</CardDescription>
        </CardHeader>
        <CardContent>
          {isPending || !consents ? (
            <Skeleton className="h-24" />
          ) : (
            <ul className="divide-y">
              {consents.map((c) => (
                <li key={c.channel} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
                  <div className="min-w-32 flex-1">
                    <p className="font-semibold">{c.channel === 'WHATSAPP' ? 'WhatsApp' : 'SMS'}</p>
                    <p className="text-caption text-muted-foreground">
                      {c.source === 'MEMBER_REPLY'
                        ? t('byReply', { date: formatDateTime(c.updatedAt, timezone) })
                        : c.source
                          ? t('byStaff', { date: formatDateTime(c.updatedAt, timezone) })
                          : t('default')}
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-caption font-semibold">
                    <Switch
                      checked={c.utility}
                      disabled={!canEdit || setConsent.isPending}
                      onCheckedChange={(v) => toggle(c.channel, 'utility', v)}
                    />
                    {t('utility')}
                  </label>
                  <label className="flex items-center gap-2 text-caption font-semibold">
                    <Switch
                      checked={c.marketing}
                      disabled={!canEdit || setConsent.isPending}
                      onCheckedChange={(v) => toggle(c.channel, 'marketing', v)}
                    />
                    {t('marketing')}
                  </label>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>{t('logTitle')}</CardTitle>
        </CardHeader>
        <CardContent>
          {loadingLog || !messages ? (
            <Skeleton className="h-32" />
          ) : (
            <MessageLog items={messages.items} showMember={false} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
