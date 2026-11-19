'use client';

import { BellRing, MessageCircle, MessageSquare } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { usePortalMessages } from '@/features/portal/queries';
import { formatDateTime } from '@/lib/format';
import type { OutboundChannel } from '@/shared';

const ICONS: Record<OutboundChannel, typeof BellRing> = {
  PUSH: BellRing,
  WHATSAPP: MessageCircle,
  SMS: MessageSquare,
};
const SHOWN = 5;

/** What the gym sent this member in the last 90 days (app notifications, WhatsApp, SMS). */
export function GymMessages({ token }: { token: string }) {
  const t = useTranslations('portal.messages');
  const { data: messages } = usePortalMessages(token);
  const [all, setAll] = useState(false);
  const list = (messages ?? []).filter((m) => m.body);
  if (!list.length) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        <ul className="divide-y">
          {(all ? list : list.slice(0, SHOWN)).map((m) => {
            const Icon = ICONS[m.channel];
            return (
              <li key={m.id} className="flex gap-3 py-2.5">
                <Icon
                  className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                  aria-label={t(`channels.${m.channel}`)}
                />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-body whitespace-pre-line">{m.body}</p>
                  <p className="text-caption text-muted-foreground">
                    {formatDateTime(m.sentAt ?? m.createdAt)} · {t(`channels.${m.channel}`)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
        {list.length > SHOWN && !all ? (
          <Button variant="ghost" size="sm" onClick={() => setAll(true)}>
            {t('showAll', { count: list.length })}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
