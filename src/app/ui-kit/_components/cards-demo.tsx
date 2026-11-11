import { ArrowUpRight, CalendarClock, Phone, TrendingUp, Users, Wallet } from 'lucide-react';

import { Money } from '@/components/money';
import { MembershipStatusBadge, PaymentStatusBadge } from '@/components/status-badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { formatPhone } from '@/lib/format';

export function StatCards() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Card>
        <CardHeader>
          <CardDescription className="font-semibold">Active members</CardDescription>
          <CardAction>
            <StatIcon icon={Users} />
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-h1 tabular-nums">412</p>
          <p className="flex items-center gap-1 text-caption font-bold text-link">
            <TrendingUp className="size-3.5" /> 18 vs October
          </p>
          {/* proportion of members by state: active / expiring / expired */}
          <div className="flex h-2 gap-1" role="img" aria-label="371 active, 23 expiring, 18 expired">
            <span className="rounded-full bg-primary" style={{ flex: 371 }} />
            <span className="rounded-full bg-warning" style={{ flex: 23 }} />
            <span className="rounded-full bg-destructive/70" style={{ flex: 18 }} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription className="font-semibold">Revenue · November</CardDescription>
          <CardAction>
            <StatIcon icon={Wallet} />
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-3">
          <Money amount={4_860_000} className="block text-h1" />
          <p className="text-caption text-muted-foreground">
            <span className="font-bold text-link">+12%</span> vs same day last month
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription className="font-semibold">Expiring this week</CardDescription>
          <CardAction>
            <StatIcon icon={CalendarClock} tone="warning" />
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-h1 tabular-nums">23</p>
          <Button variant="link" size="sm" className="text-caption">
            Send reminders <ArrowUpRight data-icon="inline-end" />
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardDescription className="font-semibold">Outstanding balances</CardDescription>
          <CardAction>
            <StatIcon icon={Wallet} tone="destructive" />
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-3">
          <Money amount={315_000} className="block text-h1" />
          <p className="text-caption text-muted-foreground">11 members owe money</p>
        </CardContent>
      </Card>
    </div>
  );
}

function StatIcon({
  icon: Icon,
  tone = 'brand',
}: {
  icon: React.ComponentType<{ className?: string }>;
  tone?: 'brand' | 'warning' | 'destructive';
}) {
  const tones = {
    brand: 'bg-accent text-accent-foreground',
    warning: 'bg-warning-soft text-warning-soft-foreground',
    destructive: 'bg-destructive-soft text-destructive-soft-foreground',
  };
  return (
    <span className={`grid size-9 place-items-center rounded-xl ${tones[tone]}`}>
      <Icon className="size-4.5" />
    </span>
  );
}

export function PlanCard() {
  return (
    <Card className="bg-brand-900 text-white ring-0 dark:bg-brand-950 dark:ring-1 dark:ring-pop-400/20">
      <CardHeader>
        <div>
          <Badge variant="pop">Most popular</Badge>
        </div>
        <CardAction className="text-caption text-white/70">30 days</CardAction>
      </CardHeader>
      <CardContent className="space-y-2">
        <CardTitle className="text-h3">Monthly Standard</CardTitle>
        <Money amount={30_000} className="block text-h1 text-pop-300" />
        <p className="text-caption text-white/75">Gym floor · cardio · lockers · 214 members</p>
      </CardContent>
      <CardFooter className="border-white/10 bg-white/5">
        <Button variant="pop" className="w-full">
          Assign to member
        </Button>
      </CardFooter>
    </Card>
  );
}

export function MemberSummaryCard() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-3">
          <Avatar className="size-12">
            <AvatarFallback className="bg-pop-200 text-base font-bold text-brand-900">AU</AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <CardTitle className="truncate">Aline Uwase</CardTitle>
            <CardDescription className="truncate tabular-nums">
              GD-00218 · {formatPhone('+250788412903')}
            </CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <MembershipStatusBadge status="EXPIRING_SOON" detail="13 Nov" />
          <PaymentStatusBadge status="PAID" />
        </div>
        <dl className="grid grid-cols-2 gap-3 text-caption">
          <div>
            <dt className="text-muted-foreground">Plan</dt>
            <dd className="font-bold">Monthly Standard</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Balance</dt>
            <dd className="font-bold">
              <Money amount={0} />
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Member since</dt>
            <dd className="font-bold">Feb 2025</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Last visit</dt>
            <dd className="font-bold">Yesterday</dd>
          </div>
        </dl>
      </CardContent>
      <CardFooter className="gap-2">
        <Button className="flex-1">Renew</Button>
        <Button variant="outline" size="icon" aria-label="Call Aline">
          <Phone />
        </Button>
      </CardFooter>
    </Card>
  );
}

export function PriceBreakdownCard() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Price breakdown</CardTitle>
        <CardDescription>Renewal for Eric Niyonzima</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="space-y-2.5 text-body">
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Quarterly Standard</dt>
            <dd>
              <Money amount={80_000} />
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Student discount −10%</dt>
            <dd className="font-semibold text-link">
              − <Money amount={8_000} />
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-muted-foreground">Paid today</dt>
            <dd>
              <Money amount={50_000} />
            </dd>
          </div>
          <Separator className="my-3" />
          <div className="flex items-baseline justify-between gap-4">
            <dt className="text-title">Total</dt>
            <dd>
              <Money amount={72_000} className="text-h3" />
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-caption text-muted-foreground">Still to pay</dt>
            <dd>
              <PaymentStatusBadge status="PARTIAL" detail={<Money amount={22_000} />} />
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  );
}
