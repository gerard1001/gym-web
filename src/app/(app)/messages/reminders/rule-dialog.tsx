'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { groupCustomTemplates } from '@/features/messaging/group';
import { useMessageTemplates, useReminderMutations } from '@/features/messaging/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import {
  type MessageChannel,
  REMINDER_TRIGGERS,
  type ReminderRule,
  type ReminderTrigger,
  type TemplateKey,
} from '@/shared';

/** Triggers where `days` means something. */
export const HAS_DAYS: ReminderTrigger[] = ['EXPIRING', 'EXPIRED', 'INACTIVE', 'BALANCE_DUE'];
const IMMEDIATE: ReminderTrigger[] = ['RECEIPT', 'WELCOME'];
const DEFAULT_DAYS: Record<ReminderTrigger, number> = {
  EXPIRING: 7,
  EXPIRED: 1,
  INACTIVE: 14,
  BALANCE_DUE: 7,
  BIRTHDAY: 0,
  RECEIPT: 0,
  WELCOME: 0,
};
const HOURS = Array.from({ length: 24 }, (_, h) => h);

export const hourLabel = (h: number) => `${String(h).padStart(2, '0')}:00`;

/** Create a rule (any trigger) or edit one (the trigger is fixed). */
export function RuleDialog({ rule, onClose }: { rule?: ReminderRule; onClose: () => void }) {
  const t = useTranslations('messaging.reminders.form');
  const tt = useTranslations('messaging.reminders.triggers');
  const tc = useTranslations('common');
  const { data: templates } = useMessageTemplates();
  const m = useReminderMutations();
  const [trigger, setTrigger] = useState<ReminderTrigger>(rule?.trigger ?? 'EXPIRING');
  const [days, setDays] = useState(String(rule?.days ?? DEFAULT_DAYS.EXPIRING));
  const [channel, setChannel] = useState<MessageChannel>(rule?.channel ?? 'WHATSAPP');
  const [smsFallback, setSmsFallback] = useState(rule?.smsFallback ?? true);
  // 'default' = the trigger's built-in; a built-in key; or "CUSTOM:<name>"
  const [template, setTemplate] = useState(
    rule?.templateKey
      ? rule.templateKey === 'CUSTOM'
        ? `CUSTOM:${rule.templateName}`
        : rule.templateKey
      : 'default',
  );
  const [sendHour, setSendHour] = useState(rule?.sendHour ?? 9);
  const [isActive, setIsActive] = useState(rule?.isActive ?? true);
  const [error, setError] = useState<string | null>(null);
  const withDays = HAS_DAYS.includes(trigger);
  const immediate = IMMEDIATE.includes(trigger);
  const minDays = trigger === 'INACTIVE' || trigger === 'BALANCE_DUE' ? 1 : 0;
  const daysNum = Number(days);
  const daysOk = !withDays || (Number.isInteger(daysNum) && daysNum >= minDays && daysNum <= 365);

  const templateFields = (): { templateKey: TemplateKey | null; templateName: string | null } =>
    template === 'default'
      ? { templateKey: null, templateName: null }
      : template.startsWith('CUSTOM:')
        ? { templateKey: 'CUSTOM', templateName: template.slice(7) }
        : { templateKey: template as TemplateKey, templateName: null };

  const save = () => {
    setError(null);
    const common = {
      days: withDays ? daysNum : 0,
      channel,
      smsFallback: channel === 'WHATSAPP' ? smsFallback : false,
      sendHour,
      isActive,
      ...templateFields(),
    };
    const onError = (err: unknown) =>
      setError(
        isApiError(err) ? (Object.values(err.fieldErrors)[0] ?? errorMessage(err)) : errorMessage(err),
      );
    const onSuccess = () => {
      toast.success(t('saved'));
      onClose();
    };
    if (rule) m.update.mutate({ id: rule.id, body: common }, { onSuccess, onError });
    else m.create.mutate({ trigger, ...common }, { onSuccess, onError });
  };

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={rule ? t('editTitle', { trigger: tt(`${rule.trigger}.name`) }) : t('createTitle')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button disabled={!daysOk} loading={m.create.isPending || m.update.isPending} onClick={save}>
            {t('save')}
          </Button>
        </>
      }
    >
      <div className="-mx-1 space-y-4 overflow-x-hidden px-1 pb-1 md:max-h-[65dvh] md:overflow-y-auto">
        {!rule ? (
          <Field>
            <FieldLabel htmlFor="r-trigger">{t('trigger')}</FieldLabel>
            <Select
              value={trigger}
              onValueChange={(v) => {
                setTrigger(v as ReminderTrigger);
                setDays(String(DEFAULT_DAYS[v as ReminderTrigger]));
              }}
            >
              <SelectTrigger id="r-trigger" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {REMINDER_TRIGGERS.map((tr) => (
                  <SelectItem key={tr} value={tr}>
                    {tt(`${tr}.name`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ) : null}
        {withDays ? (
          <Field data-invalid={!daysOk}>
            <FieldLabel htmlFor="r-days">
              {t(`days.${trigger as 'EXPIRING' | 'EXPIRED' | 'INACTIVE' | 'BALANCE_DUE'}`)}
            </FieldLabel>
            <Input
              id="r-days"
              type="number"
              inputMode="numeric"
              min={minDays}
              max={365}
              className="w-28"
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
            <FieldDescription>
              {t(`daysHint.${trigger as 'EXPIRING' | 'EXPIRED' | 'INACTIVE' | 'BALANCE_DUE'}`)}
            </FieldDescription>
          </Field>
        ) : (
          <p className="text-caption text-muted-foreground">{tt(`${trigger}.when`, { days: 0 })}</p>
        )}
        <Field>
          <FieldLabel>{t('channel')}</FieldLabel>
          <ToggleGroup
            type="single"
            variant="outline"
            value={channel}
            onValueChange={(v) => v && setChannel(v as MessageChannel)}
          >
            <ToggleGroupItem value="WHATSAPP" className="px-3">
              WhatsApp
            </ToggleGroupItem>
            <ToggleGroupItem value="SMS" className="px-3">
              SMS
            </ToggleGroupItem>
          </ToggleGroup>
        </Field>
        {channel === 'WHATSAPP' ? (
          <label className="flex items-center gap-3 text-body font-semibold">
            <Switch checked={smsFallback} onCheckedChange={setSmsFallback} />
            {t('smsFallback')}
          </label>
        ) : null}
        <Field>
          <FieldLabel htmlFor="r-template">{t('template')}</FieldLabel>
          <Select value={template} onValueChange={setTemplate}>
            <SelectTrigger id="r-template" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="default">{t('defaultTemplate')}</SelectItem>
              {(templates?.builtins ?? [])
                .filter((tpl) => tpl.key !== 'QR_CODE')
                .map((tpl) => (
                  <SelectItem key={tpl.key} value={tpl.key}>
                    {tpl.name}
                    {tpl.isActive ? '' : ` (${t('off')})`}
                  </SelectItem>
                ))}
              {groupCustomTemplates(templates?.custom ?? [], templates?.language).map(({ main: tpl }) => (
                <SelectItem key={tpl.id} value={`CUSTOM:${tpl.name}`}>
                  {tpl.name}
                  {tpl.isActive ? '' : ` (${t('off')})`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldDescription>{t('templateHint')}</FieldDescription>
        </Field>
        {!immediate ? (
          <Field>
            <FieldLabel htmlFor="r-hour">{t('sendHour')}</FieldLabel>
            <Select value={String(sendHour)} onValueChange={(v) => setSendHour(Number(v))}>
              <SelectTrigger id="r-hour" className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {HOURS.map((h) => (
                  <SelectItem key={h} value={String(h)}>
                    {hourLabel(h)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        ) : null}
        <label className="flex items-center gap-3 text-body font-semibold">
          <Switch checked={isActive} onCheckedChange={setIsActive} />
          {isActive ? t('on') : t('offLabel')}
        </label>
        <FormError message={error ?? undefined} />
      </div>
    </ResponsiveDialog>
  );
}
