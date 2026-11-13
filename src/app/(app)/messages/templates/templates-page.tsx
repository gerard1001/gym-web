'use client';

import { ArrowLeft, MessageCircle, MoreHorizontal, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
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
import { useCan } from '@/features/auth/queries';
import { useMessageTemplates, useTemplateMutations } from '@/features/messaging/queries';
import { errorMessage } from '@/lib/api/errors';
import { cn } from '@/lib/utils';
import type { MessageTemplate } from '@/shared';

import { TemplateEditor } from './template-editor';

/** The gym's message texts: the 8 built-ins (editable, resettable) and its own templates. */
export function TemplatesPage() {
  const t = useTranslations('messaging.templates');
  const canEdit = useCan('settings.manage');
  const { data, isPending } = useMessageTemplates();
  const m = useTemplateMutations();
  const [editing, setEditing] = useState<MessageTemplate | 'new' | null>(null);
  const onError = (err: unknown) => toast.error(errorMessage(err));

  const row = (tpl: MessageTemplate) => (
    <li key={tpl.id ?? tpl.key} className={cn('flex items-start gap-3 py-3', !tpl.isActive && 'opacity-60')}>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="flex flex-wrap items-center gap-2 font-semibold">
          {tpl.name}
          {!tpl.isActive ? <Badge variant="neutral">{t('off')}</Badge> : null}
          {tpl.isCustomized ? <Badge variant="info">{t('edited')}</Badge> : null}
          {tpl.purpose === 'MARKETING' ? <Badge variant="upcoming">{t('offer')}</Badge> : null}
          {tpl.whatsappContentSid ? (
            <Badge variant="success">
              <MessageCircle data-icon="inline-start" /> {t('approved')}
            </Badge>
          ) : null}
        </p>
        {tpl.description ? <p className="text-caption text-muted-foreground">{tpl.description}</p> : null}
        <p className="line-clamp-2 text-body text-muted-foreground">{tpl.body}</p>
      </div>
      {canEdit ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon-sm" aria-label={t('actions')}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setEditing(tpl)}>
              <Pencil /> {t('edit')}
            </DropdownMenuItem>
            {tpl.key !== 'CUSTOM' && tpl.isCustomized ? (
              <DropdownMenuItem
                onSelect={() =>
                  m.resetBuiltin.mutate(tpl.key as Exclude<MessageTemplate['key'], 'CUSTOM'>, {
                    onSuccess: () => toast.success(t('reset')),
                    onError,
                  })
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
                <Trash2 /> {t('delete')}
              </DropdownMenuItem>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}
    </li>
  );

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
            <Button variant="pop" onClick={() => setEditing('new')}>
              <Plus data-icon="inline-start" /> {t('new')}
            </Button>
          ) : null
        }
      />
      {isPending || !data ? (
        <Skeleton className="h-96 rounded-2xl" />
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{t('builtinsTitle')}</CardTitle>
              <CardDescription>{t('builtinsBody')}</CardDescription>
            </CardHeader>
            <CardContent>
              <ul className="divide-y">{data.builtins.map(row)}</ul>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t('customTitle')}</CardTitle>
              <CardDescription>{t('customBody')}</CardDescription>
            </CardHeader>
            <CardContent>
              {data.custom.length ? (
                <ul className="divide-y">{data.custom.map(row)}</ul>
              ) : (
                <p className="text-body text-muted-foreground">{t('noCustom')}</p>
              )}
            </CardContent>
          </Card>
        </>
      )}
      {editing ? (
        <TemplateEditor template={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  );
}
