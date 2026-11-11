'use client';

import {
  Archive,
  CalendarPlus,
  CreditCard,
  LogOut,
  MessageCircle,
  Search,
  Settings,
  User,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';

import { Money } from '@/components/money';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { MembershipStatusBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import {
  type ChartConfig,
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Field, FieldLabel } from '@/components/ui/field';
import { InputGroup, InputGroupAddon, InputGroupInput, InputGroupText } from '@/components/ui/input-group';
import { Kbd } from '@/components/ui/kbd';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { formatRwf } from '@/lib/format';

import { DEMO_MEMBERS, DEMO_REVENUE } from '../_lib/demo-data';

/* ─── Buttons ─────────────────────────────────────────────────────────────── */

export function LoadingButtonDemo() {
  const [loading, setLoading] = useState(false);
  return (
    <Button
      loading={loading}
      onClick={() => {
        setLoading(true);
        setTimeout(() => setLoading(false), 1500);
      }}
    >
      {loading ? 'Saving…' : 'Click to save'}
    </Button>
  );
}

export function IconButtonsDemo() {
  const items = [
    { icon: UserPlus, label: 'Add member', variant: 'pop' as const },
    { icon: Wallet, label: 'Record payment', variant: 'default' as const },
    { icon: MessageCircle, label: 'Send WhatsApp', variant: 'outline' as const },
    { icon: Archive, label: 'Archive', variant: 'destructive' as const },
  ];
  return (
    <div className="flex flex-wrap gap-2">
      {items.map(({ icon: Icon, label, variant }) => (
        <Tooltip key={label}>
          <TooltipTrigger asChild>
            <Button variant={variant} size="icon" aria-label={label}>
              <Icon />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{label}</TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

/* ─── Toasts ──────────────────────────────────────────────────────────────── */

export function ToastDemo() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="outline"
        onClick={() =>
          toast.success('Payment recorded', { description: 'Receipt GD-2611-0042 sent in-app.' })
        }
      >
        Success
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.warning('Possible duplicate', {
            description: '+250 788 412 903 already belongs to Eric Niyonzima.',
          })
        }
      >
        Warning
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.error('Couldn’t save', { description: 'The amount is larger than the balance.' })
        }
      >
        Error
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.info('Offline', { description: 'Your form is saved on this device and will sync.' })
        }
      >
        Info
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast('Member archived', {
            description: 'Josiane Mukeshimana',
            action: { label: 'Undo', onClick: () => toast.success('Restored') },
          })
        }
      >
        With undo
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.promise(new Promise((r) => setTimeout(r, 1800)), {
            loading: 'Sending 23 reminders…',
            success: '23 reminders sent',
            error: 'Some reminders failed',
          })
        }
      >
        Promise
      </Button>
    </div>
  );
}

/* ─── Overlays ────────────────────────────────────────────────────────────── */

export function OverlaysDemo() {
  return (
    <div className="flex flex-wrap gap-2">
      <RecordPaymentDialog />
      <ConfirmArchiveDialog />
      <MemberSheet />
      <AccountMenu />
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">Popover</Button>
        </PopoverTrigger>
        <PopoverContent className="w-72 space-y-1">
          <p className="text-title">Grace period</p>
          <p className="text-caption text-muted-foreground">
            Members can still check in for 3 days after their membership ends.
          </p>
        </PopoverContent>
      </Popover>
      <CommandDemo />
    </div>
  );
}

function RecordPaymentDialog() {
  const [open, setOpen] = useState(false);
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={setOpen}
      trigger={<Button>Record payment</Button>}
      title="Record payment"
      description="Aline Uwase · Monthly Standard · balance RWF 30,000"
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">Cancel</Button>
          </ResponsiveDialogClose>
          <Button
            onClick={() => {
              setOpen(false);
              toast.success('Payment recorded', { description: 'RWF 30,000 · MTN MoMo' });
            }}
          >
            Save payment
          </Button>
        </>
      }
    >
      <Field>
        <FieldLabel htmlFor="dlg-amount">Amount</FieldLabel>
        <InputGroup>
          <InputGroupAddon>
            <InputGroupText className="font-semibold text-link">RWF</InputGroupText>
          </InputGroupAddon>
          <InputGroupInput
            id="dlg-amount"
            defaultValue="30,000"
            inputMode="numeric"
            className="font-semibold"
          />
        </InputGroup>
      </Field>
      <p className="mt-2 text-caption text-muted-foreground">
        Bottom sheet on phones, dialog on larger screens.
      </p>
    </ResponsiveDialog>
  );
}

