'use client';

import {
  ArrowLeftRight,
  BadgeCheck,
  Building2,
  ChevronsUpDown,
  Flag,
  LayoutDashboard,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Receipt,
  Sun,
  UserRound,
} from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useTheme } from 'next-themes';
import { useEffect } from 'react';
import { toast } from 'sonner';

import { Logo } from '@/components/brand/logo';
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
import { useLogout, useMe } from '@/features/auth/queries';
import { useAdminMessages } from '@/features/platform-admin/queries';
import { useListingSummary } from '@/features/listings/queries';
import { SUPPORT_ENDED_FLAG } from '@/features/support/flag';
import { usePostReports } from '@/features/post-moderation/queries';
import { useAdminSaasPayments } from '@/features/saas-admin/queries';
import { initials } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { MeResponse } from '@/shared';

type AdminNavKey = 'overview' | 'gyms' | 'listings' | 'billing' | 'posts' | 'messages';

export const ADMIN_NAV: { key: AdminNavKey; href: Route; icon: typeof Building2 }[] = [
  { key: 'overview', href: '/admin', icon: LayoutDashboard },
  { key: 'gyms', href: '/admin/gyms', icon: Building2 },
  { key: 'listings', href: '/admin/listings', icon: BadgeCheck },
  { key: 'billing', href: '/admin/billing', icon: Receipt },
  { key: 'posts', href: '/admin/posts', icon: Flag },
  { key: 'messages', href: '/admin/messages', icon: Mail },
];

/**
 * What is waiting for an admin, per section: gyms asking to be listed (and reports about listed ones),
 * payments to confirm, reported posts, unread messages.
 */
export function useAdminCounts(): Partial<Record<AdminNavKey, number>> {
  const payments = useAdminSaasPayments();
  const reports = usePostReports();
  const messages = useAdminMessages();
  const listings = useListingSummary();
  return {
    listings: listings.data ? listings.data.pending + listings.data.openReports : 0,
    billing: payments.data?.length ?? 0,
    posts: reports.data?.filter((r) => !r.resolvedAt).length ?? 0,
    messages: messages.data?.unread ?? 0,
  };
}

function useActive() {
  const pathname = usePathname();
  return (href: string) =>
    href === '/admin' ? pathname === '/admin' : pathname === href || pathname.startsWith(`${href}/`);
}

/**
 * GymPin's back office: a sidebar on large screens (white, like the gyms' app); on phones a top bar and a bottom bar
 * with every section (there are only five), so nothing is hidden behind a menu.
 */
export function AdminShell({ children }: { children: React.ReactNode }) {
  const { data: me } = useMe();
  const ts = useTranslations('admin.support');
  // a support visit that ended by itself sent us here: say so, once
  useEffect(() => {
    try {
      if (!sessionStorage.getItem(SUPPORT_ENDED_FLAG)) return;
      sessionStorage.removeItem(SUPPORT_ENDED_FLAG);
    } catch {
      return;
    }
    toast.info(ts('ended'));
  }, [ts]);
  if (!me) return null;
  return (
    <div className="min-h-dvh bg-background lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="sticky top-0 hidden h-dvh flex-col bg-sidebar text-sidebar-foreground lg:flex">
        <div className="flex items-center gap-2 px-4 pt-5 pb-4">
          <Link href="/admin" aria-label="GymPin admin">
            <Logo />
          </Link>
          <AdminChip />
        </div>
        <SideNav className="flex-1 overflow-y-auto px-3 py-2" />
        <div className="space-y-1 border-t border-sidebar-border p-3">
          <ToGyms />
          <UserMenu me={me} />
        </div>
      </aside>

      <div className="flex min-h-dvh min-w-0 flex-col">
        <MobileTopBar me={me} />
        <main data-shell-main className="flex-1 px-4 pt-5 pb-28 sm:px-6 lg:px-10 lg:pt-8 lg:pb-12">
          <div className="mx-auto w-full max-w-6xl">{children}</div>
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
}

function AdminChip({ className }: { className?: string }) {
  const t = useTranslations('admin');
  return (
    <span
      className={cn(
        'rounded-full bg-foreground px-2 py-0.5 text-[0.6875rem] font-bold tracking-wide text-background uppercase',
        className,
      )}
    >
      {t('badge')}
    </span>
  );
}

function Count({ count, className }: { count?: number; className?: string }) {
  const t = useTranslations('admin.nav');
  if (!count) return null;
  return (
    <span
      className={cn(
        'grid h-5 min-w-5 place-items-center rounded-full bg-warning-soft px-1.5 text-[0.6875rem] font-bold text-warning-soft-foreground tabular-nums',
        className,
      )}
    >
      {count > 99 ? '99+' : count}
      <span className="sr-only">{t('waiting', { count })}</span>
    </span>
  );
}

function SideNav({ className }: { className?: string }) {
  const t = useTranslations('admin.nav');
  const isActive = useActive();
  const counts = useAdminCounts();
  return (
    <nav aria-label={t('label')} className={cn('space-y-1', className)}>
      {ADMIN_NAV.map(({ key, href, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={key}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-sidebar-foreground/80 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none',
              active &&
                'bg-sidebar-accent text-sidebar-accent-foreground before:absolute before:inset-y-2 before:-left-3 before:w-1 before:rounded-r-full before:bg-sidebar-primary',
            )}
          >
            <Icon className="size-[1.125rem] shrink-0" />
            <span className="flex-1 truncate">{t(key)}</span>
            <Count count={counts[key]} />
          </Link>
        );
      })}
    </nav>
  );
}

