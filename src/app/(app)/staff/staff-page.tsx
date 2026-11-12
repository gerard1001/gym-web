'use client';

import { formatDistanceToNow } from 'date-fns';
import { Mail, TriangleAlert, UserPlus, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { MemberAvatar } from '@/components/member-avatar';
import { PageHeader } from '@/components/page-header';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe } from '@/features/auth/queries';
import { useBranches } from '@/features/branches/queries';
import { useRevokeInvitation, useStaff } from '@/features/staff/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { StaffMember } from '@/shared';

import { InviteDialog } from './invite-dialog';
import { StaffSheet } from './staff-sheet';

export function StaffPage() {
  const t = useTranslations('staff');
  const tr = useTranslations('roles');
  const { data: me } = useMe();
  const { data, isPending } = useStaff();
  const { data: branches } = useBranches();
  const revoke = useRevokeInvitation();
  const [openId, setOpenId] = useState<string | null>(null);
  const branchName = (id: string | null) => branches?.find((b) => b.id === id)?.name;
  const selected = data?.staff.find((s) => s.id === openId) ?? null;

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle', { gym: me?.tenant?.name ?? '' })}
        actions={
          <InviteDialog
            trigger={
              <Button variant="pop">
                <UserPlus data-icon="inline-start" /> {t('invite')}
              </Button>
            }
          />
        }
      />

      {isPending || !data ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : (
        <>
          <Card className="py-0">
            <ul className="divide-y">
              {data.staff.map((s) => (
                <li key={s.id}>
                  <StaffRow member={s} onOpen={() => setOpenId(s.id)} />
                </li>
              ))}
            </ul>
          </Card>

          {data.invitations.length ? (
            <Card>
              <CardHeader>
                <CardTitle>{t('pending')}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {data.invitations.map((inv) => (
                    <li key={inv.id} className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                      <span className="grid size-9 place-items-center rounded-full bg-muted">
                        <Mail className="size-4 text-muted-foreground" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{inv.email}</p>
                        <p className="text-caption text-muted-foreground">
                          {tr(inv.role)}
                          {inv.branchId ? ` · ${branchName(inv.branchId) ?? ''}` : null} ·{' '}
                          {t('expires', { date: formatDate(inv.expiresAt) })}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        loading={revoke.isPending && revoke.variables === inv.id}
                        onClick={() =>
                          revoke.mutate(inv.id, {
                            onSuccess: () => toast.success(t('revoked')),
                            onError: (err) => toast.error(errorMessage(err)),
                          })
                        }
                      >
                        <X data-icon="inline-start" /> {t('revoke')}
                      </Button>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ) : null}
        </>
      )}

      <StaffSheet member={selected} branches={branches ?? []} onClose={() => setOpenId(null)} />
    </div>
  );
}

function StaffRow({ member: s, onOpen }: { member: StaffMember; onOpen: () => void }) {
  const t = useTranslations('staff');
  const tr = useTranslations('roles');
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex w-full items-center gap-3 p-4 text-left hover:bg-muted/50 focus-visible:bg-muted focus-visible:outline-none"
    >
      <MemberAvatar name={s.fullName} className={cn('size-10', s.status === 'DISABLED' && 'opacity-50')} />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-2 font-bold">
          <span className="truncate">{s.fullName}</span>
          {s.isYou ? <Badge variant="pop">{t('you')}</Badge> : null}
          {s.status === 'DISABLED' ? <Badge variant="neutral">{t('disabled')}</Badge> : null}
          {s.needsBranch ? (
            <Badge variant="warning">
              <TriangleAlert data-icon="inline-start" /> {t('assignBranch')}
            </Badge>
          ) : null}
        </p>
        <p className="truncate text-caption text-muted-foreground">
          {s.email}
          {s.branch ? ` · ${s.branch.name}` : null}
        </p>
      </div>
      <div className="hidden text-right sm:block">
        <Badge variant={s.role === 'OWNER' ? 'default' : 'secondary'}>{tr(s.role)}</Badge>
        <p className="mt-1 text-caption text-muted-foreground">
          {s.lastLoginAt
            ? t('lastLogin', { when: formatDistanceToNow(new Date(s.lastLoginAt), { addSuffix: true }) })
            : t('neverLoggedIn')}
        </p>
      </div>
    </button>
  );
}
