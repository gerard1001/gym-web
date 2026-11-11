'use client';

import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { MemberAvatar } from '@/components/member-avatar';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { MembershipStatusBadge } from '@/components/status-badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { useSessionMutations } from '@/features/classes/queries';
import { useMemberSearch } from '@/features/members/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { errorMessage } from '@/lib/api/errors';
import { formatPhone } from '@/lib/format';

/** Find a member and book them; when the session is full they go on the waitlist. */
export function BookMemberDialog({
  sessionId,
  bookedIds,
  full,
  trigger,
}: {
  sessionId: string;
  bookedIds: Set<string>;
  full: boolean;
  trigger: React.ReactNode;
}) {
  const t = useTranslations('classes.book');
  const tc = useTranslations('common');
  const { book } = useSessionMutations(sessionId);
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const q = useDebouncedValue(term, 250);
  const { data: results = [], isFetching } = useMemberSearch(open ? q : '');

  const pick = (memberId: string, name: string) =>
    book.mutate(memberId, {
      onSuccess: (r) => {
        const msg = r.status === 'WAITLISTED' ? t('waitlisted', { name }) : t('booked', { name });
        if (!r.covered) toast.warning(`${msg}. ${t('notCovered')}`);
        else toast.success(msg);
        setTerm('');
      },
      onError: (err) => toast.error(errorMessage(err)),
    });

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setTerm('');
      }}
      trigger={trigger}
      title={t('title')}
      footer={
        <ResponsiveDialogClose>
          <Button variant="outline">{tc('close')}</Button>
        </ResponsiveDialogClose>
      }
    >
      <div className="space-y-3">
        {full ? (
          <Alert variant="warning">
            <AlertDescription>{t('fullNote')}</AlertDescription>
          </Alert>
        ) : null}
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
        <ul className="max-h-[45dvh] divide-y overflow-y-auto rounded-xl border">
          {results.length === 0 ? (
            <li className="p-4 text-center text-caption text-muted-foreground">
              {q.trim().length < 2 ? t('typeMore') : isFetching ? '…' : '—'}
            </li>
          ) : (
            results.map((m) => {
              const already = bookedIds.has(m.id);
              return (
                <li key={m.id} className="flex items-center gap-3 px-3 py-2.5">
                  <MemberAvatar name={m.fullName} photoUrl={m.photoUrl} className="size-8" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{m.fullName}</span>
                    <span className="block truncate text-caption text-muted-foreground tabular-nums">
                      {m.memberNumber} · {formatPhone(m.phone)}
                    </span>
                  </span>
                  <MembershipStatusBadge status={m.membership.status} className="hidden sm:inline-flex" />
                  <Button
                    size="sm"
                    variant={already ? 'ghost' : 'outline'}
                    disabled={already}
                    loading={book.isPending && book.variables === m.id}
                    onClick={() => pick(m.id, m.fullName)}
                  >
                    {already ? t('already') : full ? t('waitlist') : t('submit')}
                  </Button>
                </li>
              );
            })
          )}
        </ul>
      </div>
    </ResponsiveDialog>
  );
}
