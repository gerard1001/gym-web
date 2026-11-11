'use client';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { MemberAvatar } from '@/components/member-avatar';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { MembershipStatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { useAddGroupMembers } from '@/features/groups/queries';
import { useMemberSearch } from '@/features/members/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { errorMessage } from '@/lib/api/errors';
import { formatPhone } from '@/lib/format';
import type { MemberSearchResult } from '@/shared';

/** Search members and tick several; already-in-group members are flagged. */
export function AddMembersDialog({
  groupId,
  groupName,
  currentIds,
  trigger,
}: {
  groupId: string;
  groupName: string;
  currentIds: Set<string>;
  trigger: React.ReactNode;
}) {
  const t = useTranslations('groups.add');
  const tc = useTranslations('common');
  const add = useAddGroupMembers(groupId);
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const q = useDebouncedValue(term, 250);
  const { data: results = [], isFetching } = useMemberSearch(open ? q : '');
  // keep picked members (and their details) even when they drop out of the current search
  const [picked, setPicked] = useState<Map<string, MemberSearchResult>>(new Map());

  const toggle = (m: MemberSearchResult, on: boolean) =>
    setPicked((prev) => {
      const next = new Map(prev);
      if (on) next.set(m.id, m);
      else next.delete(m.id);
      return next;
    });

  const submit = () =>
    add.mutate([...picked.keys()], {
      onSuccess: (r) => {
        toast.success(
          t('result', {
            added: r.added.length,
            rejoined: r.rejoined.length,
            already: r.alreadyMembers.length,
            skipped: r.skipped.length,
          }),
        );
        setOpen(false);
      },
      onError: (err) => toast.error(errorMessage(err)),
    });

  const shown = [...picked.values(), ...results.filter((r) => !picked.has(r.id))];

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setTerm('');
          setPicked(new Map());
        }
      }}
      trigger={trigger}
      title={t('title', { group: groupName })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button disabled={!picked.size} loading={add.isPending} onClick={submit}>
            {t('submit')} {picked.size ? `(${picked.size})` : ''}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <InputGroup>
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            autoFocus
            value={term}
            onChange={(e) => setTerm(e.target.value)}
            placeholder={t('search')}
            aria-label={t('search')}
          />
        </InputGroup>
        {picked.size ? (
          <p className="text-caption font-semibold">{t('selected', { count: picked.size })}</p>
        ) : null}
        <ul className="max-h-[45dvh] divide-y overflow-y-auto rounded-xl border">
          {shown.length === 0 ? (
            <li className="p-4 text-center text-caption text-muted-foreground">
              {q.trim().length < 2 ? t('typeMore') : isFetching ? '…' : '—'}
            </li>
          ) : (
            shown.map((m) => {
              const inGroup = currentIds.has(m.id);
              return (
                <li key={m.id}>
                  <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-muted/50">
                    <Checkbox
                      checked={picked.has(m.id) || inGroup}
                      disabled={inGroup}
                      onCheckedChange={(v) => toggle(m, v === true)}
                    />
                    <MemberAvatar name={m.fullName} photoUrl={m.photoUrl} className="size-8" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{m.fullName}</span>
                      <span className="block truncate text-caption text-muted-foreground tabular-nums">
                        {m.memberNumber} · {formatPhone(m.phone)}
                      </span>
                    </span>
                    <MembershipStatusBadge status={m.membership.status} className="hidden sm:inline-flex" />
                  </label>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </ResponsiveDialog>
  );
}
