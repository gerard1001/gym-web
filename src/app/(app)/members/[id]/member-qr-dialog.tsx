'use client';

import { Download, MessageCircle, Printer, QrCode, RefreshCw, ShieldOff } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { QRCodeCanvas } from 'qrcode.react';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { ResponsiveDialog } from '@/components/responsive-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useMemberQr, useQrMutations } from '@/features/attendance/queries';
import { useCan, useMe } from '@/features/auth/queries';
import { useMessagingStatus } from '@/features/messaging/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDateTime, formatPhone } from '@/lib/format';
import type { MemberDetail, MemberQrIssued, OutboundMessage } from '@/shared';
import { useCanAct } from '@/features/saas/queries';

/**
 * The member's check-in QR code. The backend only returns the code text when it is issued, so
 * the image can be saved or printed right then; later it can only be replaced or revoked.
 */
export function MemberQrDialog({ member, trigger }: { member: MemberDetail; trigger: React.ReactNode }) {
  const t = useTranslations('member.qr');
  const canEdit = useCan('members.edit');
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const [open, setOpen] = useState(false);
  const { data: status, isPending } = useMemberQr(member.id, open);
  const { issue, revoke, send } = useQrMutations(member.id);
  const [issued, setIssued] = useState<MemberQrIssued | null>(null);
  // sending on WhatsApp: confirm first (it replaces the card), then show what happened
  const canMessage = useCanAct('messaging', 'messages.send');
  const { data: messaging } = useMessagingStatus(open && canEdit && canMessage);
  const canSend = canEdit && canMessage && !!messaging?.images && !member.archivedAt;
  const [confirming, setConfirming] = useState(false);
  const [sent, setSent] = useState<OutboundMessage | null>(null);
  const sendFailed = !!sent && (sent.status === 'FAILED' || sent.status === 'UNDELIVERED');

  const sendOnWhatsApp = () =>
    send.mutate(undefined, {
      onSuccess: (r) => {
        setConfirming(false);
        setIssued(r.qr);
        setSent(r.message);
      },
      // checked before anything changes: the current card still works
      onError: (err) => {
        setConfirming(false);
        toast.error(errorMessage(err));
      },
    });
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const make = () =>
    issue.mutate(undefined, {
      onSuccess: (r) => setIssued(r),
      onError: (err) => toast.error(errorMessage(err)),
    });

  const download = () => {
    const url = canvasRef.current?.toDataURL('image/png');
    if (!url) return;
    const a = document.createElement('a');
    a.href = url;
    a.download = `${member.memberNumber}-qr.png`;
    a.click();
  };

  const print = () => {
    const url = canvasRef.current?.toDataURL('image/png');
    if (!url || !issued) return;
    const w = window.open('', '_blank', 'width=420,height=560');
    if (!w) return;
    const doc = w.document;
    doc.title = `${member.fullName} QR`;
    const wrap = doc.createElement('div');
    wrap.style.cssText = 'font-family:sans-serif;text-align:center;padding:24px';
    const img = doc.createElement('img');
    img.src = url;
    img.style.cssText = 'width:260px;height:260px';
    const name = doc.createElement('h2');
    name.textContent = member.fullName;
    const num = doc.createElement('p');
    num.textContent = `${member.memberNumber} · ${me?.tenant?.name ?? ''}`;
    wrap.append(img, name, num);
    doc.body.append(wrap);
    img.onload = () => {
      w.focus();
      w.print();
    };
  };

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setIssued(null);
          setSent(null);
          setConfirming(false);
        }
      }}
      trigger={trigger}
      title={t('title', { name: member.fullName })}
      description={t('subtitle')}
    >
      {issued ? (
        <div className="space-y-4">
          <div className="mx-auto w-fit rounded-2xl bg-white p-4">
            <QRCodeCanvas ref={canvasRef} value={issued.qr} size={240} marginSize={2} level="M" />
          </div>
          <p className="text-center text-caption text-muted-foreground tabular-nums">
            {member.fullName} · {member.memberNumber}
          </p>
          {sent ? (
            <Alert variant={sendFailed ? 'destructive' : 'success'}>
              <MessageCircle />
              <AlertDescription>
                {sendFailed
                  ? t('sendFailed', { reason: sent.errorMessage ?? sent.errorCode ?? '' })
                  : t('sentOk', { phone: formatPhone(sent.to) })}
              </AlertDescription>
            </Alert>
          ) : null}
          <Alert variant="warning">
            <AlertDescription>{t('onceNote')}</AlertDescription>
          </Alert>
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={download}>
              <Download data-icon="inline-start" /> {t('download')}
            </Button>
            <Button variant="outline" onClick={print}>
              <Printer data-icon="inline-start" /> {t('print')}
            </Button>
          </div>
        </div>
      ) : isPending || !status ? (
        <Skeleton className="h-32" />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl bg-muted/50 p-4">
            <QrCode className="size-8 shrink-0 text-muted-foreground" />
            <div className="min-w-0 text-body">
              {status.active ? (
                <>
                  <p className="font-semibold">
                    {t('activeSince', { date: formatDateTime(status.issuedAt, timezone) })}
                  </p>
                  <p className="text-caption text-muted-foreground">
                    {status.lastUsedAt
                      ? t('lastUsed', { date: formatDateTime(status.lastUsedAt, timezone) })
                      : t('neverUsed')}
                  </p>
                </>
              ) : (
                <p className="font-semibold">{t('none')}</p>
              )}
            </div>
          </div>
          {confirming ? (
            <div className="space-y-3 rounded-xl bg-muted/50 p-3">
              <p className="text-body">
                {t('sendConfirm', { phone: formatPhone(member.phone) })}
                {status.active ? ` ${t('sendReplaces')}` : ''}
                {messaging?.channels.WHATSAPP.sandbox ? ` ${t('sendSandbox')}` : ''}
              </p>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setConfirming(false)}>
                  {t('back')}
                </Button>
                <Button loading={send.isPending} onClick={sendOnWhatsApp}>
                  {send.isPending ? null : <MessageCircle data-icon="inline-start" />} {t('sendNow')}
                </Button>
              </div>
            </div>
          ) : canEdit && !member.archivedAt ? (
            <div className="flex flex-wrap gap-2">
              {canSend ? (
                <Button variant="pop" onClick={() => setConfirming(true)}>
                  <MessageCircle data-icon="inline-start" /> {t('send')}
                </Button>
              ) : null}
              <Button loading={issue.isPending} onClick={make}>
                {issue.isPending ? null : status.active ? (
                  <RefreshCw data-icon="inline-start" />
                ) : (
                  <QrCode data-icon="inline-start" />
                )}
                {status.active ? t('replace') : t('issue')}
              </Button>
              {status.active ? (
                <Button
                  variant="ghost"
                  loading={revoke.isPending}
                  onClick={() =>
                    revoke.mutate(undefined, {
                      onSuccess: () => toast.success(t('revoked')),
                      onError: (err) => toast.error(errorMessage(err)),
                    })
                  }
                >
                  {revoke.isPending ? null : <ShieldOff data-icon="inline-start" />} {t('revoke')}
                </Button>
              ) : null}
            </div>
          ) : null}
          {status.active && canEdit ? (
            <p className="text-caption text-muted-foreground">{t('replaceHint')}</p>
          ) : null}
        </div>
      )}
    </ResponsiveDialog>
  );
}