function ConfirmArchiveDialog() {
  return (
    <ResponsiveDialog
      trigger={<Button variant="destructive">Archive member</Button>}
      title="Archive Josiane Mukeshimana?"
      description="She'll be hidden from lists and can't check in. Her history is kept and you can restore her any time."
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">Keep member</Button>
          </ResponsiveDialogClose>
          <ResponsiveDialogClose>
            <Button
              variant="destructive-solid"
              onClick={() => toast('Member archived', { description: 'Josiane Mukeshimana' })}
            >
              Archive
            </Button>
          </ResponsiveDialogClose>
        </>
      }
    />
  );
}

function MemberSheet() {
  const m = DEMO_MEMBERS[0]!;
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline">Side sheet</Button>
      </SheetTrigger>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{m.name}</SheetTitle>
          <SheetDescription>
            {m.id} · {m.plan}
          </SheetDescription>
        </SheetHeader>
        <div className="space-y-4 px-4">
          <MembershipStatusBadge status={m.status} />
          <dl className="grid grid-cols-2 gap-3 text-caption">
            <dt className="text-muted-foreground">Balance</dt>
            <dd className="text-right font-bold">
              <Money amount={m.balance} />
            </dd>
            <dt className="text-muted-foreground">Ends</dt>
            <dd className="text-right font-bold">{m.endsOn}</dd>
          </dl>
          <p className="text-caption text-muted-foreground">
            Quick look without leaving the list, e.g. from the members table.
          </p>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function AccountMenu() {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline">Dropdown menu</Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="start">
        <DropdownMenuLabel>Divine Mukamana · Receptionist</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem>
          <User /> Profile
        </DropdownMenuItem>
        <DropdownMenuItem>
          <Settings /> Settings <DropdownMenuShortcut>⌘,</DropdownMenuShortcut>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive">
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** ⌘K / Ctrl+K: find a member from anywhere. The front desk's fastest path. */
function CommandDemo() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <>
      <Button variant="outline" onClick={() => setOpen(true)} className="gap-3 text-muted-foreground">
        <Search /> Find member
        <span className="flex gap-0.5">
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </span>
      </Button>
      <CommandDialog
        open={open}
        onOpenChange={setOpen}
        title="Find member"
        description="Search by name, phone or ID"
      >
        <Command>
          <CommandInput placeholder="Name, phone or member ID…" />
          <CommandList>
            <CommandEmpty>No member found.</CommandEmpty>
            <CommandGroup heading="Members">
              {DEMO_MEMBERS.slice(0, 6).map((m) => (
                <CommandItem
                  key={m.id}
                  value={`${m.name} ${m.phone} ${m.id}`}
                  onSelect={() => setOpen(false)}
                >
                  <User />
                  <span className="flex-1">{m.name}</span>
                  <span className="text-caption text-muted-foreground tabular-nums">{m.id}</span>
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandSeparator />
            <CommandGroup heading="Actions">
              <CommandItem onSelect={() => setOpen(false)}>
                <UserPlus /> Add member
              </CommandItem>
              <CommandItem onSelect={() => setOpen(false)}>
                <CreditCard /> Record payment
              </CommandItem>
              <CommandItem onSelect={() => setOpen(false)}>
                <CalendarPlus /> Renew membership
              </CommandItem>
            </CommandGroup>
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}

/* ─── Chart ───────────────────────────────────────────────────────────────── */

const chartConfig = {
  renewals: { label: 'Renewals', color: 'var(--chart-1)' },
  newMembers: { label: 'New members', color: 'var(--chart-2)' },
} satisfies ChartConfig;

export function RevenueChart() {
  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-72 w-full">
      <BarChart data={DEMO_REVENUE} margin={{ left: 4, right: 4 }}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis
          tickLine={false}
          axisLine={false}
          width={48}
          tickFormatter={(v: number) => `${Math.round(v / 1_000_000)}M`}
        />
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              formatter={(value, name) => <TooltipRow name={String(name)} value={Number(value)} />}
            />
          }
        />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="renewals" stackId="a" fill="var(--color-renewals)" radius={[0, 0, 4, 4]} />
        <Bar dataKey="newMembers" stackId="a" fill="var(--color-newMembers)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}

function TooltipRow({ name, value }: { name: string; value: number }) {
  const label = chartConfig[name as keyof typeof chartConfig]?.label ?? name;
  return (
    <div className="flex w-full items-center justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-bold tabular-nums">{formatRwf(value)}</span>
    </div>
  );
}