function ToGyms() {
  const t = useTranslations('admin');
  return (
    <Link
      href="/select-gym"
      className="flex h-10 items-center gap-3 rounded-lg px-3 text-sm font-semibold text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
    >
      <ArrowLeftRight className="size-[1.125rem]" /> {t('toGyms')}
    </Link>
  );
}

function MobileTopBar({ me }: { me: MeResponse }) {
  const t = useTranslations('admin.nav');
  const isActive = useActive();
  const current = ADMIN_NAV.find((i) => isActive(i.href));
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b bg-background/90 px-4 backdrop-blur-md lg:hidden">
      <Link href="/admin" aria-label="GymPin admin">
        <Logo compact />
      </Link>
      <AdminChip />
      <p className="min-w-0 flex-1 truncate pl-1 font-bold">{current ? t(current.key) : null}</p>
      <UserMenu me={me} compact />
    </header>
  );
}

function MobileBottomNav() {
  const t = useTranslations('admin.nav');
  const isActive = useActive();
  const counts = useAdminCounts();
  return (
    <nav
      aria-label={t('label')}
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-6 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden short:hidden"
    >
      {ADMIN_NAV.map(({ key, href, icon: Icon }) => {
        const active = isActive(href);
        return (
          <Link
            key={key}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'flex h-16 min-w-0 flex-col items-center justify-center gap-1 px-1',
              active ? 'text-link' : 'text-muted-foreground',
            )}
          >
            <span className="relative">
              <Icon className="size-5" />
              <Count count={counts[key]} className="absolute -top-2 -right-3.5 ring-2 ring-card" />
            </span>
            <span className="max-w-full truncate text-[0.6875rem] font-bold">{t(`${key}Short`)}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function UserMenu({ me, compact = false }: { me: MeResponse; compact?: boolean }) {
  const t = useTranslations('shell');
  const ta = useTranslations('admin');
  const tc = useTranslations('common');
  const router = useRouter();
  const logout = useLogout();
  const { theme, setTheme } = useTheme();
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
        {compact ? (
          <Button variant="ghost" size="icon" className="rounded-full" aria-label={t('account')}>
            {avatar}
          </Button>
        ) : (
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition hover:bg-sidebar-accent focus-visible:ring-2 focus-visible:ring-sidebar-ring focus-visible:outline-none"
          >
            {avatar}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-bold text-sidebar-accent-foreground">
                {me.user.fullName}
              </span>
              <span className="block truncate text-xs text-sidebar-foreground/60">{me.user.email}</span>
            </span>
            <ChevronsUpDown className="size-4 text-sidebar-foreground/60" />
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={compact ? 'bottom' : 'right'} align="end" className="w-60">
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
        <DropdownMenuItem asChild>
          <Link href="/select-gym">
            <ArrowLeftRight /> {ta('toGyms')}
          </Link>
        </DropdownMenuItem>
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
        <DropdownMenuItem
          variant="destructive"
          disabled={logout.isPending}
          onSelect={() =>
            logout.mutate(undefined, {
              onSettled: () => {
                router.replace('/sign-in');
                router.refresh();
              },
            })
          }
        >
          <LogOut /> {tc('signOut')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
