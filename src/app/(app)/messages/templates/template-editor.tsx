'use client';

import { RotateCcw, TriangleAlert } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { useMe } from '@/features/auth/queries';
import { useTemplateMutations } from '@/features/messaging/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import {
  type Language,
  LANGUAGE_NAMES,
  longDateIn,
  type MessagePurpose,
  type MessageTemplate,
  TEMPLATE_PLACEHOLDERS,
  type TemplatePlaceholder,
  renderTemplate,
  unknownPlaceholders,
} from '@/shared';

const PLACEHOLDERS = Object.keys(TEMPLATE_PLACEHOLDERS) as TemplatePlaceholder[];

/** Example values so the preview reads like a real message. */
function sampleValues(gymName: string, language: Language): Record<TemplatePlaceholder, string> {
  return {
    firstName: 'Jane',
    fullName: 'Jane Uwase',
    memberNumber: 'M00012',
    gymName,
    gymPhone: '0788 123 456',
    planName: 'Monthly',
    validUntil: longDateIn('2026-11-30', language),
    daysLeft: '3',
    balance: 'RWF 10,000',
    amount: 'RWF 30,000',
    receiptNumber: 'R-000123',
    daysSinceVisit: '14',
    memberPageLink: 'gympin.app/m/a1b2c3',
    reason: 'No payment with this transaction ID',
  };
}

export interface EditorTarget {
  /** Editing this text (a built-in in `language`, or one language of a custom template). */
  template?: MessageTemplate;
  /** Adding `language`'s text to this custom template (same name). */
  translationOf?: MessageTemplate;
  language: Language;
}

