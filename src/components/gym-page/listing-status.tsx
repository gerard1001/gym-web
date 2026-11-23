'use client';

import { CircleAlert, CircleCheck, Clock, EyeOff } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { GymListingStatus } from '@/shared';

type Props = {
  /** The owner's switch ("show my gym in the directory"). */
  isListed: boolean;
  listing: GymListingStatus;
  /** "Ask for review again" for a rejected listing that is still switched on. */
  onResubmit?: () => void;
  resubmitting?: boolean;
  /** One line under the switch (settings) instead of a full notice (gym page editor). */
  compact?: boolean;
};

/**
 * Where the gym stands with the public directory, in the owner's words: off, under review, not
 * approved (with GymPin's reason), hidden by GymPin, or live. GymPin approves a gym's first listing.
 */
export function ListingStatusNotice({
  isListed,
  listing: l,
  onResubmit,
  resubmitting,
  compact = false,
}: Props) {
  const t = useTranslations('listingStatus');
  const state = l.hidden
    ? 'hidden'
    : l.review === 'REJECTED'
      ? 'rejected'
      : !isListed
        ? 'off'
        : l.review === 'PENDING'
          ? 'pending'
          : l.live
            ? 'live'
            : null;
  if (!state) return null;

  const title = t(`${state}.title`);
  const body =
    state === 'hidden'
      ? t('hidden.body', { reason: l.hiddenReason ?? '—' })
      : state === 'rejected'
        ? t(isListed ? 'rejected.body' : 'rejected.bodyOff', { reason: l.reason ?? '—' })
        : state === 'pending'
          ? t('pending.body', { date: l.submittedAt ? formatDate(l.submittedAt) : '' })
          : t(`${state}.body`);
  const Icon =
    state === 'live' ? CircleCheck : state === 'pending' ? Clock : state === 'hidden' ? EyeOff : CircleAlert;

  if (compact) {
    return (
      <p
        className={cn(
          'flex items-start gap-2 text-caption',
          state === 'live'
            ? 'text-success-soft-foreground'
            : state === 'off'
              ? 'text-muted-foreground'
              : state === 'hidden'
                ? 'text-destructive-soft-foreground'
                : 'text-warning-soft-foreground',
        )}
      >
        <Icon className="mt-0.5 size-3.5 shrink-0" aria-hidden />
        <span>
          <b className="font-semibold">{title}.</b> {body}
        </span>
      </p>
    );
  }

  return (
    <Alert
      variant={
        state === 'live'
          ? 'success'
          : state === 'off' || state === 'pending'
            ? 'info'
            : state === 'hidden'
              ? 'destructive'
              : 'warning'
      }
    >
      <Icon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{body}</AlertDescription>
      {state === 'rejected' && isListed && onResubmit ? (
        <AlertAction>
          <Button size="sm" variant="outline" loading={resubmitting} onClick={onResubmit}>
            {t('rejected.again')}
          </Button>
        </AlertAction>
      ) : state === 'hidden' ? (
        <AlertAction>
          <Button asChild size="sm" variant="outline">
            <Link href="/contact">{t('hidden.contact')}</Link>
          </Button>
        </AlertAction>
      ) : null}
    </Alert>
  );
}
