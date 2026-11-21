'use client';

import { Building2, FileText, Receipt, Search, UserPlus, UsersRound } from 'lucide-react';
import type { Route } from 'next';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { MemberAvatar } from '@/components/member-avatar';
import { MembershipStatusBadge, MembershipStatusMark } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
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
import { membershipActionKey } from '@/lib/membership-action';
import { cn } from '@/lib/utils';

/** What picking a member does: open them, or go straight to an action for them. */
export type FindIntent = 'open' | 'checkin' | 'pay' | 'sell';

/** Whether this person can search at all (members or payments). */
export function useCanSearch() {
  const members = useCan('members.view');
  const payments = useCan('payments.view');
  return members || payments;
}

/** The search box in the desktop top bar, or a search icon on phones. Opens the search dialog. */
export function FinderButton({ variant, onOpen }: { variant: 'bar' | 'icon'; onOpen: () => void }) {
  const t = useTranslations('shell.find');
  if (!useCanSearch()) return null;
  if (variant === 'icon') {
    return (
      <Button variant="ghost" size="icon" className="size-11" aria-label={t('button')} onClick={onOpen}>
        <Search className="size-5" />
      </Button>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex h-10 w-full max-w-md items-center gap-2.5 rounded-xl border bg-background px-3 text-body text-muted-foreground transition hover:border-brand-300 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
    >
      <Search className="size-4.5" />
      <span className="flex-1 truncate text-left">{t('barPlaceholder')}</span>
      <span className="flex gap-0.5">
        <Kbd>⌘</Kbd>
        <Kbd>K</Kbd>
      </span>
    </button>
  );
}

/**
 * One search for members (typos, word order, phone in any format, member number), payments
 * (receipt or transaction ID), invoices, groups and payers; sections the user can't see aren't
 * returned. With an intent ("Who is paying?") only members show and picking one runs it. The
 * highlighted member also offers Check in · Record payment · Renew right in the list.
 */
export function FinderDialog({
  open,
  onOpenChange,
  intent,
  onMember,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  intent: FindIntent;
  onMember: (memberId: string, action: FindIntent) => void;
}) {
  const t = useTranslations('shell.find');
  const tc = useTranslations('common');
  const tg = useTranslations('groups.types');
  const tp = useTranslations('invoices.accounts.types');
  const router = useRouter();
  const currency = useMe().data?.tenant?.currency ?? 'RWF';
  const canCreate = useCanAct('members', 'members.create');
  const canCheckIn = useCanAct('checkin', 'attendance.checkin');
  const canPay = useCanAct('payments', 'payments.record');
  const canSell = useCanAct('sales', 'subscriptions.manage');
  const [term, setTerm] = useState('');
  const debounced = useDebouncedValue(term, 200);
  const { data, isFetching } = useGlobalSearch(open ? debounced : '');
  const ready = debounced.trim().length >= 2;
  const onlyMembers = intent !== 'open';

  const close = () => {
    onOpenChange(false);
    setTerm('');
  };
  const go = (href: string) => {
    close();
    router.push(href as Route);
  };
  const pick = (memberId: string, action: FindIntent) => {
    close();
    onMember(memberId, action);
  };
  const results = ready ? data : undefined;
  // when new results arrive, highlight the best member (not "Add member" left over from before)
  const [selected, setSelected] = useState('');
  const firstMember = results?.members?.[0]?.id;
  const [seenFirst, setSeenFirst] = useState<string | undefined>(undefined);
  if (firstMember !== seenFirst) {
    setSeenFirst(firstMember);
    if (firstMember) setSelected(`m-${firstMember}`);
  }
  const nothing =
    !!results &&
    !results.members?.length &&
    (onlyMembers ||
      (!results.payments?.length &&
        !results.invoices?.length &&
        !results.groups?.length &&
        !results.payers?.length));

  const title = intent === 'open' ? t('title') : t(`intents.${intent}`);

  return (
    <CommandDialog
      open={open}
      onOpenChange={(o) => (o ? onOpenChange(true) : close())}
      title={title}
      description={t('description')}
      className="sm:max-w-2xl"
    >
      {/* results come from the server already ranked */}
      <Command shouldFilter={false} value={selected} onValueChange={setSelected}>
        {onlyMembers ? <p className="px-4 pt-3 text-caption font-bold text-link">{title}</p> : null}
        <CommandInput
          value={term}
          onValueChange={setTerm}
          placeholder={onlyMembers ? t('memberPlaceholder') : t('placeholder')}
        />
        <CommandList className="max-h-[min(28rem,60dvh)]">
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
              {results.members.map((m) => {
                const owes = m.balance > 0;
                const action = (label: string, run: FindIntent, primary = false) => (
                  <Button
                    size="xs"
                    variant={primary ? 'default' : 'outline'}
                    // the row itself opens the member; these run the action instead
                    onPointerDown={(e) => e.preventDefault()}
                    onClick={(e) => {
                      e.stopPropagation();
                      pick(m.id, run);
                    }}
                  >
                    {label}
                  </Button>
                );
                return (
                  <CommandItem
                    key={m.id}
                    value={`m-${m.id}`}
                    onSelect={() => (intent === 'open' ? go(`/members/${m.id}`) : pick(m.id, intent))}
                    className="group gap-3 py-2"
                  >
                    <MemberAvatar name={m.fullName} photoUrl={m.photoUrl} className="size-9" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{m.fullName}</span>
                      <span className="flex min-w-0 items-center gap-1.5 text-xs text-muted-foreground tabular-nums">
                        {/* phones: a small status mark here instead of the badge */}
                        <MembershipStatusMark status={m.membership.status} className="sm:hidden" />
                        <span className="truncate">
                          <span className="sm:hidden">· </span>
                          {m.memberNumber} · {formatPhone(m.phone)}
                        </span>
                        {owes ? (
                          <Badge variant="warning" className="shrink-0">
                            {t('owes', { amount: formatMoney(m.balance, currency) })}
                          </Badge>
                        ) : null}
                      </span>
                    </span>
                    {intent === 'open' && !m.archivedAt ? (
                      // desktop: the highlighted member's actions, right in the list
                      <span className="hidden shrink-0 gap-1.5 sm:group-data-[selected=true]:flex">
                        {canCheckIn ? action(t('checkIn'), 'checkin') : null}
                        {canPay ? action(t('recordPayment'), 'pay', owes) : null}
                        {canSell ? action(tc(membershipActionKey(m.membership.status)), 'sell', !owes) : null}
                      </span>
                    ) : null}
                    <MembershipStatusBadge
                      status={m.membership.status}
                      className={cn(
                        'hidden shrink-0 sm:inline-flex',
                        intent === 'open' && 'sm:group-data-[selected=true]:hidden',
                      )}
                    />
                  </CommandItem>
                );
              })}
            </CommandGroup>
          ) : null}

          {!onlyMembers && results?.payments?.length ? (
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

          {!onlyMembers && results?.invoices?.length ? (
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

          {!onlyMembers && results?.groups?.length ? (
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

          {!onlyMembers && results?.payers?.length ? (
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

          {canCreate && (intent === 'open' || intent === 'sell') ? (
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
        <p className="hidden border-t bg-muted/40 px-4 py-2 text-caption text-muted-foreground sm:block">
          {intent === 'open' ? t('keysHint') : t('keysHintPick')}
        </p>
      </Command>
    </CommandDialog>
  );
}
