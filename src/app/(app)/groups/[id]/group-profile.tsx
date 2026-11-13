'use client';

import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  Pencil,
  Percent,
  Phone,
  ShoppingCart,
  UserMinus,
  UserPlus,
  UsersRound,
  Wallet,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { MemberAvatar } from '@/components/member-avatar';
import { PageHeader } from '@/components/page-header';
import { MembershipStatusBadge } from '@/components/status-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useCan } from '@/features/auth/queries';
import { useGroup, useRemoveGroupMember, useSaveGroup } from '@/features/groups/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate, formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useCanAct } from '@/features/saas/queries';

import { GroupDialog } from '../group-dialog';
import { AddMembersDialog } from './add-members-dialog';

export function GroupProfile() {
  const t = useTranslations('groups');
  const td = useTranslations('groups.detail');
  const { id } = useParams<{ id: string }>();
  const [includeFormer, setIncludeFormer] = useState(false);
  const { data: group, isPending } = useGroup(id, includeFormer);
  const canManage = useCan('groups.manage');
  const canSell = useCanAct('sales', 'subscriptions.manage');
  const save = useSaveGroup();
  const remove = useRemoveGroupMember(id);
  const [editing, setEditing] = useState(false);

  if (isPending || !group) return <Skeleton className="h-[32rem] rounded-2xl" />;
  const archived = group.status === 'ARCHIVED';
  const current = group.members.filter((m) => !m.leftAt);
  const currentIds = new Set(current.map((m) => m.id));

  const setStatus = (status: 'ACTIVE' | 'ARCHIVED') =>
    save.mutate({ id: group.id, body: { status } }, { onError: (err) => toast.error(errorMessage(err)) });

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/groups">
          <ArrowLeft data-icon="inline-start" /> {td('back')}
        </Link>
      </Button>
      <PageHeader
        eyebrow={<Badge variant="secondary">{t(`types.${group.groupType}`)}</Badge>}
        title={group.name}
        description={[
          t('members', { count: current.length }),
          group.contactName,
          group.contactPhone && formatPhone(group.contactPhone),
        ]
          .filter(Boolean)
          .join(' · ')}
        actions={
          <>
            {canSell && !archived && current.length ? (
              <Button asChild variant="pop">
                <Link href={`/groups/${group.id}/sell`}>
                  <ShoppingCart data-icon="inline-start" /> {td('sell')}
                </Link>
              </Button>
            ) : null}
            {canManage && !archived ? (
              <AddMembersDialog
                groupId={group.id}
                groupName={group.name}
                currentIds={currentIds}
                trigger={
                  <Button variant="outline">
                    <UserPlus data-icon="inline-start" /> {td('addMembers')}
                  </Button>
                }
              />
            ) : null}
            {canManage ? (
              <>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={td('edit')}
                  onClick={() => setEditing(true)}
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={archived ? td('restore') : td('archive')}
                  loading={save.isPending}
                  onClick={() => setStatus(archived ? 'ACTIVE' : 'ARCHIVED')}
                >
                  {save.isPending ? null : archived ? <ArchiveRestore /> : <Archive />}
                </Button>
              </>
            ) : null}
          </>
        }
      />

      {archived ? (
        <Alert variant="neutral">
          <Archive />
          <AlertDescription>{td('archivedNote')}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <InfoTile icon={Wallet} label={td('billing')} value={group.billingAccount?.name ?? td('noBilling')} />
        <InfoTile
          icon={Percent}
          label={td('discount')}
          value={
            group.defaultDiscount ? `${group.defaultDiscount.name} · ${group.defaultDiscount.label}` : '—'
          }
        />
      </div>

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle>{t('members', { count: current.length })}</CardTitle>
          <label className="flex items-center gap-2 text-caption font-semibold">
            <Switch checked={includeFormer} onCheckedChange={setIncludeFormer} />
            {td('former')}
          </label>
        </CardHeader>
        <CardContent>
          {group.members.length ? (
            <ul className="divide-y">
              {group.members.map((m) => (
                <li key={m.id} className={cn('flex items-center gap-3 py-2.5', m.leftAt && 'opacity-60')}>
                  <MemberAvatar name={m.fullName} className="size-9" />
                  <Link href={`/members/${m.id}`} className="min-w-0 flex-1 hover:underline">
                    <span className="block truncate font-semibold">{m.fullName}</span>
                    <span className="block truncate text-caption text-muted-foreground">
                      {m.leftAt
                        ? td('left', { date: formatDate(m.leftAt) })
                        : td('joined', { date: formatDate(m.joinedAt) })}
                    </span>
                  </Link>
                  <MembershipStatusBadge status={m.membership.status} className="hidden sm:inline-flex" />
                  <Button asChild variant="ghost" size="icon-sm" aria-label={formatPhone(m.phone)}>
                    <a href={`tel:${m.phone}`}>
                      <Phone />
                    </a>
                  </Button>
                  {canManage && !m.leftAt && !archived ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={td('remove')}
                          loading={remove.isPending && remove.variables === m.id}
                          onClick={() =>
                            remove.mutate(m.id, {
                              onSuccess: () => toast.success(td('removed', { name: m.fullName })),
                              onError: (err) => toast.error(errorMessage(err)),
                            })
                          }
                        >
                          <UserMinus />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{td('remove')}</TooltipContent>
                    </Tooltip>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 text-body text-muted-foreground">
              <UsersRound className="size-4" /> {td('emptyMembers')}
            </p>
          )}
        </CardContent>
      </Card>

      {editing ? <GroupDialog group={group} onClose={() => setEditing(false)} /> : null}
    </div>
  );
}

function InfoTile({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-2xl bg-card p-4 ring-1 ring-foreground/8">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent text-accent-foreground">
        <Icon className="size-4" />
      </span>
      <div className="min-w-0">
        <p className="text-caption text-muted-foreground">{label}</p>
        <p className="truncate font-semibold">{value}</p>
      </div>
    </div>
  );
}
