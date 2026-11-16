'use client';

import { Clock, Info, MessageCircle, MessageSquare, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useCan } from '@/features/auth/queries';
import {
  useMessageTemplates,
  useMessagingStatus,
  useSendMessage,
  useTemplatePreview,
} from '@/features/messaging/queries';
import { groupCustomTemplates } from '@/features/messaging/group';
import { errorMessage, idempotencyKey, isApiError } from '@/lib/api/errors';
import { formatPhone } from '@/lib/format';
import type { MessageChannel, MessagePurpose, MessageTemplate } from '@/shared';

const MAX = 1600;

/**
 * Write to one member on WhatsApp or SMS. One idempotency key per opened dialog, so a double
 * tap or a retry after a network error never sends twice.
 */
export function SendMessageDialog({
  member,
  trigger,
}: {
  member: { id: string; fullName: string; phone: string };
  trigger: React.ReactNode;
}) {
  const t = useTranslations('messaging.send');
  const tc = useTranslations('common');
  const canMarket = useCan('messages.marketing');
  const [open, setOpen] = useState(false);
  const { data: status, isPending } = useMessagingStatus(open);
  const send = useSendMessage(member.id);
  const [channel, setChannel] = useState<MessageChannel | null>(null);
  const [purpose, setPurpose] = useState<MessagePurpose>('UTILITY');
  const [body, setBody] = useState('');
  // '' = own text; otherwise a template id: the built-in key, or "CUSTOM:<name>"
  const [templateId, setTemplateId] = useState('');
  const { data: templates } = useMessageTemplates(open);
  // a custom template is listed once per language; the member gets theirs when it's sent
  const custom = groupCustomTemplates(templates?.custom ?? [], templates?.language).map((g) => g.main);
  const usable: MessageTemplate[] = [...(templates?.builtins ?? []), ...custom].filter(
    (tpl) => tpl.isActive && tpl.key !== 'QR_CODE' && (tpl.purpose !== 'MARKETING' || canMarket),
  );
  const idOf = (tpl: MessageTemplate) => (tpl.key === 'CUSTOM' ? `CUSTOM:${tpl.name}` : tpl.key);
  const chosen = usable.find((tpl) => idOf(tpl) === templateId) ?? null;
  const { data: preview, isFetching: previewing } = useTemplatePreview(
    open && chosen
      ? {
          templateKey: chosen.key,
          templateName: chosen.key === 'CUSTOM' ? chosen.name : undefined,
          memberId: member.id,
        }
      : null,
  );
  const [key, setKey] = useState(idempotencyKey);

  const enabled = status
    ? ([status.channels.WHATSAPP.enabled && 'WHATSAPP', status.channels.SMS.enabled && 'SMS'].filter(
        Boolean,
      ) as MessageChannel[])
    : [];
  const current = channel && enabled.includes(channel) ? channel : (enabled[0] ?? null);
  const limitReached = !!status && status.sentToday >= status.dailyLimit;

  const submit = () => {
    if (!current) return;
    send.mutate(
      {
        body: chosen
          ? {
              channel: current,
              templateKey: chosen.key,
              templateName: chosen.key === 'CUSTOM' ? chosen.name : undefined,
            }
          : { channel: current, body: body.trim(), purpose },
        key,
      },
      {
        onSuccess: (m) => {
          if (m.status === 'FAILED' || m.status === 'UNDELIVERED') {
            toast.error(t('failed', { reason: m.errorMessage ?? m.errorCode ?? '' }));
            setKey(idempotencyKey()); // a new attempt is a new message
            return;
          }
          toast.success(status?.provider === 'log' ? t('sentLog') : t('sent', { name: member.fullName }));
          setOpen(false);
        },
      },
    );
  };

  const error = send.error
    ? isApiError(send.error) && send.error.code === 'NO_CONSENT'
      ? t('noConsent')
      : errorMessage(send.error)
    : null;

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setBody('');
          setTemplateId('');
          setPurpose('UTILITY');
          setKey(idempotencyKey());
          send.reset();
        }
      }}
      trigger={trigger}
      title={t('title', { name: member.fullName })}
      description={formatPhone(member.phone)}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            disabled={!current || (chosen ? !preview?.text : !body.trim()) || limitReached}
            loading={send.isPending}
            onClick={submit}
          >
            {send.isPending ? null : <Send data-icon="inline-start" />} {t('submit')}
          </Button>
        </>
      }
    >
      {isPending || !status ? (
        <Skeleton className="h-40" />
      ) : !enabled.length ? (
        <Alert variant="info">
          <Info />
          <AlertDescription>{t('noChannels')}</AlertDescription>
        </Alert>
      ) : (
        <div className="space-y-4">
          {status.provider === 'log' ? (
            <Alert variant="info">
              <Info />
              <AlertDescription>{t('logOnly')}</AlertDescription>
            </Alert>
          ) : null}
          {enabled.length > 1 ? (
            <ToggleGroup
              type="single"
              variant="outline"
              value={current ?? undefined}
              onValueChange={(v) => v && setChannel(v as MessageChannel)}
            >
              <ToggleGroupItem value="WHATSAPP" className="px-3">
                <MessageCircle /> WhatsApp
              </ToggleGroupItem>
              <ToggleGroupItem value="SMS" className="px-3">
                <MessageSquare /> SMS
              </ToggleGroupItem>
            </ToggleGroup>
          ) : null}
          {current === 'WHATSAPP' ? (
            <Alert variant={status.channels.WHATSAPP.sandbox ? 'warning' : 'info'}>
              <Clock />
              <AlertDescription>
                {t('whatsapp24h')}
                {status.channels.WHATSAPP.sandbox ? ` ${t('sandbox')}` : ''}
              </AlertDescription>
            </Alert>
          ) : null}
          {usable.length ? (
            <Field>
              <FieldLabel htmlFor="msg-template">{t('template')}</FieldLabel>
              <Select value={templateId || 'own'} onValueChange={(v) => setTemplateId(v === 'own' ? '' : v)}>
                <SelectTrigger id="msg-template" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="own">{t('ownText')}</SelectItem>
                  {usable.map((tpl) => (
                    <SelectItem key={idOf(tpl)} value={idOf(tpl)}>
                      {tpl.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
          ) : null}
          {chosen ? (
            <div className="space-y-2 rounded-xl bg-muted/50 p-3">
              <p className="overline">{t('willSend')}</p>
              <p className={`text-body whitespace-pre-line ${previewing ? 'opacity-60' : ''}`}>
                {preview?.text ?? '…'}
              </p>
              {preview?.empty.length ? (
                <p className="text-caption text-warning-soft-foreground">
                  {t('emptyValues', { list: preview.empty.join(', ') })}
                </p>
              ) : null}
              {current === 'WHATSAPP' && chosen.whatsappContentSid ? (
                <p className="text-caption text-muted-foreground">{t('approvedTemplate')}</p>
              ) : null}
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={!preview?.text}
                onClick={() => {
                  setBody(preview?.text ?? '');
                  setPurpose(chosen.purpose);
                  setTemplateId('');
                }}
              >
                {t('editFirst')}
              </Button>
            </div>
          ) : null}
          {chosen ? null : (
            <Field>
              <FieldLabel htmlFor="msg-body">{t('message')}</FieldLabel>
              <Textarea
                id="msg-body"
                autoFocus
                rows={5}
                maxLength={MAX}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder={t('placeholder')}
              />
              <FieldDescription className="flex justify-between gap-2">
                <span>
                  {current === 'SMS'
                    ? t('smsParts', { count: Math.max(1, Math.ceil(body.length / 160)) })
                    : ''}
                </span>
                <span className="tabular-nums">
                  {body.length}/{MAX}
                </span>
              </FieldDescription>
            </Field>
          )}
          {canMarket && !chosen ? (
            <Field>
              <FieldLabel>{t('purpose')}</FieldLabel>
              <ToggleGroup
                type="single"
                variant="outline"
                value={purpose}
                onValueChange={(v) => v && setPurpose(v as MessagePurpose)}
              >
                <ToggleGroupItem value="UTILITY" className="px-3">
                  {t('utility')}
                </ToggleGroupItem>
                <ToggleGroupItem value="MARKETING" className="px-3">
                  {t('marketing')}
                </ToggleGroupItem>
              </ToggleGroup>
              <FieldDescription>
                {purpose === 'MARKETING' ? t('marketingHint') : t('utilityHint')}
              </FieldDescription>
            </Field>
          ) : null}
          <p className="text-caption text-muted-foreground tabular-nums">
            {t('usage', { sent: status.sentToday, limit: status.dailyLimit })}
          </p>
          {limitReached ? <FormError message={t('limitReached')} /> : null}
          <FormError message={error ?? undefined} />
        </div>
      )}
    </ResponsiveDialog>
  );
}
