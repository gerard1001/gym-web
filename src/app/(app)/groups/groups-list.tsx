'use client';

import { Plus, Search, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { parseAsBoolean, parseAsString, parseAsStringLiteral, useQueryStates } from 'nuqs';
import { useState } from 'react';

import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { useCan } from '@/features/auth/queries';
import { useGroups } from '@/features/groups/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/utils';
import { GROUP_TYPES } from '@/shared';

import { GroupDialog } from './group-dialog';

export function GroupsList() {
  const t = useTranslations('groups');
  const canManage = useCan('groups.manage');
  const [params, setParams] = useQueryStates(
    {
      q: parseAsString.withDefault(''),
      type: parseAsStringLiteral(GROUP_TYPES),
      archived: parseAsBoolean.withDefault(false),
    },
    { history: 'replace' },
  );
  const [text, setText] = useState(params.q);
  const q = useDebouncedValue(text, 300);
  const {
    data: groups,
    isPending,
    isFetching,
  } = useGroups({
    q: q || undefined,
    groupType: params.type ?? undefined,
    status: params.archived ? 'all' : 'ACTIVE',
  });
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          canManage ? (
            <Button variant="pop" onClick={() => setCreating(true)}>
              <Plus data-icon="inline-start" /> {t('new')}
            </Button>
          ) : null
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <InputGroup className="sm:max-w-sm">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              void setParams({ q: e.target.value || null });
            }}
            placeholder={t('search')}
            aria-label={t('search')}
          />
        </InputGroup>
        <Select
          value={params.type ?? 'any'}
          onValueChange={(v) =>
            void setParams({ type: v === 'any' ? null : (v as (typeof GROUP_TYPES)[number]) })
          }
        >
          <SelectTrigger className="w-full sm:w-44" aria-label={t('allTypes')}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="any">{t('allTypes')}</SelectItem>
            {GROUP_TYPES.map((g) => (
              <SelectItem key={g} value={g}>
                {t(`types.${g}`)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <label className="flex items-center gap-2 text-caption font-semibold sm:ml-auto">
          <Switch
            checked={params.archived}
            onCheckedChange={(v) => void setParams({ archived: v || null })}
          />
          {t('all')}
        </label>
      </div>

      {isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !groups?.length ? (
        <Empty className="rounded-2xl border border-dashed bg-card py-14">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <UsersRound />
            </EmptyMedia>
            <EmptyTitle>{t('emptyTitle')}</EmptyTitle>
            <EmptyDescription>{t('emptyBody')}</EmptyDescription>
          </EmptyHeader>
          {canManage ? (
            <EmptyContent>
              <Button variant="pop" onClick={() => setCreating(true)}>
                <Plus data-icon="inline-start" /> {t('new')}
              </Button>
            </EmptyContent>
          ) : null}
        </Empty>
      ) : (
        <Card className={cn('py-0 transition-opacity', isFetching && 'opacity-60')}>
          <ul className="divide-y">
            {groups.map((g) => (
              <li key={g.id}>
                <Link
                  href={`/groups/${g.id}`}
                  className={cn(
                    'flex items-center gap-3 p-4 hover:bg-muted/50',
                    g.status === 'ARCHIVED' && 'opacity-60',
                  )}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
                    <UsersRound className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2 font-bold">
                      <span className="truncate">{g.name}</span>
                      {g.status === 'ARCHIVED' ? <Badge variant="neutral">{t('archived')}</Badge> : null}
                    </span>
                    <span className="block truncate text-caption text-muted-foreground">
                      {t(`types.${g.groupType}`)} · {t('members', { count: g.memberCount })}
                      {g.contactName ? ` · ${g.contactName}` : ''}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {creating ? <GroupDialog onClose={() => setCreating(false)} /> : null}
    </div>
  );
}
