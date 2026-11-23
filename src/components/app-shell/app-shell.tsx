'use client';

import {
  Building2,
  Check,
  ChevronDown,
  ChevronsUpDown,
  Lock,
  LogOut,
  Menu,
  Monitor,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  ShieldCheck,
  Sun,
  UserRound,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useState } from 'react';

import { Logo } from '@/components/brand/logo';
import { PlannedStopBanner } from './planned-stop-banner';
import { BILLING_HREF, PausedHere, PlanBanner, usePlanErrorToasts } from '@/components/plan/plan-banner';
import { ComingSoonBadge } from '@/components/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { useAttention } from '@/features/attention/queries';
import { useLogout, useMe, useSwitchGym } from '@/features/auth/queries';
import { useLiveUpdates } from '@/features/live/queries';
import { initials } from '@/lib/format';
import { useDeskBranch } from '@/hooks/use-desk-branch';
import { onScrollActivity } from '@/lib/scroll-activity';
import { cn } from '@/lib/utils';
import type { Attention, MeResponse } from '@/shared';

import { AttentionBell } from './attention-bell';
import { SupportBanner } from './support-banner';
import { FinderButton } from './member-finder';
import { MOBILE_PRIMARY, type NavItem, type NavKey, visibleNav } from './nav';
import {
  CheckInButton,
  NewMenu,
  QuickActionsProvider,
  QuickSheetButton,
  useQuickActions,
  useQuickPermissions,
} from './quick-actions';
import { toggleSidebar, useSidebarCollapsed } from './sidebar-state';

/**
 * The signed-in gym app: a white sidebar on large screens that collapses to icons (with tooltips);
 * top bar + bottom navigation on phones, where the main actions stay within thumb reach.
 * Navigation is filtered by permissions.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { data: me } = useMe();
  // One live event stream per browser; the badges poll only while it is down.
  useLiveUpdates(me?.tenant?.id);
  useAttention({ poll: !!me?.tenant });
  usePlanErrorToasts();
  // The session gate seeds this before rendering, so it is always there.
  if (!me) return null;
  const groups = visibleNav(me.permissions, me.gymPlan);

  return (
    <QuickActionsProvider>
      <div className="min-h-dvh transition-[grid-template-columns] duration-200 motion-reduce:transition-none lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] print:block [[data-sidebar=collapsed]_&]:lg:grid-cols-[4.5rem_minmax(0,1fr)]">
        <aside
          data-desktop-sidebar
          className="sticky top-0 hidden h-dvh flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex print:hidden"
        >
          <div className="flex h-16 shrink-0 items-center px-4 collapsed:justify-center collapsed:px-0">
            <Link href="/dashboard" aria-label="GymPin home">
              <Logo className="collapsed:hidden" />
              <Logo compact className="hidden collapsed:flex" />
            </Link>
          </div>
          <div className="px-3 pb-2">
            <GymSwitcher me={me} />
          </div>
          <SidebarNav
            groups={groups}
            className="scroll-subtle flex-1 overflow-x-hidden overflow-y-auto px-3 py-2"
          />
          <CollapseButton />
        </aside>

        <div className="flex min-h-dvh min-w-0 flex-col">
          {/* the support banner scrolls with the top bars, so it never leaves the screen */}
          <div className="sticky top-0 z-30 print:hidden">
            <SupportBanner me={me} />
            <TopBar me={me} />
            <MobileTopBar me={me} />
          </div>
          <main
            data-shell-main
            className="flex-1 px-4 pt-6 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12 print:p-0"
          >
            <div className="mx-auto w-full max-w-6xl">
              <PlannedStopBanner />
              <PlanBanner />
              <PausedHere />
              {children}
            </div>
          </main>
        </div>

        <MobileBottomNav groups={groups} />
      </div>
    </QuickActionsProvider>
  );
}

/* ─── Top bars ────────────────────────────────────────────────────────────── */

