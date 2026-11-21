'use client';

import { CircleCheck, CircleDashed, Send } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { LanguageSelect } from '@/components/language-select';
import { PhoneInput } from '@/components/phone-input';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMessagingStatus, useTestMessage } from '@/features/messaging/queries';
import { useUpdateTenant } from '@/features/tenant/queries';
import { errorMessage } from '@/lib/api/errors';
import { LANGUAGE_NAMES, type MessageChannel, type TenantSettings } from '@/shared';

/** Is WhatsApp/SMS (and app push) set up, and does a test message arrive? (settings.manage) */
export function MessagingCard({ settings }: { settings: TenantSettings }) {
  const t = useTranslations('messaging.settings');
  const { data: status, isPending, refetch } = useMessagingStatus();
  const update = useUpdateTenant();
  const test = useTestMessage();
  const [channel, setChannel] = useState<MessageChannel>('WHATSAPP');
  const [to, setTo] = useState('');
  const [body, setBody] = useState('');

  const row = (label: string, on: boolean, note?: string) => (
    // icon never shrinks; the note goes on its own line, so phones don't squeeze the label
    <li className="flex items-start gap-2.5 text-body">
      {on ? (
        <CircleCheck className="mt-0.5 size-4.5 shrink-0 text-success" />
      ) : (
        <CircleDashed className="mt-0.5 size-4.5 shrink-0 text-muted-foreground" />
      )}
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="font-semibold">{label}</span>
          <span className="text-muted-foreground">{on ? t('on') : t('off')}</span>
        </span>
        {note ? <span className="block text-caption text-muted-foreground">{note}</span> : null}
      </span>
    </li>
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('body')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {isPending || !status ? (
          <Skeleton className="h-24" />
        ) : (
          <>
            <ul className="space-y-2.5">
              {row(
                'WhatsApp',
                status.channels.WHATSAPP.enabled,
                status.channels.WHATSAPP.sandbox ? t('sandbox') : undefined,
              )}
              {row('SMS', status.channels.SMS.enabled)}
              {row(t('callbacks'), status.callbacks, status.callbacks ? undefined : t('callbacksOff'))}
              {row(
                t('push'),
                status.push.provider !== 'log',
                t('membersWithApp', { count: status.push.membersWithApp }),
              )}
            </ul>
            <label className="flex items-start gap-3 rounded-xl bg-muted/50 p-3">
              <Switch
                className="mt-0.5"
                checked={status.push.pushFirst}
                disabled={update.isPending}
                onCheckedChange={(pushFirst) =>
                  update.mutate(
                    { pushFirst },
                    {
                      onSuccess: () => {
                        void refetch();
                        toast.success(pushFirst ? t('pushFirstOn') : t('pushFirstOff'));
                      },
                      onError: (e) => toast.error(errorMessage(e)),
                    },
                  )
                }
              />
              <span>
                <span className="block font-semibold">{t('pushFirst')}</span>
                <span className="block text-caption text-muted-foreground">{t('pushFirstHint')}</span>
              </span>
            </label>
            <Field>
              <FieldLabel htmlFor="msg-language">{t('language')}</FieldLabel>
              <LanguageSelect
                id="msg-language"
                className="w-56"
                value={settings.defaultLanguage}
                disabled={update.isPending}
                onChange={(defaultLanguage) =>
                  defaultLanguage &&
                  defaultLanguage !== settings.defaultLanguage &&
                  update.mutate(
                    { defaultLanguage },
                    {
                      onSuccess: () =>
                        toast.success(t('languageSaved', { language: LANGUAGE_NAMES[defaultLanguage] })),
                      onError: (e) => toast.error(errorMessage(e)),
                    },
                  )
                }
              />
              <FieldDescription>{t('languageHint')}</FieldDescription>
            </Field>
            <p className="text-caption text-muted-foreground">
              {status.provider === 'log' ? t('logOnly') : t('provider', { provider: status.provider })} ·{' '}
              {t('usage', { sent: status.sentToday, limit: status.dailyLimit })}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/messages/templates">{t('templates')}</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/messages/reminders">{t('reminders')}</Link>
              </Button>
            </div>
            <form
              className="space-y-3 rounded-xl bg-muted/50 p-3"
              onSubmit={(e) => {
                e.preventDefault();
                test.mutate(
                  { channel, to, body: body.trim() || t('defaultBody') },
                  {
                    onSuccess: (m) =>
                      m.status === 'FAILED' || m.status === 'UNDELIVERED'
                        ? toast.error(t('testFailed', { reason: m.errorMessage ?? m.errorCode ?? '' }))
                        : toast.success(t('testSent')),
                  },
                );
              }}
            >
              <p className="font-semibold">{t('testTitle')}</p>
              <ToggleGroup
                type="single"
                variant="outline"
                value={channel}
                onValueChange={(v) => v && setChannel(v as MessageChannel)}
              >
                <ToggleGroupItem
                  value="WHATSAPP"
                  className="px-3"
                  disabled={!status.channels.WHATSAPP.enabled && status.provider !== 'log'}
                >
                  WhatsApp
                </ToggleGroupItem>
                <ToggleGroupItem
                  value="SMS"
                  className="px-3"
                  disabled={!status.channels.SMS.enabled && status.provider !== 'log'}
                >
                  SMS
                </ToggleGroupItem>
              </ToggleGroup>
              <div className="grid gap-3 sm:grid-cols-[14rem_1fr]">
                <Field>
                  <FieldLabel htmlFor="mt-to">{t('to')}</FieldLabel>
                  <PhoneInput id="mt-to" value={to} onChange={(e) => setTo(e.target.value)} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="mt-body">{t('message')}</FieldLabel>
                  <Input
                    id="mt-body"
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    placeholder={t('defaultBody')}
                  />
                </Field>
              </div>
              <FormError message={test.error ? errorMessage(test.error) : undefined} />
              <div className="flex justify-end">
                <Button type="submit" variant="outline" disabled={!to.trim()} loading={test.isPending}>
                  {test.isPending ? null : <Send data-icon="inline-start" />} {t('sendTest')}
                </Button>
              </div>
            </form>
          </>
        )}
      </CardContent>
    </Card>
  );
}