/** Edit a built-in message in one language, or create/edit one of the gym's own. */
export function TemplateEditor({ target, onClose }: { target: EditorTarget; onClose: () => void }) {
  const { template, translationOf, language } = target;
  const t = useTranslations('messaging.templates.editor');
  const tc = useTranslations('common');
  const { data: me } = useMe();
  const m = useTemplateMutations();
  const builtin = !!template && template.key !== 'CUSTOM';
  const ref = useRef<HTMLTextAreaElement>(null);
  const source = template ?? translationOf;
  const [name, setName] = useState(source?.name ?? '');
  // a translation starts from the other language's text, to translate in place
  const [body, setBody] = useState(source?.body ?? '');
  const [purpose, setPurpose] = useState<MessagePurpose>(source?.purpose ?? 'UTILITY');
  const [isActive, setIsActive] = useState(template?.isActive ?? true);
  const [sid, setSid] = useState(template?.whatsappContentSid ?? '');
  const [vars, setVars] = useState((template?.whatsappVariables ?? []).join(', '));
  const [showWa, setShowWa] = useState(!!template?.whatsappContentSid);
  const [error, setError] = useState<string | null>(null);

  const unknown = unknownPlaceholders(body);
  const preview = renderTemplate(body, sampleValues(me?.tenant?.name ?? 'Your gym', language));
  const variables = vars
    .split(',')
    .map((v) => v.trim().replace(/^\{\{|\}\}$/g, ''))
    .filter(Boolean);
  const badVars = variables.filter((v) => !(v in TEMPLATE_PLACEHOLDERS));

  const insert = (p: TemplatePlaceholder) => {
    const el = ref.current;
    const token = `{{${p}}}`;
    if (!el) return setBody((b) => b + token);
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const next = body.slice(0, start) + token + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  };

  const whatsapp = {
    whatsappContentSid: showWa && sid.trim() ? sid.trim() : null,
    whatsappVariables: showWa && sid.trim() && variables.length ? (variables as TemplatePlaceholder[]) : null,
  };
  const onError = (err: unknown) =>
    setError(isApiError(err) ? (Object.values(err.fieldErrors)[0] ?? errorMessage(err)) : errorMessage(err));
  const done = () => {
    toast.success(t('saved'));
    onClose();
  };

  const save = () => {
    setError(null);
    if (builtin) {
      m.updateBuiltin.mutate(
        {
          key: template.key as Exclude<MessageTemplate['key'], 'CUSTOM'>,
          body: { language, body, isActive, ...whatsapp },
        },
        { onSuccess: done, onError },
      );
    } else if (template?.id) {
      m.updateCustom.mutate(
        { id: template.id, body: { name, body, purpose, isActive, ...whatsapp } },
        { onSuccess: done, onError },
      );
    } else {
      m.createCustom.mutate({ name, body, purpose, language, ...whatsapp }, { onSuccess: done, onError });
    }
  };
  const saving = m.updateBuiltin.isPending || m.updateCustom.isPending || m.createCustom.isPending;

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={
        template
          ? t('editTitle', { name: template.name })
          : translationOf
            ? t('translateTitle', { name: translationOf.name })
            : t('createTitle')
      }
      description={[
        LANGUAGE_NAMES[language],
        template?.description ?? (translationOf ? t('translateHint') : null),
      ]
        .filter(Boolean)
        .join(' · ')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            disabled={
              body.trim().length < 2 ||
              unknown.length > 0 ||
              badVars.length > 0 ||
              (!builtin && name.trim().length < 2)
            }
            loading={saving}
            onClick={save}
          >
            {t('save')}
          </Button>
        </>
      }
    >
      <div className="-mx-1 space-y-4 overflow-x-hidden px-1 pb-1 md:max-h-[65dvh] md:overflow-y-auto">
        {!builtin ? (
          <div className="grid gap-4 sm:grid-cols-[1fr_auto]">
            <Field>
              <FieldLabel htmlFor="tpl-name">{t('name')}</FieldLabel>
              <Input
                id="tpl-name"
                disabled={!!translationOf}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t('namePlaceholder')}
              />
            </Field>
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
            </Field>
          </div>
        ) : null}
        <Field data-invalid={unknown.length > 0}>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor="tpl-body">{t('body')}</FieldLabel>
            {builtin && template.isCustomized && template.defaultBody ? (
              <Button type="button" variant="ghost" size="sm" onClick={() => setBody(template.defaultBody!)}>
                <RotateCcw data-icon="inline-start" /> {t('useDefault')}
              </Button>
            ) : null}
          </div>
          <Textarea
            id="tpl-body"
            lang={language}
            ref={ref}
            rows={5}
            maxLength={1000}
            value={body}
            onChange={(e) => setBody(e.target.value)}
          />
          <div className="flex flex-wrap gap-1.5">
            {PLACEHOLDERS.map((p) => (
              <Button
                key={p}
                type="button"
                variant="secondary"
                size="xs"
                title={TEMPLATE_PLACEHOLDERS[p]}
                onClick={() => insert(p)}
              >
                {`{{${p}}}`}
              </Button>
            ))}
          </div>
          <FieldDescription>{t('placeholdersHint')}</FieldDescription>
          {unknown.length ? (
            <p className="flex items-center gap-1.5 text-caption font-semibold text-destructive-soft-foreground">
              <TriangleAlert className="size-3.5" />{' '}
              {t('unknown', { list: unknown.map((u) => `{{${u}}}`).join(', ') })}
            </p>
          ) : null}
        </Field>

        <div className="space-y-1 rounded-xl bg-muted/50 p-3">
          <p className="overline">{t('preview')}</p>
          <p className="text-body whitespace-pre-line">{preview || '—'}</p>
          <p className="text-caption text-muted-foreground tabular-nums">
            {t('length', { count: preview.length })}
          </p>
        </div>

        {template ? (
          <div className="space-y-1">
            <label className="flex items-center gap-3 font-semibold">
              <Switch checked={isActive} onCheckedChange={setIsActive} />
              {isActive ? t('on') : t('off')}
            </label>
            {builtin ? <p className="text-caption text-muted-foreground">{t('onAllLanguages')}</p> : null}
          </div>
        ) : null}

        <label className="flex items-center gap-3 text-caption font-semibold">
          <Switch checked={showWa} onCheckedChange={setShowWa} />
          {t('whatsappToggle')}
        </label>
        {showWa ? (
          <div className="space-y-3 rounded-xl border p-3">
            <p className="text-caption text-muted-foreground">{t('whatsappHint')}</p>
            <Field>
              <FieldLabel htmlFor="tpl-sid">{t('contentSid')}</FieldLabel>
              <Input
                id="tpl-sid"
                value={sid}
                onChange={(e) => setSid(e.target.value)}
                placeholder="HX…"
                className="font-mono"
              />
            </Field>
            <Field data-invalid={badVars.length > 0}>
              <FieldLabel htmlFor="tpl-vars">{t('variables')}</FieldLabel>
              <Input
                id="tpl-vars"
                value={vars}
                onChange={(e) => setVars(e.target.value)}
                placeholder="firstName, validUntil"
              />
              <FieldDescription>
                {badVars.length
                  ? t('unknown', { list: badVars.join(', ') })
                  : variables.map((v, i) => `{{${i + 1}}} = ${v}`).join(' · ') || t('variablesHint')}
              </FieldDescription>
            </Field>
          </div>
        ) : null}
        <FormError message={error ?? undefined} />
      </div>
    </ResponsiveDialog>
  );
}
