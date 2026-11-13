'use client';

import { Clock } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { ClaimItem } from '@/components/payment-claims/claim-item';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { usePaymentClaims } from '@/features/claims/queries';
import { formatMoney } from '@/lib/format';
import type { MemberDetail } from '@/shared';

/**
 * "I paid" claims from the member's page that staff haven't checked yet. A renewal claim creates
 * nothing until it's confirmed, so without this the profile can look paid-up (or unpaid) and the
 * desk could charge twice.
 */
export function PaymentWaitingBanner({
  member,
  currency,
  timezone,
}: {
  member: MemberDetail;
  currency: string;
  timezone: string;
}) {
  const t = useTranslations('member.paymentWaiting');
  const waiting = member.paymentWaiting;
  const { data } = usePaymentClaims({ memberId: member.id, status: 'PENDING' }, !!waiting);
  if (!waiting) return null;
  const byId = new Map((data?.items ?? []).map((c) => [c.id, c]));
  return (
    <Alert variant="warning" id="payment-waiting">
      <Clock />
      <AlertTitle>
        {t('title', { count: waiting.count, amount: formatMoney(waiting.amount, currency) })}
      </AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{t('body')}</p>
        {data ? (
          <ul className="divide-y overflow-hidden rounded-xl bg-card text-foreground">
            {data.items.map((c) => (
              <ClaimItem
                key={c.id}
                claim={c}
                currency={currency}
                timezone={timezone}
                byId={byId}
                showMember={false}
                className="p-3"
              />
            ))}
          </ul>
        ) : (
          <Skeleton className="h-20 rounded-xl" />
        )}
      </AlertDescription>
    </Alert>
  );
}

/** In Sell membership / Record payment: don't block, but say the member may already have paid. */
export function PaymentWaitingWarning({
  member,
  currency,
  linkToProfile = false,
}: {
  member: Pick<MemberDetail, 'id' | 'paymentWaiting'>;
  currency: string;
  linkToProfile?: boolean;
}) {
  const t = useTranslations('member.paymentWaiting');
  const waiting = member.paymentWaiting;
  if (!waiting) return null;
  return (
    <Alert variant="warning">
      <Clock />
      <AlertDescription>
        {t('warning', { count: waiting.count, amount: formatMoney(waiting.amount, currency) })}{' '}
        {linkToProfile ? (
          <Link href={`/members/${member.id}#payment-waiting`} className="font-semibold underline">
            {t('review')}
          </Link>
        ) : null}
      </AlertDescription>
    </Alert>
  );
}
