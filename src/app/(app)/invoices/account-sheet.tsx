'use client';

import { FilePlus2, Pencil } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Money } from '@/components/money';
import { PaymentRecordBadge, SubscriptionStateBadge } from '@/components/status-badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { useCan, useMe } from '@/features/auth/queries';
import { useBillingAccount } from '@/features/billing/queries';
import { formatDate, formatPhone } from '@/lib/format';
import { PAYMENT_METHOD_LABELS } from '@/shared';

import { AccountDialog } from './account-dialog';

export function AccountSheet({
  accountId,
  onClose,
  onNewInvoice,
}: {
  accountId: string | null;
  onClose: () => void;
  onNewInvoice?: (accountId: string) => void;
}) {
  const t = useTranslations('invoices.accounts');
  const ts = useTranslations('invoices.accounts.sheet');
  const canManage = useCan('billing.manage');
  const currency = useMe().data?.tenant?.currency ?? 'RWF';
  const { data: a, isPending } = useBillingAccount(accountId);
  const [editing, setEditing] = useState(false);

  return (
    <Sheet open={!!accountId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {isPending || !a ? (
          <Skeleton className="m-4 h-64" />
        ) : (
          <>
            <SheetHeader>
              <SheetTitle>{a.name}</SheetTitle>
              <SheetDescription>
                {[
                  t(`types.${a.payerType}`),
                  a.contactName,
                  a.contactPhone && formatPhone(a.contactPhone),
                  a.group?.name,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </SheetDescription>
            </SheetHeader>
            <div className="space-y-5 px-4 pb-6">
              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ['due', a.totals.due],
                    ['paid', a.totals.paid],
                    ['owed', a.totals.balance > 0 ? a.totals.balance : 0],
                    ['credit', a.totals.credit],
                  ] as const
                ).map(([k, v]) => (
                  <div key={k} className="rounded-xl bg-muted p-3">
                    <p className="text-caption text-muted-foreground">{ts(k)}</p>
                    <Money amount={v} currency={currency} className="text-title" />
                  </div>
                ))}
              </div>
              {canManage ? (
                <div className="flex flex-wrap gap-2">
                  {onNewInvoice ? (
                    <Button onClick={() => onNewInvoice(a.id)}>
                      <FilePlus2 data-icon="inline-start" /> {ts('newInvoice')}
                    </Button>
                  ) : null}
                  <Button variant="outline" onClick={() => setEditing(true)}>
                    <Pencil data-icon="inline-start" /> {ts('edit')}
                  </Button>
                </div>
              ) : null}
              <Separator />
              <div className="space-y-2">
                <p className="overline">{ts('memberships')}</p>
                <ul className="divide-y rounded-xl border overflow-hidden">
                  {a.subscriptions.slice(0, 30).map((s) => (
                    <li key={s.id} className="flex items-center gap-3 px-3 py-2 text-caption">
                      <Link href={`/members/${s.member.id}`} className="min-w-0 flex-1 hover:underline">
                        <span className="block truncate font-semibold">{s.member.fullName}</span>
                        <span className="text-muted-foreground">
                          {s.planName} · {formatDate(s.startDate)} – {formatDate(s.endDate)}
                        </span>
                      </Link>
                      <SubscriptionStateBadge state={s.state} />
                    </li>
                  ))}
                </ul>
              </div>
              {a.payments.length ? (
                <div className="space-y-2">
                  <p className="overline">{ts('payments')}</p>
                  <ul className="divide-y rounded-xl border overflow-hidden">
                    {a.payments.slice(0, 20).map((p) => (
                      <li key={p.id} className="flex items-center gap-3 px-3 py-2 text-caption">
                        <span className="flex-1">
                          <span className="font-semibold">{p.receiptNumber}</span> ·{' '}
                          {PAYMENT_METHOD_LABELS[p.method]} · {formatDate(p.paidAt)}
                        </span>
                        <Money amount={p.amount} currency={currency} className="font-bold" />
                        {p.status === 'REVERSED' ? <PaymentRecordBadge status={p.status} /> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
            {editing ? <AccountDialog account={a} onClose={() => setEditing(false)} /> : null}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
