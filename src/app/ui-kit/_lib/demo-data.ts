import type { MembershipStatus, PaymentMethod, SubscriptionPaymentStatus } from '@/shared';

/** Dummy data for the UI kit only. Deterministic (no Math.random / Date.now) so renders are stable. */

export type DemoMember = {
  id: string;
  name: string;
  phone: string;
  plan: string;
  status: MembershipStatus;
  /** Days until the membership ends (negative = ended). Null when there is no membership. */
  daysLeft: number | null;
  endsOn: string | null;
  balance: number;
  payment: SubscriptionPaymentStatus;
  lastVisit: string | null;
};

// MTN (78x, 79x) and Airtel (72x, 73x) mobile prefixes
const PHONE_PREFIXES = ['788', '783', '722', '738', '791'];

const PLANS = [
  'Monthly Standard',
  'Quarterly Standard',
  'Student Monthly',
  'Annual Premium',
  'Couple Monthly',
];

const NAMES = [
  'Aline Uwase',
  'Eric Niyonzima',
  'Divine Mukamana',
  'Jean-Paul Habimana',
  'Claudine Ingabire',
  'Patrick Mugisha',
  'Grace Uwimana',
  'Olivier Nshimiyimana',
  'Sandrine Umutoni',
  'Yves Kamanzi',
  'Josiane Mukeshimana',
  'Didier Hakizimana',
  'Clarisse Iradukunda',
  'Emmanuel Twagirayezu',
  'Ange Uwera',
  'Fabrice Ndayisaba',
  'Diane Umuhoza',
  'Kevin Rukundo',
  'Belyse Ishimwe',
  'Samuel Bizimana',
  'Nadine Mutesi',
  'Thierry Gasana',
  'Alice Kayitesi',
  'Innocent Nkurunziza',
  'Esther Nyiraneza',
  'Robert Mugabo',
  'Chantal Uwamahoro',
  'Jean Bosco Ntwari',
];

const STATUS_CYCLE: MembershipStatus[] = [
  'ACTIVE',
  'ACTIVE',
  'EXPIRING_SOON',
  'ACTIVE',
  'EXPIRED',
  'ACTIVE',
  'UPCOMING',
  'ACTIVE',
  'SUSPENDED',
  'EXPIRING_SOON',
  'ACTIVE',
  'NONE',
];

const DAYS_BY_STATUS: Record<MembershipStatus, number | null> = {
  ACTIVE: 18,
  EXPIRING_SOON: 3,
  UPCOMING: 32,
  SUSPENDED: 12,
  EXPIRED: -6,
  NONE: null,
};

// "Today" in the demo is 11 Nov 2026.
function addDays(days: number) {
  const d = new Date(Date.UTC(2026, 10, 11 + days));
  return d.toISOString().slice(0, 10);
}

export const DEMO_MEMBERS: DemoMember[] = NAMES.map((name, i) => {
  const status = STATUS_CYCLE[i % STATUS_CYCLE.length]!;
  const base = DAYS_BY_STATUS[status];
  const daysLeft = base === null ? null : base + (i % 5);
  const payment: SubscriptionPaymentStatus =
    status === 'NONE' ? 'FREE' : i % 7 === 3 ? 'UNPAID' : i % 6 === 2 ? 'PARTIAL' : 'PAID';
  const balance = payment === 'UNPAID' ? 30000 : payment === 'PARTIAL' ? 15000 : 0;
  return {
    id: `GD-${String(218 + i * 7).padStart(5, '0')}`,
    name,
    phone: `+250${PHONE_PREFIXES[i % PHONE_PREFIXES.length]}${String(412903 + i * 1371).slice(0, 6)}`,
    plan: status === 'NONE' ? '—' : PLANS[i % PLANS.length]!,
    status,
    daysLeft,
    endsOn: daysLeft === null ? null : addDays(daysLeft),
    balance,
    payment,
    lastVisit: status === 'NONE' ? null : addDays(-(i % 9)),
  };
});

export const DEMO_STATUS_COUNTS = DEMO_MEMBERS.reduce(
  (acc, m) => ({ ...acc, [m.status]: (acc[m.status] ?? 0) + 1 }),
  {} as Partial<Record<MembershipStatus, number>>,
);

export type MembersQuery = {
  q: string;
  status: MembershipStatus | 'ALL';
  sort: string;
  page: number;
  pageSize: number;
};

/** Pretends to be `GET /api/members`: filters, sorts and pages on the "server", with latency. */
export async function fetchDemoMembers({ q, status, sort, page, pageSize }: MembersQuery) {
  await new Promise((r) => setTimeout(r, 450));
  const term = q.trim().toLowerCase();
  let rows = DEMO_MEMBERS.filter(
    (m) =>
      (status === 'ALL' || m.status === status) &&
      (!term ||
        m.name.toLowerCase().includes(term) ||
        m.phone.includes(term) ||
        m.id.toLowerCase().includes(term)),
  );
  const [key, dir] = sort.split('.') as [keyof DemoMember, 'asc' | 'desc'];
  rows = [...rows].sort((a, b) => {
    const av = a[key] ?? '';
    const bv = b[key] ?? '';
    const cmp =
      typeof av === 'number' && typeof bv === 'number' ? av - bv : String(av).localeCompare(String(bv));
    return dir === 'desc' ? -cmp : cmp;
  });
  return { rows: rows.slice((page - 1) * pageSize, page * pageSize), total: rows.length };
}

export const DEMO_REVENUE = [
  { month: 'Jun', newMembers: 1_420_000, renewals: 2_380_000 },
  { month: 'Jul', newMembers: 1_610_000, renewals: 2_540_000 },
  { month: 'Aug', newMembers: 1_180_000, renewals: 2_710_000 },
  { month: 'Sep', newMembers: 1_950_000, renewals: 2_660_000 },
  { month: 'Oct', newMembers: 2_120_000, renewals: 2_930_000 },
  { month: 'Nov', newMembers: 1_740_000, renewals: 3_120_000 },
];

export const DEMO_PAYMENT_METHODS: { value: PaymentMethod; label: string; hint: string }[] = [
  { value: 'CASH', label: 'Cash', hint: 'At the desk' },
  { value: 'MTN_MOMO', label: 'MTN MoMo', hint: '*182#' },
  { value: 'AIRTEL_MONEY', label: 'Airtel Money', hint: '*500#' },
  { value: 'CARD', label: 'Card', hint: 'POS terminal' },
];
