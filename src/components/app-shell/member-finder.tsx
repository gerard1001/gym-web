'use client';

import { Search, UserPlus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { MemberAvatar } from '@/components/member-avatar';
import { MembershipStatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command';
import { Kbd } from '@/components/ui/kbd';
import { Spinner } from '@/components/ui/spinner';
import { useCan } from '@/features/auth/queries';
import { useMemberSearch } from '@/features/members/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatPhone } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useCanAct } from '@/features/saas/queries';

/** ⌘K / Ctrl+K from anywhere: the front desk's fastest way to a member. */
export function MemberFinder({ variant = 'sidebar' }: { variant?: 'sidebar' | 'icon' }) {
  const t = useTranslations('shell.find');
  const router = useRouter();
  const canView = useCan('members.view');
  const canCreate = useCanAct('members', 'members.create');
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const debounced = useDebouncedValue(term, 200);
  const { data: results = [], isFetching } = useMemberSearch(open ? debounced : '');

  useEffect(() => {
    if (!canView) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key?.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [canView]);

  if (!canView) return null;

  const go = (href: `/members/${string}` | '/members/new') => {
    setOpen(false);
    setTerm('');
    router.push(href);
  };

  return (
    <>
      {variant === 'icon' ? (
        <Button variant="ghost" size="icon" aria-label={t('button')} onClick={() => setOpen(true)}>
          <Search />
        </Button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="flex h-10 w-full items-center gap-2 rounded-lg bg-white/5 px-3 text-sm text-sidebar-foreground/70 transition hover:bg-white/10 focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
        >
          <Search className="size-4" />
          <span className="flex-1 text-left">{t('button')}</span>
          <span className="flex gap-0.5 opacity-80">
            <Kbd className="bg-white/10 text-sidebar-foreground">⌘</Kbd>
            <Kbd className="bg-white/10 text-sidebar-foreground">K</Kbd>
          </span>
        </button>
      )}
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title={t('title')}
        description={t('description')}
        className="sm:max-w-2xl"
      >
        {/* results come from the server already filtered */}
        <Command shouldFilter={false}>
          <CommandInput value={term} onValueChange={setTerm} placeholder={t('placeholder')} />
          <CommandList>
            {debounced.trim().length < 2 ? (
              <p className="px-3 py-6 text-center text-caption text-muted-foreground">{t('typeMore')}</p>
            ) : (
              <CommandEmpty>{isFetching ? <Spinner className="mx-auto" /> : t('empty')}</CommandEmpty>
            )}
            {results.length ? (
              <CommandGroup heading={t('members')}>
                {results.map((m) => (
                  <CommandItem
                    key={m.id}
                    value={m.id}
                    onSelect={() => go(`/members/${m.id}`)}
                    className="gap-3"
                  >
                    <MemberAvatar name={m.fullName} photoUrl={m.photoUrl} className="size-8" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{m.fullName}</span>
                      <span className="block truncate text-xs text-muted-foreground tabular-nums">
                        {m.memberNumber} · {formatPhone(m.phone)}
                      </span>
                    </span>
                    <MembershipStatusBadge
                      status={m.membership.status}
                      className={cn('hidden sm:inline-flex')}
                    />
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}
            {canCreate ? (
              <>
                <CommandSeparator />
                <CommandGroup heading={t('actions')}>
                  <CommandItem value="add-member" onSelect={() => go('/members/new')}>
                    <UserPlus /> {t('addMember')}
                  </CommandItem>
                </CommandGroup>
              </>
            ) : null}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
