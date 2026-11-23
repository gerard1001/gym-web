'use client';

import {
  ChevronDown,
  CircleCheck,
  Banknote,
  ChevronRight,
  Dumbbell,
  IdCard,
  ListTodo,
  Plus,
  UserPlus,
  Wallet,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { CheckInDesk } from '@/app/(app)/attendance/check-in-desk';
import { EquipmentDialog } from '@/app/(app)/equipment/equipment-dialog';
import { ExpenseDialog } from '@/app/(app)/expenses/expense-dialog';
import { RecordPaymentDialog } from '@/app/(app)/members/[id]/record-payment-dialog';
import { TaskDialog } from '@/app/(app)/tasks/task-dialog';
import { ResponsiveDialog } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer';
import { useCan, useMe } from '@/features/auth/queries';
import { useMember } from '@/features/members/queries';
import { useCanAct } from '@/features/saas/queries';
import { useDeskBranch } from '@/hooks/use-desk-branch';
import { cn } from '@/lib/utils';

import { FinderDialog, type FindIntent, useCanSearch } from './member-finder';
import { visibleNav } from './nav';

type QuickActions = {
  /** The search dialog; with an intent it asks for a member and runs that action. */
  find: (intent?: FindIntent) => void;
  /** The check-in desk in a dialog, optionally already on a member. */
  checkIn: (memberId?: string) => void;
  recordPayment: (memberId: string) => void;
  newExpense: () => void;
  newTask: () => void;
  /** Photo and name first (the rest can wait): equipment is what gyms track most. */
  newEquipment: () => void;
};

const Ctx = createContext<QuickActions | null>(null);

export function useQuickActions(): QuickActions {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useQuickActions outside QuickActionsProvider');
  return ctx;
}

/** Who may do what from the top bar / the phone's + (permissions and the GymPin plan). */
export function useQuickPermissions() {
  const { data: me } = useMe();
  const items = me ? visibleNav(me.permissions, me.gymPlan).flatMap((g) => g.items) : [];
  const navOpen = (key: string) => items.some((i) => i.key === key && !i.locked);
  const manageEquipment = useCan('equipment.manage');
  return {
    search: useCanSearch(),
    checkIn: useCanAct('checkin', 'attendance.checkin'),
    pay: useCanAct('payments', 'payments.record'),
    sell: useCanAct('sales', 'subscriptions.manage'),
    member: useCanAct('members', 'members.create'),
    expense: navOpen('expenses'),
    task: navOpen('tasks'),
    equipment: navOpen('equipment') && manageEquipment,
  };
}

/**
 * The shell's quick actions, reachable from anywhere: search (⌘K, Ctrl+K or "/"), check in,
 * record a payment, new expense or task. Holds the dialogs so every entry point (top bar,
 * search results, the phone's +) opens the same ones.
 */
export function QuickActionsProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const can = useQuickPermissions();
  const { deskBranch } = useDeskBranch();
  const [findOpen, setFindOpen] = useState(false);
  const [intent, setIntent] = useState<FindIntent>('open');
  const [checkIn, setCheckIn] = useState<{ memberId?: string; n: number } | null>(null);
  const [paying, setPaying] = useState<string | null>(null);
  const [creating, setCreating] = useState<'expense' | 'task' | 'equipment' | null>(null);

  const find = useCallback((next: FindIntent = 'open') => {
    setIntent(next);
    setFindOpen(true);
  }, []);

  // ⌘K / Ctrl+K toggles search; "/" opens it unless typing in a field
  useEffect(() => {
    if (!can.search) return;
    const typing = (el: EventTarget | null) => {
      const e = el as HTMLElement | null;
      return !!e && (e.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.tagName));
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key?.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setIntent('open');
        setFindOpen((o) => !o);
      } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey && !typing(e.target)) {
        e.preventDefault();
        find();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [can.search, find]);

  const actions = useMemo<QuickActions>(
    () => ({
      find,
      checkIn: (memberId) => setCheckIn((c) => ({ memberId, n: (c?.n ?? 0) + 1 })),
      recordPayment: (memberId) => setPaying(memberId),
      newExpense: () => setCreating('expense'),
      newTask: () => setCreating('task'),
      newEquipment: () => setCreating('equipment'),
    }),
    [find],
  );

  const onMember = (memberId: string, action: FindIntent) => {
    if (action === 'checkin') actions.checkIn(memberId);
    else if (action === 'pay') actions.recordPayment(memberId);
    else if (action === 'sell') router.push(`/members/${memberId}/sell` as Route);
    else router.push(`/members/${memberId}` as Route);
  };

  return (
    <Ctx.Provider value={actions}>
      {children}
      {can.search ? (
        <FinderDialog open={findOpen} onOpenChange={setFindOpen} intent={intent} onMember={onMember} />
      ) : null}
      {can.checkIn ? (
        <CheckInDialog state={checkIn} branchId={deskBranch} onClose={() => setCheckIn(null)} />
      ) : null}
      {paying ? <QuickPayment memberId={paying} onClose={() => setPaying(null)} /> : null}
      {creating === 'expense' ? <ExpenseDialog onClose={() => setCreating(null)} /> : null}
      {creating === 'task' ? <TaskDialog onClose={() => setCreating(null)} /> : null}
      {creating === 'equipment' ? <EquipmentDialog quick onClose={() => setCreating(null)} /> : null}
    </Ctx.Provider>
  );
}

