'use client';

import { Check, Inbox, Play, X } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { PayerPhone } from '@/components/payment-claims/claim-item';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useAdminSaasMutations, useAdminSaasPayments } from '@/features/saas-admin/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatDateTime, formatMoney } from '@/lib/format';
import { PAYMENT_METHOD_LABELS, type SaasPendingPayment } from '@/shared';

import { GymsTab } from './gyms-tab';
import { PlansTab } from './plans-tab';
import { SettingsTab } from './settings-tab';

const TABS = ['payments', 'gyms', 'plans', 'settings'] as const;
const RWF = 'RWF';

/** GymPin billing back office: confirm what gyms paid, manage gyms' plans, plans and settings. */
export function AdminBilling() {
  const t = useTranslations('admin');
  const [tab, setTab] = useQueryState('tab', parseAsStringLiteral(TABS).withDefault('payments'));
  const payments = useAdminSaasPayments();
  const { run } = useAdminSaasMutations();

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('title')}
        description={t('subtitle')}
        actions={
          <Button
            variant="outline"
            loading={run.isPending}
            onClick={() => run.mutate(undefined, { onSuccess: () => toast.success(t('ran')) })}
          >
            <Play data-icon="inline-start" /> {t('run')}
          </Button>
        }
      />
      <Tabs
        value={tab}
        onValueChange={(v) => void setTab(v === 'payments' ? null : (v as (typeof TABS)[number]))}
      >
        <TabsList className="flex-wrap">
          {TABS.map((k) => (
            <TabsTrigger key={k} value={k}>
              {t(`tabs.${k}`)}
              {k === 'payments' && payments.data?.length ? (
                <Badge variant="warning">{payments.data.length}</Badge>
              ) : null}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="payments" className="mt-4">
          <PaymentsQueue />
        </TabsContent>
        <TabsContent value="gyms" className="mt-4">
          <GymsTab />
        </TabsContent>
        <TabsContent value="plans" className="mt-4">
          <PlansTab />
        </TabsContent>
        <TabsContent value="settings" className="mt-4">
          <SettingsTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function PaymentsQueue() {
  const t = useTranslations('admin.payments');
  const { data, isPending } = useAdminSaasPayments();
  const { confirmPayment, rejectPayment } = useAdminSaasMutations();
  const [rejecting, setRejecting] = useState<SaasPendingPayment | null>(null);

  if (isPending) return <Skeleton className="h-64 rounded-2xl" />;
  if (!data?.length)
    return (
      <Empty className="rounded-2xl border border-dashed bg-card py-14">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Inbox />
          </EmptyMedia>
          <EmptyTitle>{t('empty')}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );

  return (
    <Card className="py-0">
      <ul className="divide-y">
        {data.map((p) => (
          <li key={p.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1 space-y-1">
              <p className="font-semibold">
                {p.gym.name}{' '}
                <span className="font-mono text-caption text-muted-foreground">{p.invoice.number}</span>
              </p>
              <p className="text-body">
                <span className="font-bold tabular-nums">{formatMoney(p.amount, RWF)}</span>{' '}
                {PAYMENT_METHOD_LABELS[p.method]} ·{' '}
                {t('invoiceDue', { amount: formatMoney(p.invoice.amountDue, RWF) })}
              </p>
              <p className="flex flex-wrap gap-x-3 text-caption text-muted-foreground">
                {p.reference ? <span className="font-mono text-foreground">{p.reference}</span> : null}
                {p.payerPhone ? <PayerPhone phone={p.payerPhone} /> : null}
                <span>{formatDateTime(p.paidAt)}</span>
              </p>
              {p.note ? <p className="text-caption">“{p.note}”</p> : null}
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                variant="pop"
                loading={confirmPayment.isPending && confirmPayment.variables === p.id}
                onClick={() =>
                  confirmPayment.mutate(p.id, {
                    onSuccess: () => toast.success(t('confirmed', { gym: p.gym.name })),
                    onError: (e) => toast.error(errorMessage(e)),
                  })
                }
              >
                <Check data-icon="inline-start" /> {t('confirm')}
              </Button>
              <Button variant="outline" onClick={() => setRejecting(p)}>
                <X data-icon="inline-start" /> {t('reject')}
              </Button>
            </div>
          </li>
        ))}
      </ul>
      {rejecting ? (
        <ReasonDialog
          title={t('rejectTitle', { gym: rejecting.gym.name })}
          action={t('reject')}
          onClose={() => setRejecting(null)}
          run={(reason) => rejectPayment.mutateAsync({ id: rejecting.id, reason })}
        />
      ) : null}
    </Card>
  );
}

/** A reason is required for anything an admin does to a gym's money (it lands in the audit log). */
export function ReasonDialog({
  title,
  description,
  action,
  destructive = true,
  onClose,
  run,
}: {
  title: string;
  description?: string;
  action: string;
  destructive?: boolean;
  onClose: () => void;
  run: (reason: string) => Promise<unknown>;
}) {
  const t = useTranslations('admin');
  const tc = useTranslations('common');
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={title}
      description={description}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            disabled={reason.trim().length < 3}
            loading={busy}
            onClick={async () => {
              setBusy(true);
              setError(null);
              try {
                await run(reason.trim());
                onClose();
              } catch (e) {
                setError(errorMessage(e));
              } finally {
                setBusy(false);
              }
            }}
          >
            {action}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Textarea
          autoFocus
          rows={3}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder={t('reason')}
          aria-label={t('reason')}
        />
        <FormError message={error ?? undefined} />
      </div>
    </ResponsiveDialog>
  );
}
