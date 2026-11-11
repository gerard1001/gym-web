'use client';

import {
  Ban,
  CalendarCog,
  CalendarPlus,
  MoreHorizontal,
  Pause,
  Play,
  Snowflake,
  Sun,
  Undo2,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { Fragment, useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { type MembershipChange, useChangeMembership } from '@/features/subscriptions/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import type { SubscriptionSummary } from '@/shared';

type Action = MembershipChange['action'];

/** What can be done with one membership, given its state. */
function availableActions(s: SubscriptionSummary, today: string): Action[] {
  if (s.state === 'CANCELLED') return [];
  const freeze = s.currentFreeze;
  const actions: Action[] = ['extend', 'adjust'];
  if (s.status === 'SUSPENDED') actions.push('resume');
  else if (freeze && (freeze.state === 'CURRENT' || freeze.state === 'ACTIVE')) {
    // resume = back today (the backend cancels a freeze that only started today);
    // end freeze = back on a chosen day
    actions.push('resume');
    if (freeze.startDate < today) actions.push('endFreeze');
  } else if (freeze && (freeze.state === 'SCHEDULED' || freeze.state === 'REQUESTED'))
    actions.push('cancelFreeze');
  else if (s.state === 'ACTIVE' || s.state === 'UPCOMING') actions.push('freeze', 'suspend');
  actions.push('cancel');
  return actions;
}

const ICONS: Record<Action, React.ComponentType<{ className?: string }>> = {
  extend: CalendarPlus,
  adjust: CalendarCog,
  freeze: Snowflake,
  endFreeze: Sun,
  cancelFreeze: Undo2,
  suspend: Pause,
  resume: Play,
  cancel: Ban,
};

/** The "…" menu on a membership card, plus the one dialog each action opens. */
export function MembershipActions({
  subscription: s,
  today,
}: {
  subscription: SubscriptionSummary;
  today: string;
}) {
  const t = useTranslations('membership');
  const actions = availableActions(s, today);
  const [action, setAction] = useState<Action | null>(null);
  if (!actions.length) return null;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon-sm" aria-label={t('actions')}>
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {actions.map((a) => {
            const Icon = ICONS[a];
            return (
              <Fragment key={a}>
                {a === 'cancel' ? <DropdownMenuSeparator /> : null}
                <DropdownMenuItem
                  variant={a === 'cancel' ? 'destructive' : 'default'}
                  onSelect={() => setAction(a)}
                >
                  <Icon /> {t(a)}
                </DropdownMenuItem>
              </Fragment>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
      {action ? (
        <ActionDialog
          key={action}
          subscription={s}
          action={action}
          today={today}
          onClose={() => setAction(null)}
        />
      ) : null}
    </>
  );
}

function ActionDialog({
  subscription: s,
  action,
  today,
  onClose,
}: {
  subscription: SubscriptionSummary;
  action: Action;
  today: string;
  onClose: () => void;
}) {
  const t = useTranslations('membership');
  const tc = useTranslations('common');
  const change = useChangeMembership();
  const [days, setDays] = useState('7');
  const [startDate, setStartDate] = useState(action === 'adjust' ? s.startDate : today);
  const [endDate, setEndDate] = useState(action === 'adjust' ? s.endDate : '');
  const [returnDate, setReturnDate] = useState(today);
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const needsReason = ['extend', 'adjust', 'freeze', 'cancelFreeze', 'suspend', 'cancel'].includes(action);
  const freezeId = s.currentFreeze?.id ?? '';

  const build = (): MembershipChange => {
    switch (action) {
      case 'extend':
        return { action, id: s.id, body: { days: Number(days), reason } };
      case 'adjust':
        return { action, id: s.id, body: { startDate, endDate, reason } };
      case 'freeze':
        return { action, id: s.id, body: { startDate, endDate: endDate || null, reason } };
      case 'endFreeze':
        return { action, id: s.id, freezeId, body: { returnDate } };
      case 'cancelFreeze':
        return { action, id: s.id, freezeId, reason };
      case 'suspend':
      case 'cancel':
        return { action, id: s.id, reason };
      case 'resume':
        return { action, id: s.id };
    }
  };

  const submit = () =>
    change.mutate(build(), {
      onSuccess: () => {
        toast.success(t('done'));
        onClose();
      },
      onError: (err) =>
        setErrors(
          isApiError(err)
            ? { ...err.fieldErrors, _: err.fieldErrors._ ?? errorMessage(err) }
            : { _: errorMessage(err) },
        ),
    });

  const dateField = (id: string, label: string, value: string, set: (v: string) => void, hint?: string) => (
    <Field data-invalid={!!errors[id]}>
      <FieldLabel htmlFor={`m-${id}`}>{label}</FieldLabel>
      <Input id={`m-${id}`} type="date" value={value} onChange={(e) => set(e.target.value)} />
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      <FieldError>{errors[id]}</FieldError>
    </Field>
  );

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t(`titles.${action}`, { plan: s.planName })}
      description={t(`bodies.${action}`)}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant={action === 'cancel' ? 'destructive-solid' : 'default'}
            loading={change.isPending}
            disabled={needsReason && reason.trim().length < 3}
            onClick={submit}
          >
            {action === 'cancel' ? t('cancel') : t('confirm')}
          </Button>
        </>
      }
    >
      <FieldGroup>
        {action === 'extend' ? (
          <Field data-invalid={!!errors.days}>
            <FieldLabel htmlFor="m-days">{t('days')}</FieldLabel>
            <Input
              id="m-days"
              type="number"
              inputMode="numeric"
              min={1}
              className="max-w-32"
              value={days}
              onChange={(e) => setDays(e.target.value)}
            />
            <FieldError>{errors.days}</FieldError>
          </Field>
        ) : null}
        {action === 'adjust' ? (
          <div className="grid grid-cols-2 gap-4">
            {dateField('startDate', t('startDate'), startDate, setStartDate)}
            {dateField('endDate', t('endDate'), endDate, setEndDate)}
          </div>
        ) : null}
        {action === 'freeze' ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {dateField('startDate', t('freezeStart'), startDate, setStartDate)}
            {dateField('endDate', t('freezeEnd'), endDate, setEndDate, t('freezeEndHint'))}
          </div>
        ) : null}
        {action === 'endFreeze' ? dateField('returnDate', t('returnDate'), returnDate, setReturnDate) : null}
        {needsReason ? (
          <Field data-invalid={!!errors.reason}>
            <FieldLabel htmlFor="m-reason">{t('reason')}</FieldLabel>
            <Textarea
              id="m-reason"
              rows={2}
              placeholder={t('reasonPlaceholder')}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
            <FieldError>{errors.reason}</FieldError>
          </Field>
        ) : null}
        <FormError message={errors._} />
      </FieldGroup>
    </ResponsiveDialog>
  );
}
