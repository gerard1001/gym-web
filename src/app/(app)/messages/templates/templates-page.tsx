'use client';

import {
  ArrowLeft,
  Languages,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCan } from '@/features/auth/queries';
import { type CustomTemplateGroup, groupCustomTemplates } from '@/features/messaging/group';
import { useMessageTemplates, useTemplateMutations } from '@/features/messaging/queries';
import { errorMessage } from '@/lib/api/errors';
import { cn } from '@/lib/utils';
import { LANGUAGE_NAMES, LANGUAGES, type Language, type MessageTemplate } from '@/shared';

import { type EditorTarget, TemplateEditor } from './template-editor';

/**
 * The gym's message texts, one language at a time: the built-ins (editable, resettable per
 * language) and its own templates (a translation is the same name in another language).
 * Members get the text in their language, else the gym's default.
 */
export function TemplatesPage() {
  const t = useTranslations('messaging.templates');
  const canEdit = useCan('settings.manage');
  // null = the gym's default language (the first load tells us which one that is)
  const [picked, setPicked] = useState<Language | null>(null);
  const { data: defaults } = useMessageTemplates(true);
  const gymLanguage = defaults?.language ?? 'en';
  const language = picked ?? gymLanguage;
  const { data } = useMessageTemplates(!!defaults && !!picked, picked ?? undefined);
  const list = picked ? data : defaults;
  const m = useTemplateMutations();
  const [editing, setEditing] = useState<EditorTarget | null>(null);
  const onError = (err: unknown) => toast.error(errorMessage(err));
  const name = LANGUAGE_NAMES[language];

  const badges = (tpl: MessageTemplate) => (
    <>
      {!tpl.isActive ? <Badge variant="neutral">{t('off')}</Badge> : null}
      {tpl.isCustomized ? <Badge variant="info">{t('edited')}</Badge> : null}
      {tpl.purpose === 'MARKETING' ? <Badge variant="upcoming">{t('offer')}</Badge> : null}
      {tpl.whatsappContentSid ? (
        <Badge variant="success">
          <MessageCircle data-icon="inline-start" /> {t('approved')}
        </Badge>
      ) : null}
    </>
  );

  const menu = (tpl: MessageTemplate) =>
    canEdit ? (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={t('actions')}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => setEditing({ template: tpl, language })}>
            <Pencil /> {t('edit')}
          </DropdownMenuItem>
          {tpl.key !== 'CUSTOM' && tpl.isCustomized ? (
            <DropdownMenuItem
              onSelect={() =>
                m.resetBuiltin.mutate(
                  { key: tpl.key as Exclude<MessageTemplate['key'], 'CUSTOM'>, language },
                  { onSuccess: () => toast.success(t('reset')), onError },
                )
              }
            >
              <RotateCcw /> {t('resetAction')}
            </DropdownMenuItem>
          ) : null}
          {tpl.key === 'CUSTOM' && tpl.id ? (
            <DropdownMenuItem
              variant="destructive"
              onSelect={() =>
                m.deleteCustom.mutate(tpl.id!, { onSuccess: () => toast.success(t('deleted')), onError })
              }
            >
              <Trash2 /> {t('deleteLanguage', { language: name })}
            </DropdownMenuItem>
          ) : null}
        </DropdownMenuContent>
      </DropdownMenu>
    ) : null;

  const builtinRow = (tpl: MessageTemplate) => (
    <li key={tpl.key} className={cn('flex items-start gap-3 py-3', !tpl.isActive && 'opacity-60')}>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          {tpl.name}
          {badges(tpl)}
        </p>
        {tpl.description ? <p className="text-caption text-muted-foreground">{tpl.description}</p> : null}
        <p lang={language} className="line-clamp-2 text-body text-muted-foreground">
          {tpl.body}
        </p>
      </div>
      {menu(tpl)}
    </li>
  );

  const customRow = (g: CustomTemplateGroup) => {
    const tpl = g.byLanguage[language];
    const others = LANGUAGES.filter((l) => l !== language && g.byLanguage[l]);
    return (
      <li key={g.name} className={cn('flex items-start gap-3 py-3', tpl && !tpl.isActive && 'opacity-60')}>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold">
            {g.name}
            {tpl ? badges(tpl) : null}
          </p>
          {tpl ? (
            <p lang={language} className="line-clamp-2 text-body text-muted-foreground">
              {tpl.body}
            </p>
          ) : (
            <p className="text-body text-muted-foreground italic">{t('noText', { language: name })}</p>
          )}
          {others.length ? (
            <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
              <Languages className="size-3.5" />
              {t('alsoIn', { list: others.map((l) => LANGUAGE_NAMES[l]).join(', ') })}
            </p>
          ) : null}
        </div>
        {tpl ? (
          menu(tpl)
        ) : canEdit ? (
          <Button variant="outline" size="sm" onClick={() => setEditing({ translationOf: g.main, language })}>
            <Plus data-icon="inline-start" /> {t('addText', { language: name })}
          </Button>
        ) : null}
      </li>
    );
  };

  const groups = list ? groupCustomTemplates(list.custom, language) : [];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/messages">
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Link>
      </Button>
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          canEdit ? (
            <Button variant="pop" onClick={() => setEditing({ language })}>
              <Plus data-icon="inline-start" /> {t('new')}
            </Button>
          ) : null
        }
      />
      <div className="space-y-2">
        <Tabs value={language} onValueChange={(v) => setPicked(v as Language)}>
          <TabsList className="max-w-full">
            {LANGUAGES.map((l) => (
              <TabsTrigger key={l} value={l} lang={l}>
                {LANGUAGE_NAMES[l]}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <p className="text-caption text-muted-foreground">
          {t('languageHint', { language: LANGUAGE_NAMES[gymLanguage] })}{' '}
          {canEdit ? (
            <Link href="/settings" className="font-semibold text-link">
              {t('changeDefault')}
            </Link>
          ) : null}
        </p>
      </div>
      {!list ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{t('builtinsTitle')}</CardTitle>
              <CardDescription>{t('builtinsBody')}</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y">{list.builtins.map(builtinRow)}</ul>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t('customTitle')}</CardTitle>
              <CardDescription>{t('customBody')}</CardDescription>
            </CardHeader>
            <CardContent>
              {groups.length ? (
                <ul className="divide-y">{groups.map(customRow)}</ul>
              ) : (
                <p className="text-body text-muted-foreground">{t('noCustom')}</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
      {editing ? <TemplateEditor target={editing} onClose={() => setEditing(null)} /> : null}
    </div>
  );
}
