'use client';

import { formatDistanceToNow } from 'date-fns';
import { Lock, MoreHorizontal, Pencil, Trash2, Users } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useCan } from '@/features/auth/queries';
import { useMemberNotes, useNoteMutations } from '@/features/members/queries';
import { errorMessage } from '@/lib/api/errors';
import type { MemberNote } from '@/shared';

/** Staff notes on a member, newest first. Private notes show to their author and managers only. */
export function MemberNotes({ memberId }: { memberId: string }) {
  const t = useTranslations('notes');
  const canWrite = useCan('members.notes');
  const { data, isPending } = useMemberNotes(memberId);
  const { add } = useNoteMutations(memberId);
  const [text, setText] = useState('');
  const [isPrivate, setIsPrivate] = useState(false);

  return (
    <div className="space-y-4">
      {canWrite ? (
        <Card size="sm">
          <CardContent className="space-y-3">
            <Textarea
              rows={3}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('placeholder')}
              aria-label={t('placeholder')}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="flex items-center gap-2 text-caption font-semibold">
                <Switch checked={isPrivate} onCheckedChange={setIsPrivate} />
                {isPrivate ? t('privateHint') : t('shared')}
              </label>
              <Button
                size="sm"
                disabled={!text.trim()}
                loading={add.isPending}
                onClick={() =>
                  add.mutate(
                    { note: text.trim(), isPrivate },
                    {
                      onSuccess: () => {
                        setText('');
                        toast.success(t('added'));
                      },
                      onError: (err) => toast.error(errorMessage(err)),
                    },
                  )
                }
              >
                {t('add')}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {isPending ? (
        <Skeleton className="h-24 rounded-2xl" />
      ) : !data?.items.length ? (
        <p className="py-6 text-center text-body text-muted-foreground">{t('empty')}</p>
      ) : (
        <ul className="space-y-3">
          {data.items.map((n) => (
            <NoteItem key={n.id} memberId={memberId} note={n} />
          ))}
        </ul>
      )}
    </div>
  );
}

function NoteItem({ memberId, note: n }: { memberId: string; note: MemberNote }) {
  const t = useTranslations('notes');
  const tc = useTranslations('common');
  const { update, remove } = useNoteMutations(memberId);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(n.note);
  const edited = n.updatedAt !== n.createdAt;

  return (
    <li>
      <Card size="sm">
        <CardContent className="space-y-2">
          <div className="flex items-center gap-2 text-caption text-muted-foreground">
            <span className="font-bold text-foreground">{n.author?.fullName ?? t('unknownAuthor')}</span>
            <span>· {formatDistanceToNow(new Date(n.createdAt), { addSuffix: true })}</span>
            {edited ? <span>· {t('edited')}</span> : null}
            <Badge variant={n.isPrivate ? 'neutral' : 'secondary'} className="ml-auto">
              {n.isPrivate ? <Lock data-icon="inline-start" /> : <Users data-icon="inline-start" />}
              {n.isPrivate ? t('private') : t('shared')}
            </Badge>
            {n.canEdit && !editing ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon-xs" aria-label={t('edit')}>
                    <MoreHorizontal />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => setEditing(true)}>
                    <Pencil /> {t('edit')}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => update.mutate({ noteId: n.id, isPrivate: !n.isPrivate })}>
                    {n.isPrivate ? <Users /> : <Lock />} {n.isPrivate ? t('shared') : t('private')}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    variant="destructive"
                    onSelect={() =>
                      remove.mutate(n.id, {
                        onSuccess: () => toast.success(t('deleted')),
                        onError: (err) => toast.error(errorMessage(err)),
                      })
                    }
                  >
                    <Trash2 /> {t('delete')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : null}
          </div>
          {editing ? (
            <div className="space-y-2">
              <Textarea rows={3} value={text} onChange={(e) => setText(e.target.value)} />
              <div className="flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                  {tc('cancel')}
                </Button>
                <Button
                  size="sm"
                  disabled={!text.trim()}
                  loading={update.isPending}
                  onClick={() =>
                    update.mutate(
                      { noteId: n.id, note: text.trim() },
                      {
                        onSuccess: () => setEditing(false),
                        onError: (err) => toast.error(errorMessage(err)),
                      },
                    )
                  }
                >
                  {t('save')}
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-body whitespace-pre-wrap">{n.note}</p>
          )}
        </CardContent>
      </Card>
    </li>
  );
}