/**
 * Desktop: search on the left; on the right what gets done most (check in, + New), what waits
 * (the bell), which branch this desk is at, and the account menu. Pages stay in the sidebar.
 */
function TopBar({ me }: { me: MeResponse }) {
  const { find } = useQuickActions();
  return (
    <header className="sticky top-0 z-30 hidden h-16 items-center gap-2.5 border-b bg-card/95 px-6 backdrop-blur-md lg:flex xl:px-10 print:hidden">
      <div className="min-w-0 flex-1">
        <FinderButton variant="bar" onOpen={() => find()} />
      </div>
      <CheckInButton />
      <NewMenu />
      <span className="mx-1 h-7 w-px bg-border" aria-hidden />
      <AttentionBell />
      <BranchPicker />
      <UserMenu me={me} variant="bar" />
    </header>
  );
}

/** Which branch this desk checks in at (only for gyms with several branches). */
function BranchPicker() {
  const t = useTranslations('shell');
  const canCheckIn = useQuickPermissions().checkIn;
  const { branches, deskBranch, locked, setDeskBranch } = useDeskBranch();
  if (!canCheckIn || branches.length < 2) return null;
  const current = branches.find((b) => b.id === deskBranch);
  const label = (
    <>
      <Building2 data-icon="inline-start" className="text-muted-foreground" />
      <span className="max-w-32 truncate">{current?.name ?? t('pickBranch')}</span>
    </>
  );
  if (locked) {
    return (
      <span className="flex h-control items-center gap-2 rounded-lg border px-3 text-sm font-semibold">
        {label}
      </span>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" aria-label={t('deskBranch')}>
          {label}
          <ChevronDown data-icon="inline-end" className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuLabel>{t('deskBranch')}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={deskBranch ?? ''} onValueChange={setDeskBranch}>
          {branches.map((b) => (
            <DropdownMenuRadioItem key={b.id} value={b.id}>
              {b.name}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ─── Navigation ──────────────────────────────────────────────────────────── */

/** Counts of things waiting for this person, per nav item (from GET /attention). */
function badgeCounts(a: Attention | undefined): Partial<Record<NavKey, number>> {
  if (!a) return {};
  return {
    payments: (a.paymentsToConfirm?.count ?? 0) + (a.refundRequests?.count ?? 0),
    tasks: a.tasks.overdue + a.tasks.dueToday,
    invoices: a.overdueInvoices?.count ?? 0,
    equipment: a.equipmentOutOfOrder ?? 0,
  };
}

function useNavBadges() {
  return badgeCounts(useAttention().data);
}

/**
 * "Something is waiting here": a dot, or with `pill` the count (the open sidebar; it turns back
 * into a dot when the sidebar is collapsed). Screen readers hear the count either way.
 */
function CountBadge({
  count,
  pill = false,
  className,
}: {
  count: number | undefined;
  pill?: boolean;
  className?: string;
}) {
  const t = useTranslations('shell');
  if (!count) return null;
  return (
    <span
      className={cn(
        'shrink-0 rounded-full',
        pill
          ? 'grid h-5 min-w-5 place-items-center bg-warning-soft px-1.5 text-[0.6875rem] font-bold text-warning-soft-foreground tabular-nums collapsed:size-2 collapsed:min-w-0 collapsed:bg-warning collapsed:p-0'
          : 'size-2 bg-warning',
        className,
      )}
    >
      {pill ? (
        <span aria-hidden className="collapsed:hidden">
          {count > 99 ? '99+' : count}
        </span>
      ) : null}
      <span className="sr-only">{t('waiting', { count })}</span>
    </span>
  );
}

function useIsActive() {
  const pathname = usePathname();
  return (href?: string) => !!href && (pathname === href || pathname.startsWith(`${href}/`));
}

function SidebarNav({
  groups,
  className,
  onNavigate,
}: {
  groups: ReturnType<typeof visibleNav>;
  className?: string;
  onNavigate?: () => void;
}) {
  const t = useTranslations('shell.nav');
  const isActive = useIsActive();
  const badges = useNavBadges();
  return (
    <nav aria-label={t('overview')} className={cn('space-y-6', className)} onScroll={onScrollActivity}>
      {groups.map((group) => (
        <div key={group.key} className="space-y-1">
          <p className="truncate px-3 pb-1 text-overline text-sidebar-foreground/60 uppercase collapsed:sr-only">
            {t(group.key)}
          </p>
          <span aria-hidden className="mx-2 mb-2 hidden h-px bg-sidebar-border collapsed:block" />
          {group.items.map((item) => (
            <NavLink
              key={item.key}
              item={item}
              active={isActive(item.href)}
              count={badges[item.key]}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      ))}
    </nav>
  );
}

function NavLink({
  item,
  active,
  count,
  onNavigate,
}: {
  item: NavItem;
  active: boolean;
  count?: number;
  onNavigate?: () => void;
}) {
  const t = useTranslations('shell.nav');
  const Icon = item.icon;
  const content = (
    <>
      <Icon className="size-[1.125rem] shrink-0" />
      <span className="flex-1 truncate collapsed:sr-only">{t(item.key)}</span>
      {item.locked ? (
        <Lock className="size-3.5 shrink-0 opacity-60 collapsed:hidden" aria-label={t('locked')} />
      ) : item.href ? (
        <CountBadge
          count={count}
          pill
          className="collapsed:absolute collapsed:top-2 collapsed:right-2.5 collapsed:ring-2 collapsed:ring-sidebar"
        />
      ) : (
        <ComingSoonBadge className="bg-muted text-muted-foreground collapsed:hidden" />
      )}
    </>
  );
  const base =
    'relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors pointer-coarse:h-11 collapsed:justify-center collapsed:px-0';

  if (!item.href) {
    return (
      <NavTooltip label={t(item.key)}>
        <span aria-disabled className={cn(base, 'cursor-default text-sidebar-foreground/45')}>
          {content}
        </span>
      </NavTooltip>
    );
  }
  return (
    <NavTooltip label={count ? t('withWaiting', { label: t(item.key), count }) : t(item.key)}>
      <Link
        href={item.locked ? { pathname: BILLING_HREF, query: { upgrade: item.feature } } : item.href}
        onClick={onNavigate}
        aria-current={active ? 'page' : undefined}
        className={cn(
          base,
          'text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none',
          active &&
            'bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-2 before:-left-3 before:w-1 before:rounded-r-full before:bg-sidebar-primary',
        )}
      >
        {content}
      </Link>
    </NavTooltip>
  );
}

/** The item's name beside the icon, only while the sidebar is collapsed. */
function NavTooltip({ label, children }: { label: string; children: React.ReactElement }) {
  const collapsed = useSidebarCollapsed();
  if (!collapsed) return children;
  return (
    <Tooltip>
      <TooltipTrigger asChild>{children}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={10}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

function CollapseButton() {
  const t = useTranslations('shell');
  const collapsed = useSidebarCollapsed();
  const label = collapsed ? t('expandSidebar') : t('collapseSidebar');
  const button = (
    <button
      type="button"
      onClick={toggleSidebar}
      aria-label={collapsed ? label : undefined}
      className="flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-semibold text-sidebar-foreground/70 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none collapsed:justify-center collapsed:px-0"
    >
      {collapsed ? (
        <PanelLeftOpen className="size-[1.125rem]" />
      ) : (
        <PanelLeftClose className="size-[1.125rem]" />
      )}
      <span className="collapsed:sr-only">{label}</span>
    </button>
  );
  return (
    <div className="border-t border-sidebar-border p-3">
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>{button}</TooltipTrigger>
          <TooltipContent side="right" sideOffset={10}>
            {label}
          </TooltipContent>
        </Tooltip>
      ) : (
        button
      )}
    </div>
  );
}

function MobileTopBar({ me }: { me: MeResponse }) {
  const { find } = useQuickActions();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-1 border-b bg-background/90 px-4 backdrop-blur-md lg:hidden print:hidden">
      <Link href="/dashboard" aria-label="GymPin home">
        <Logo compact />
      </Link>
      <p className="ml-2 min-w-0 flex-1 truncate font-bold">{me.tenant?.name}</p>
      <FinderButton variant="icon" onOpen={() => find()} />
      <AttentionBell className="size-11" />
      <UserMenu me={me} variant="icon" />
    </header>
  );
}

function MobileBottomNav({ groups }: { groups: ReturnType<typeof visibleNav> }) {
  const t = useTranslations('shell');
  const isActive = useIsActive();
  const [moreOpen, setMoreOpen] = useState(false);
  const badges = useNavBadges();
  const all = groups.flatMap((g) => g.items);
  const primary = MOBILE_PRIMARY.map((key) => all.find((i) => i.key === key)).filter(
    (i): i is NavItem => !!i,
  );

  return (
    <nav
      aria-label={t('mainNav')}
      className="fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden print:hidden short:hidden"
    >
      {primary.flatMap((item, i) => {
        const Icon = item.icon;
        const active = isActive(item.href);
        const inner = (
          <>
            <span className="relative">
              <Icon className="size-5" />
              <CountBadge count={badges[item.key]} className="absolute -top-0.5 -right-1 ring-2 ring-card" />
            </span>
            <span className="text-[0.6875rem] font-bold">{t(`nav.${item.key}`)}</span>
          </>
        );
        const cls = 'flex h-16 flex-col items-center justify-center gap-1';
        // the + sits in the middle, after the first two
        const plus = i === 2 ? [<QuickSheetButton key="plus" />] : [];
        return [
          ...plus,
          item.href ? (
            <Link
              key={item.key}
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={cn(cls, active ? 'text-link' : 'text-muted-foreground')}
            >
              {inner}
            </Link>
          ) : (
            <span key={item.key} aria-disabled className={cn(cls, 'text-muted-foreground/50')}>
              {inner}
            </span>
          ),
        ];
      })}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetTrigger asChild>
          <button
            type="button"
            className="flex h-16 flex-col items-center justify-center gap-1 text-muted-foreground"
          >
            <span className="relative">
              <Menu className="size-5" />
              <CountBadge
                count={all
                  .filter((i) => !MOBILE_PRIMARY.includes(i.key))
                  .reduce((n, i) => n + (badges[i.key] ?? 0), 0)}
                className="absolute -top-0.5 -right-1 ring-2 ring-card"
              />
            </span>
            <span className="text-[0.6875rem] font-bold">{t('nav.more')}</span>
          </button>
        </SheetTrigger>
        <SheetContent side="left" className="w-72 bg-sidebar p-0 text-sidebar-foreground">
          <SheetHeader className="p-4">
            <SheetTitle>
              <Logo />
            </SheetTitle>
          </SheetHeader>
          <SidebarNav
            groups={groups}
            className="scroll-subtle overflow-y-auto px-3 pb-6"
            onNavigate={() => setMoreOpen(false)}
          />
        </SheetContent>
      </Sheet>
    </nav>
  );
}

/* ─── Gym & user ──────────────────────────────────────────────────────────── */

/** The gym's logo from Settings, or its initials until one is uploaded (or if the file can't load). */
function GymMark({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const [failed, setFailed] = useState<string | null>(null);
  if (logoUrl && failed !== logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- a private upload: the optimiser can't fetch it (no session cookie)
      <img
        src={logoUrl}
        alt=""
        onError={() => setFailed(logoUrl)}
        className="size-9 shrink-0 rounded-lg border border-sidebar-border bg-card object-cover"
      />
    );
  }
  return (
    <span
      aria-hidden
      className="grid size-9 shrink-0 place-items-center rounded-lg bg-foreground text-sm font-bold text-background"
    >
      {initials(name)}
    </span>
  );
}

function GymSwitcher({ me }: { me: MeResponse }) {
  const t = useTranslations('shell');
  const tr = useTranslations('roles');
  const router = useRouter();
  const switchGym = useSwitchGym();
  const canSwitch = me.gyms.length > 1;

  const ts = useTranslations('shell.support');
  const current = (
    <>
      <GymMark name={me.tenant?.name ?? ''} logoUrl={me.tenant?.logoUrl ?? null} />
      <span className="min-w-0 flex-1 text-left collapsed:sr-only">
        <span className="block truncate text-sm font-bold text-foreground">{me.tenant?.name}</span>
        <span className="block text-xs text-muted-foreground">
          {me.support ? ts('role') : me.role ? tr(me.role) : null}
        </span>
      </span>
    </>
  );

  if (!canSwitch) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-sidebar-border p-2 collapsed:justify-center collapsed:border-0 collapsed:p-0">
        {current}
      </div>
    );
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-3 rounded-xl border border-sidebar-border p-2 transition hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none collapsed:justify-center collapsed:border-0 collapsed:p-0"
        >
          {current}
          <ChevronsUpDown className="size-4 text-muted-foreground collapsed:hidden" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-60">
        <DropdownMenuLabel>{t('switchGym')}</DropdownMenuLabel>
        {me.gyms.map((gym) => (
          <DropdownMenuItem
            key={gym.id}
            disabled={switchGym.isPending}
            onSelect={() => {
              if (gym.id === me.tenant?.id) return;
              switchGym.mutate(gym.id, {
                onSuccess: () => {
                  router.replace('/dashboard');
                  router.refresh();
                },
              });
            }}
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{gym.name}</span>
              <span className="text-xs text-muted-foreground">{tr(gym.role)}</span>
            </span>
            {gym.id === me.tenant?.id ? <Check className="size-4" /> : null}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The account menu: avatar (phones) or avatar with a chevron (desktop top bar). */
function UserMenu({ me, variant }: { me: MeResponse; variant: 'icon' | 'bar' }) {
  const t = useTranslations('shell');
  const tc = useTranslations('common');
  const router = useRouter();
  const logout = useLogout();
  const { theme, setTheme } = useTheme();

  const signOut = () =>
    logout.mutate(undefined, {
      onSettled: () => {
        router.replace('/sign-in');
        router.refresh();
      },
    });

  const avatar = (
    <Avatar className="size-9">
      <AvatarFallback className="bg-foreground text-xs font-bold text-background">
        {initials(me.user.fullName)}
      </AvatarFallback>
    </Avatar>
  );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {variant === 'icon' ? (
          <Button variant="ghost" size="icon" className="size-11 rounded-full" aria-label={t('account')}>
            {avatar}
          </Button>
        ) : (
          <Button variant="ghost" className="gap-1 rounded-full px-1" aria-label={t('account')}>
            {avatar}
            <ChevronDown className="text-muted-foreground" />
          </Button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <span className="block truncate font-bold">{me.user.fullName}</span>
          <span className="block truncate text-xs text-muted-foreground">{me.user.email}</span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/account">
            <UserRound /> {t('account')}
          </Link>
        </DropdownMenuItem>
        {me.user.isPlatformAdmin ? (
          <DropdownMenuItem asChild>
            <Link href="/admin">
              <ShieldCheck /> {t('admin')}
            </Link>
          </DropdownMenuItem>
        ) : null}
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Sun className="dark:hidden" />
            <Moon className="hidden dark:block" />
            {t('theme')}
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
              <DropdownMenuRadioItem value="light">
                <Sun /> {t('light')}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">
                <Moon /> {t('dark')}
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system">
                <Monitor /> {t('system')}
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={signOut} disabled={logout.isPending}>
          <LogOut /> {tc('signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