function CheckInDialog({
  state,
  branchId,
  onClose,
}: {
  state: { memberId?: string; n: number } | null;
  branchId: string | null;
  onClose: () => void;
}) {
  const t = useTranslations('attendance.desk');
  const tq = useTranslations('shell.quick');
  return (
    <ResponsiveDialog
      open={!!state}
      onOpenChange={(o) => !o && onClose()}
      title={t('title')}
      description={tq('checkInBody')}
      wide
    >
      {state ? (
        // a fresh desk each time it opens (and per member picked from search)
        <CheckInDesk
          key={`${state.n}-${state.memberId ?? ''}`}
          branchId={branchId ?? undefined}
          initialMemberId={state.memberId}
          embedded
        />
      ) : null}
    </ResponsiveDialog>
  );
}

/** "Record a payment" for a member picked in search: loads them, then opens the usual dialog. */
function QuickPayment({ memberId, onClose }: { memberId: string; onClose: () => void }) {
  const { data: member } = useMember(memberId);
  if (!member) return null;
  return <RecordPaymentDialog member={member} onClose={onClose} />;
}

/* ─── Entry points ────────────────────────────────────────────────────────── */

/** Desktop top bar: the "Check in" button. */
export function CheckInButton() {
  const t = useTranslations('shell.quick');
  const { checkIn } = useQuickActions();
  if (!useQuickPermissions().checkIn) return null;
  return (
    <Button variant="ink" onClick={() => checkIn()}>
      <CircleCheck data-icon="inline-start" /> {t('checkIn')}
    </Button>
  );
}

