import {
  BarChart3,
  Building2,
  CalendarCheck,
  CalendarDays,
  ClipboardList,
  CreditCard,
  Dumbbell,
  FileText,
  Globe,
  LayoutDashboard,
  ListTodo,
  MessageCircle,
  type LucideIcon,
  Percent,
  Settings,
  Tags,
  UserCog,
  Users,
  UsersRound,
  Wallet,
} from 'lucide-react';
import type { Route } from 'next';

import type { GymPlanSummary, Permission, SaasFeature } from '@/shared';

export type NavKey =
  | 'dashboard'
  | 'members'
  | 'payments'
  | 'groups'
  | 'attendance'
  | 'classes'
  | 'tasks'
  | 'messages'
  | 'plans'
  | 'discounts'
  | 'invoices'
  | 'expenses'
  | 'equipment'
  | 'reports'
  | 'staff'
  | 'branches'
  | 'gymPage'
  | 'settings'
  | 'audit';

export type NavItem = {
  key: NavKey;
  icon: LucideIcon;
  /** Set once the screen exists; until then the item shows as "Soon". */
  href?: Route;
  /** Hidden for staff without this permission (the backend enforces it regardless). */
  permission?: Permission;
  /** Needs this GymPin plan feature; without it, managers see it locked (→ billing), others don't. */
  feature?: SaasFeature;
  /** Set by visibleNav: the plan leaves it out. */
  locked?: boolean;
};

export type NavGroup = { key: 'overview' | 'frontDesk' | 'manage'; items: NavItem[] };

/** The whole app's navigation. Role-aware: items are filtered by the user's permissions. */
export const NAV: NavGroup[] = [
  { key: 'overview', items: [{ key: 'dashboard', icon: LayoutDashboard, href: '/dashboard' }] },
  {
    key: 'frontDesk',
    items: [
      { key: 'members', icon: Users, href: '/members', permission: 'members.view' },
      { key: 'payments', icon: CreditCard, href: '/payments', permission: 'payments.view' },
      { key: 'groups', icon: UsersRound, href: '/groups', permission: 'members.view' },
      { key: 'attendance', icon: CalendarCheck, href: '/attendance', permission: 'members.view' },
      {
        key: 'classes',
        icon: CalendarDays,
        href: '/classes',
        permission: 'members.view',
        feature: 'classes',
      },
      { key: 'tasks', icon: ListTodo, href: '/tasks' },
      { key: 'messages', icon: MessageCircle, href: '/messages', permission: 'messages.send' },
    ],
  },
  {
    key: 'manage',
    items: [
      { key: 'plans', icon: Tags, href: '/plans', permission: 'plans.manage' },
      { key: 'discounts', icon: Percent, href: '/discounts', permission: 'discounts.manage' },
      { key: 'invoices', icon: FileText, href: '/invoices', permission: 'payments.view' },
      {
        key: 'expenses',
        icon: Wallet,
        href: '/expenses',
        permission: 'expenses.record',
        feature: 'expenses',
      },
      {
        key: 'equipment',
        icon: Dumbbell,
        href: '/equipment',
        permission: 'equipment.report',
        feature: 'equipment',
      },
      { key: 'reports', icon: BarChart3, href: '/reports', permission: 'reports.view' },
      { key: 'staff', icon: UserCog, href: '/staff', permission: 'staff.manage' },
      { key: 'branches', icon: Building2, href: '/branches', permission: 'settings.manage' },
      { key: 'gymPage', icon: Globe, href: '/page', permission: 'page.manage' },
      { key: 'settings', icon: Settings, href: '/settings', permission: 'settings.manage' },
      { key: 'audit', icon: ClipboardList, href: '/audit', permission: 'audit.view' },
    ],
  },
];

/**
 * Bottom bar on phones: the most used places, with the + (check in, take a payment, …) in the
 * middle after the first two; the rest live under "More".
 */
export const MOBILE_PRIMARY: NavKey[] = ['dashboard', 'members', 'payments'];

export function visibleNav(
  permissions: readonly Permission[],
  plan: GymPlanSummary | null = null,
): NavGroup[] {
  const canUpgrade = permissions.includes('settings.manage');
  return NAV.map((group) => ({
    ...group,
    items: group.items
      .filter((item) => !item.permission || permissions.includes(item.permission))
      .map((item) => ({ ...item, locked: !!(plan && item.feature && !plan.features.includes(item.feature)) }))
      // Staff who can't upgrade don't need to see what the plan leaves out.
      .filter((item) => !item.locked || canUpgrade),
  })).filter((group) => group.items.length > 0);
}
