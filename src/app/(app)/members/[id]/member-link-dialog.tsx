'use client';

import { Check, Copy, Link2, Link2Off, MessageCircle, MessageSquare } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { ResponsiveDialog } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useCan } from '@/features/auth/queries';
import { useMemberPageLinks } from '@/features/claims/queries';
import { useMessagingStatus } from '@/features/messaging/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate } from '@/lib/format';
import type { MemberDetail, MemberPageLink, MessageChannel } from '@/shared';
import { useCanAct } from '@/features/saas/queries';

/**
 * The member's personal page (/m/…): status, renew, pay the gym and send "I paid". Staff make
 * a 30-day link to copy, or send it by WhatsApp / SMS; "Stop all links" ends every link they have.
 */
export function MemberLinkDialog({ member, trigger }: { member: MemberDetail; trigger: React.ReactNode }) {
  const t = useTranslations('member.pageLink');
  const canSend = useCanAct('messaging', 'messages.send');
  const canRevoke = useCan('members.edit');
  const [open, setOpen] = useState(false);
  const links = useMemberPageLinks(member.id);
  const { data: messaging } = useMessagingStatus(open && canSend);
  const [link, setLink] = useState<MemberPageLink | null>(null);
  const [copied, setCopied] = useState(false);
  const onError = (err: unknown) => toast.error(errorMessage(err));

  const copy = (url: string) =>
    void navigator.clipboard?.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });

  const send = (channel: MessageChannel) =>
    links.send.mutate(channel, {
      onSuccess: (m) =>
        m.status === 'FAILED' || m.status === 'UNDELIVERED'
          ? toast.error(t('sendFailed', { reason: m.errorMessage ?? m.errorCode ?? '' }))
          : toast.success(t('sent', { name: member.fullName })),
      onError,
    });

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) setLink(null);
      }}
      trigger={trigger}
      title={t('title', { name: member.fullName })}
      description={t('subtitle', { name: member.fullName })}
    >
      <div className="space-y-5">
        {link ? (
          <div className="space-y-2">
            <div className="flex gap-2">
              <Input
                readOnly
                value={link.url}
                aria-label={t('link')}
                onFocus={(e) => e.currentTarget.select()}
              />
              <Button variant="outline" size="icon" aria-label={t('copy')} onClick={() => copy(link.url)}>
                {copied ? <Check className="text-success" /> : <Copy />}
              </Button>
            </div>
            <p className="text-caption text-muted-foreground">
              {t('expires', { date: formatDate(link.expiresAt) })}
            </p>
          </div>
        ) : canSend ? (
          <Button
            variant="outline"
            loading={links.create.isPending}
            onClick={() =>
              links.create.mutate(undefined, {
                onSuccess: (l) => {
                  setLink(l);
                  copy(l.url);
                  toast.success(t('copied'));
                },
                onError,
              })
            }
          >
            {links.create.isPending ? null : <Link2 data-icon="inline-start" />} {t('create')}
          </Button>
        ) : null}

        {canSend && messaging ? (
          <div className="space-y-2">
            <p className="text-caption font-semibold">{t('sendTitle')}</p>
            <div className="flex flex-wrap gap-2">
              {messaging.channels.WHATSAPP.enabled ? (
                <Button
                  variant="pop"
                  loading={links.send.isPending && links.send.variables === 'WHATSAPP'}
                  onClick={() => send('WHATSAPP')}
                >
                  <MessageCircle data-icon="inline-start" /> WhatsApp
                </Button>
              ) : null}
              {messaging.channels.SMS.enabled ? (
                <Button
                  variant="outline"
                  loading={links.send.isPending && links.send.variables === 'SMS'}
                  onClick={() => send('SMS')}
                >
                  <MessageSquare data-icon="inline-start" /> SMS
                </Button>
              ) : null}
            </div>
            <p className="text-caption text-muted-foreground">{t('sendHint')}</p>
          </div>
        ) : null}

        {canRevoke ? (
          <div className="border-t pt-4">
            <Button
              variant="ghost"
              loading={links.revoke.isPending}
              onClick={() =>
                links.revoke.mutate(undefined, {
                  onSuccess: (r) => {
                    setLink(null);
                    toast.success(t('revoked', { count: r.revoked }));
                  },
                  onError,
                })
              }
            >
              {links.revoke.isPending ? null : <Link2Off data-icon="inline-start" />} {t('revoke')}
            </Button>
            <p className="text-caption text-muted-foreground">{t('revokeHint')}</p>
          </div>
        ) : null}
      </div>
    </ResponsiveDialog>
  );
}