/** Desktop top bar: "+ New ▾". */
export function NewMenu() {
  const t = useTranslations('shell.quick');
  const qa = useQuickActions();
  const can = useQuickPermissions();
  const memberActions = can.member || can.sell || can.pay;
  const other = can.expense || can.task || can.equipment;
  if (!memberActions && !other) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">
          <Plus data-icon="inline-start" /> {t('new')}
          <ChevronDown data-icon="inline-end" className="opacity-80" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        {can.member ? (
          <DropdownMenuItem asChild>
            <Link href="/members/new">
              <UserPlus className="text-link" /> {t('member')}
            </Link>
          </DropdownMenuItem>
        ) : null}
        {can.sell ? (
          <DropdownMenuItem onSelect={() => qa.find('sell')}>
            <IdCard className="text-link" /> {t('sellPick')}
          </DropdownMenuItem>
        ) : null}
        {can.pay ? (
          <DropdownMenuItem onSelect={() => qa.find('pay')}>
            <Banknote className="text-link" /> {t('payPick')}
          </DropdownMenuItem>
        ) : null}
        {memberActions && other ? <DropdownMenuSeparator /> : null}
        {can.expense ? (
          <DropdownMenuItem onSelect={qa.newExpense}>
            <Wallet /> {t('expense')}
          </DropdownMenuItem>
        ) : null}
        {can.equipment ? (
          <DropdownMenuItem onSelect={qa.newEquipment}>
            <Dumbbell /> {t('equipment')}
          </DropdownMenuItem>
        ) : null}
        {can.task ? (
          <DropdownMenuItem onSelect={qa.newTask}>
            <ListTodo /> {t('task')}
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/**
 * Phones: the raised + in the middle of the bottom bar. Opens a sheet with the two everyday
 * actions big (Check in, Take a payment), then the rest as 52px rows.
 */
export function QuickSheetButton() {
  const t = useTranslations('shell.quick');
  const qa = useQuickActions();
  const can = useQuickPermissions();
  const [open, setOpen] = useState(false);
  // let the sheet close before the next dialog opens over it
  const run = (fn: () => void) => () => {
    setOpen(false);
    setTimeout(fn, 150);
  };
  const rows: { key: string; icon: typeof Plus; label: string; onClick: () => void; tint?: boolean }[] = [];
  if (can.member)
    rows.push({ key: 'member', icon: UserPlus, label: t('newMember'), tint: true, onClick: run(() => {}) });
  // "Record payment": money not tied to a new membership (paying off what they owe)
  if (can.pay)
    rows.push({
      key: 'pay',
      icon: Banknote,
      label: t('recordPayment'),
      tint: true,
      onClick: run(() => qa.find('pay')),
    });
  if (can.expense)
    rows.push({ key: 'expense', icon: Wallet, label: t('expense'), onClick: run(qa.newExpense) });
  if (can.equipment)
    rows.push({ key: 'equipment', icon: Dumbbell, label: t('equipment'), onClick: run(qa.newEquipment) });
  if (can.task) rows.push({ key: 'task', icon: ListTodo, label: t('task'), onClick: run(qa.newTask) });

  if (!can.checkIn && !can.pay && !rows.length) return null;
  return (
    <>
      <div className="grid place-items-center">
        <button
          type="button"
          aria-label={t('open')}
          onClick={() => setOpen(true)}
          className="-mt-5 grid size-14 place-items-center rounded-full border-4 border-background bg-brand-900 text-white shadow-lg shadow-brand-950/25 transition active:scale-95 dark:bg-brand-600"
        >
          <Plus className="size-6.5" strokeWidth={2.4} />
        </button>
      </div>
      <Drawer open={open} onOpenChange={setOpen}>
        <DrawerContent>
          <DrawerHeader className="text-left">
            <DrawerTitle className="text-title font-bold">{t('sheetTitle')}</DrawerTitle>
            <DrawerDescription className="sr-only">{t('sheetBody')}</DrawerDescription>
          </DrawerHeader>
          <div className="space-y-1 overflow-y-auto px-4 pb-[max(1.5rem,calc(env(safe-area-inset-bottom)+1rem))]">
            {can.checkIn || can.sell ? (
              <div className="mb-3 grid grid-cols-2 gap-2.5">
                {can.checkIn ? (
                  <button
                    type="button"
                    onClick={run(() => qa.checkIn())}
                    className="flex flex-col items-start gap-2.5 rounded-2xl bg-brand-900 p-4 text-left text-white active:scale-[0.98] dark:bg-brand-600"
                  >
                    <CircleCheck className="size-6.5" />
                    <span className="text-title font-extrabold">{t('checkIn')}</span>
                  </button>
                ) : null}
                {/* "Add membership" = sell or renew, payment taken in the same step: what most
                    money at the desk is for */}
                {can.sell ? (
                  <button
                    type="button"
                    onClick={run(() => qa.find('sell'))}
                    className="flex flex-col items-start gap-2.5 rounded-2xl bg-pop p-4 text-left text-pop-foreground active:scale-[0.98]"
                  >
                    <IdCard className="size-6.5" />
                    <span className="text-title font-extrabold">{t('addMembership')}</span>
                  </button>
                ) : null}
              </div>
            ) : null}
            {rows.map(({ key, icon: Icon, label, onClick, tint }) => {
              const inner = (
                <>
                  <span
                    className={cn(
                      'grid size-10 place-items-center rounded-xl',
                      tint ? 'bg-accent text-accent-foreground' : 'bg-muted text-muted-foreground',
                    )}
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="flex-1 text-title font-bold">{label}</span>
                  <ChevronRight className="size-4.5 text-muted-foreground" />
                </>
              );
              const cls = 'flex h-13 w-full items-center gap-3.5 rounded-xl px-1.5 text-left active:bg-muted';
              return key === 'member' ? (
                <Link key={key} href="/members/new" onClick={() => setOpen(false)} className={cls}>
                  {inner}
                </Link>
              ) : (
                <button key={key} type="button" onClick={onClick} className={cls}>
                  {inner}
                </button>
              );
            })}
          </div>
        </DrawerContent>
      </Drawer>
    </>
  );
}
