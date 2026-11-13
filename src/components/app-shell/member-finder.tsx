'use client';

import { Building2, FileText, Receipt, Search, UserPlus, UsersRound } from 'lucide-react';
import type { Route } from 'next';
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
import { useCan, useMe } from '@/features/auth/queries';
import { useCanAct } from '@/features/saas/queries';
import { useGlobalSearch } from '@/features/search/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { formatMoney, formatPhone } from '@/lib/format';

/** Typing in a field: "/" types a slash there instead of opening search. */
function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null;
  return !!el && (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName));
}

/**
 * ⌘K / Ctrl+K (or "/") from anywhere: one search for members (typos, word order, phone in any
 * format, member number), payments (receipt or transaction ID), invoices, groups and payers.
 * Sections the user can't see aren't returned. Enter opens the highlighted result.
 */
export function MemberFinder({ variant = 'sidebar' }: { variant?: 'sidebar' | 'icon' }) {
  const t = useTranslations('shell.find');
  const tg = useTranslations('groups.types');
  const tp = useTranslations('invoices.accounts.types');
  const router = useRouter();
  const currency = useMe().data?.tenant?.currency ?? 'RWF';
  const canSeeMembers = useCan('members.view');
  const canSeePayments = useCan('payments.view');
  const canSearch = canSeeMembers || canSeePayments;
  const canCreate = useCanAct('members', 'members.create');
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState('');
  const debounced = useDebouncedValue(term, 200);
  const { data, isFetching } = useGlobalSearch(open ? debounced : '');
  const ready = debounced.trim().length >= 2;

  useEffect(() => {
    if (!canSearch) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key?.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !isTyping(e.target)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [canSearch]);

  if (!canSearch) return null;

  const go = (href: string) => {
    setOpen(false);
    setTerm('');
    router.push(href as Route);
  };
  const results = ready ? data : undefined;
  const nothing =
    !!results &&
    !results.members?.length &&
    !results.payments?.length &&
    !results.invoices?.length &&
    !results.groups?.length &&
    !results.payers?.length;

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
        {/* results come from the server already ranked */}
        <Command shouldFilter={false}>
          <CommandInput value={term} onValueChange={setTerm} placeholder={t('placeholder')} />
          <CommandList>
            {!ready ? (
              <p className="px-3 py-6 text-center text-caption text-muted-foreground">{t('typeMore')}</p>
            ) : !results || (isFetching && nothing) ? (
              <div className="py-6">
                <Spinner className="mx-auto" />
              </div>
            ) : nothing ? (
              <CommandEmpty>{t('empty')}</CommandEmpty>
            ) : null}

            {results?.members?.length ? (
              <CommandGroup heading={t('members')}>
                {results.members.map((m) => (
                  <CommandItem
                    key={m.id}
                    value={`m-${m.id}`}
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
                    <MembershipStatusBadge status={m.membership.status} className="hidden sm:inline-flex" />
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}

            {results?.payments?.length ? (
              <CommandGroup heading={t('payments')}>
                {results.payments.map((p) => (
                  <CommandItem
                    key={p.id}
                    value={`p-${p.id}`}
                    onSelect={() => go(`/payments/${p.id}/receipt`)}
                    className="gap-3"
                  >
                    <Receipt className="text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate tabular-nums">
                      <span className="font-semibold">{p.receiptNumber}</span> ·{' '}
                      {formatMoney(p.amount, currency)}
                      {p.payer ? ` · ${p.payer.name}` : ''}
                      {p.reference ? <span className="text-muted-foreground"> · {p.reference}</span> : null}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}

            {results?.invoices?.length ? (
              <CommandGroup heading={t('invoices')}>
                {results.invoices.map((i) => (
                  <CommandItem
                    key={i.id}
                    value={`i-${i.id}`}
                    onSelect={() => go(`/invoices/${i.id}`)}
                    className="gap-3"
                  >
                    <FileText className="text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate tabular-nums">
                      <span className="font-semibold">{i.invoiceNumber ?? t('draft')}</span> ·{' '}
                      {formatMoney(i.total, currency)}
                      {i.payerName ? ` · ${i.payerName}` : ''}
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}

            {results?.groups?.length ? (
              <CommandGroup heading={t('groups')}>
                {results.groups.map((g) => (
                  <CommandItem
                    key={g.id}
                    value={`g-${g.id}`}
                    onSelect={() => go(`/groups/${g.id}`)}
                    className="gap-3"
                  >
                    <UsersRound className="text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-semibold">{g.name}</span>{' '}
                      <span className="text-muted-foreground">· {tg(g.groupType)}</span>
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ) : null}

            {results?.payers?.length ? (
              <CommandGroup heading={t('payers')}>
                {results.payers.map((a) => (
                  <CommandItem
                    key={a.id}
                    value={`a-${a.id}`}
                    onSelect={() => go(`/invoices?tab=accounts&account=${a.id}`)}
                    className="gap-3"
                  >
                    <Building2 className="text-muted-foreground" />
                    <span className="min-w-0 flex-1 truncate">
                      <span className="font-semibold">{a.name}</span>{' '}
                      <span className="text-muted-foreground">· {tp(a.payerType)}</span>
                    </span>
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
