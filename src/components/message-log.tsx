'use client';

import { BellRing, ImageIcon, MessageCircle, MessageSquare } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { MessageStatusBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { useMe } from '@/features/auth/queries';
import { formatDateTime, formatPhone } from '@/lib/format';
import type { OutboundMessage } from '@/shared';

/** Sent WhatsApp/SMS messages, newest first, with what happened to each. */
export function MessageLog({ items, showMember = true }: { items: OutboundMessage[]; showMember?: boolean }) {
  const t = useTranslations('messaging.log');
  const tch = useTranslations('messaging.channels');
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';

  if (!items.length) {
    return (
      <Empty className="py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MessageCircle />
          </EmptyMedia>
          <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
          <EmptyDescription>{t('emptyBody')}</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <ul className="divide-y">
      {items.map((m) => {
        const Icon =
          m.channel === 'WHATSAPP' ? MessageCircle : m.channel === 'PUSH' ? BellRing : MessageSquare;
        return (
          <li key={m.id} className="flex items-start gap-3 py-3">
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-accent text-accent-foreground">
              <Icon
                className="size-4"
                aria-label={
                  m.channel === 'WHATSAPP' ? 'WhatsApp' : m.channel === 'PUSH' ? tch('PUSH') : 'SMS'
                }
              />
            </span>
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="flex flex-wrap items-center gap-2 text-caption text-muted-foreground">
                {showMember && m.member ? (
                  <Link
                    href={`/members/${m.member.id}`}
                    className="font-semibold text-foreground hover:underline"
                  >
                    {m.member.fullName}
                  </Link>
                ) : null}
                <span className="tabular-nums">{formatPhone(m.to)}</span>
                <span>{formatDateTime(m.sentAt ?? m.createdAt, timezone)}</span>
                {m.purpose === 'MARKETING' ? <Badge variant="upcoming">{t('marketing')}</Badge> : null}
                {m.kind !== 'manual' ? (
                  <Badge variant="secondary">
                    {t(m.kind === 'test' ? 'test' : m.kind === 'qr-code' ? 'qrCode' : 'automatic')}
                  </Badge>
                ) : null}
              </p>
              <p className="text-body whitespace-pre-line">
                {m.body ?? t('template', { sid: m.contentSid ?? '' })}
              </p>
              {/* media links expire after an hour, so show a marker rather than the image */}
              {m.mediaUrl ? (
                <p className="flex items-center gap-1 text-caption text-muted-foreground">
                  <ImageIcon className="size-3.5" /> {t('image')}
                </p>
              ) : null}
              {m.errorCode || m.errorMessage ? (
                <p className="text-caption text-destructive-soft-foreground">
                  {[m.errorCode, m.errorMessage].filter(Boolean).join(': ')}
                </p>
              ) : null}
              {m.sentBy ? (
                <p className="text-caption text-muted-foreground">{t('by', { name: m.sentBy })}</p>
              ) : null}
            </div>
            <MessageStatusBadge status={m.status} className="shrink-0" />
          </li>
        );
      })}
    </ul>
  );
}
