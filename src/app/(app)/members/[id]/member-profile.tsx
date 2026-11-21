'use client';

import { format } from 'date-fns';
import {
  Archive,
  ArchiveRestore,
  ArrowLeft,
  CalendarCheck,
  Camera,
  CreditCard,
  Layers,
  Link2,
  ListTodo,
  Mail,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Phone,
  Plus,
  QrCode,
  TriangleAlert,
  UserRoundX,
} from 'lucide-react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import { toast } from 'sonner';

import { AttendanceLog } from '@/components/attendance-log';
import { MemberAvatar } from '@/components/member-avatar';
import { SendMessageDialog } from '@/components/send-message-dialog';
import { Money } from '@/components/money';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import {
  MembershipStatusBadge,
  PaymentRecordBadge,
  PaymentStatusBadge,
  SubscriptionStateBadge,
} from '@/components/status-badge';
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useCan, useMe } from '@/features/auth/queries';
import {
  useArchiveMember,
  useMember,
  useRestoreMember,
  useUploadMemberPhoto,
} from '@/features/members/queries';
import { errorMessage } from '@/lib/api/errors';
import { daysLeftLabel, formatDate, formatDateTime, formatPhone } from '@/lib/format';
import { membershipActionKey } from '@/lib/membership-action';
import { cn } from '@/lib/utils';
import { LANGUAGE_NAMES, type MemberDetail, PAYMENT_METHOD_LABELS, addDays, todayInTimezone } from '@/shared';
import { useHasFeature, useCanAct } from '@/features/saas/queries';
import { HelpTip } from '@/components/help-tip';

import { MemberCalendar } from './member-calendar';
import { MemberClasses } from './member-classes';
import { MemberMessages } from './member-messages';
import { MemberNotes } from './member-notes';
import { TaskDialog } from '../../tasks/task-dialog';
import { MemberLinkDialog } from './member-link-dialog';
import { MemberQrDialog } from './member-qr-dialog';
import { MembershipActions } from './membership-actions';
import { MergeDialog } from './merge-dialog';
import { PaymentWaitingBanner } from './payment-waiting';
import { RecordPaymentDialog } from './record-payment-dialog';

export function MemberProfile() {
  const t = useTranslations('member');
  const { id } = useParams<{ id: string }>();
  const { data: member, isPending, isError, error } = useMember(id);

  if (isPending) return <ProfileSkeleton />;
  if (isError || !member) {
    return (
      <Empty className="py-20">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UserRoundX />
          </EmptyMedia>
          <EmptyTitle>{t('notFound')}</EmptyTitle>
          <EmptyDescription>{errorMessage(error)}</EmptyDescription>
        </EmptyHeader>
        <Button asChild variant="outline">
          <Link href="/members">{t('back')}</Link>
        </Button>
      </Empty>
    );
  }
  return <Profile member={member} />;
}

function Profile({ member }: { member: MemberDetail }) {
  const tc = useTranslations('common');
  const t = useTranslations('member');
  const tf = useTranslations('memberForm');
  const th = useTranslations('help');
  const restore = useRestoreMember(member.id);
  const canEdit = useCanAct('members', 'members.edit');
  const canArchive = useCan('members.archive');
  const canSell = useCanAct('sales', 'subscriptions.manage');
  const canPay = useCanAct('payments', 'payments.record');
  const canMerge = useCan('members.merge');
  const canMessage = useCanAct('messaging', 'messages.send');
  const hasMemberPage = useHasFeature('member_page');
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const currency = member.subscriptions[0]?.currency ?? 'RWF';
  const { membership } = member;
  const { data: me } = useMe();
  const timezone = me?.tenant?.timezone ?? 'Africa/Kigali';
  const today = todayInTimezone(timezone);

  return (
    <div className="space-y-6">
      <Button asChild variant="ghost" size="sm" className="-ml-2">
        <Link href="/members">
          <ArrowLeft data-icon="inline-start" /> {t('back')}
        </Link>
      </Button>

      {member.archivedAt ? (
        <Alert variant="neutral">
          <Archive />
          <AlertTitle>
            {t('archivedBanner', {
              date: formatDate(member.archivedAt),
              reason: member.archivedReason ?? 'none',
            })}
          </AlertTitle>
          {canArchive ? (
            <AlertAction>
              <Button
                size="sm"
                variant="outline"
                loading={restore.isPending}
                onClick={() =>
                  restore.mutate(undefined, {
                    onSuccess: () => toast.success(t('restored', { name: member.fullName })),
                    onError: (err) => toast.error(errorMessage(err)),
                  })
                }
              >
                <ArchiveRestore data-icon="inline-start" /> {t('archivedRestore')}
              </Button>
            </AlertAction>
          ) : null}
        </Alert>
      ) : null}

      <PaymentWaitingBanner member={member} currency={currency} timezone={timezone} />

      {/* header: who they are, then the actions as their own row (eight buttons never squeeze the
          name, on tablets included) */}
      <div className="space-y-4">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
          <PhotoButton member={member} editable={canEdit && !member.archivedAt} />
          <div className="min-w-0 flex-1 space-y-2">
            <h1 className="text-h1 break-words">{member.fullName}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-body text-muted-foreground">
              <span className="tabular-nums">{member.memberNumber}</span>
              <a
                href={`tel:${member.phone}`}
                className="inline-flex items-center gap-1.5 whitespace-nowrap tabular-nums hover:text-link"
              >
                <Phone className="size-3.5" /> {formatPhone(member.phone)}
              </a>
              {member.email ? (
                <a
                  href={`mailto:${member.email}`}
                  className="inline-flex items-center gap-1.5 hover:text-link"
                >
                  <Mail className="size-3.5" /> {member.email}
                </a>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              <MembershipStatusBadge
                status={membership.status}
                detail={membership.daysLeft !== null ? daysLeftLabel(membership.daysLeft) : undefined}
              />
              {member.balance > 0 ? (
                <Badge variant="destructive">
                  {t('owes')} <Money amount={member.balance} currency={currency} />
                </Badge>
              ) : null}
            </div>
            <p className="flex items-center gap-1.5 text-caption text-muted-foreground">
              <CalendarCheck className="size-3.5" />
              {member.lastVisitAt
                ? t('lastVisit', { date: formatDateTime(member.lastVisitAt, timezone) })
                : t('noVisits')}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canSell && !member.archivedAt ? (
            <Button asChild variant="pop">
              <Link href={`/members/${member.id}/sell`}>
                <Plus data-icon="inline-start" /> {tc(membershipActionKey(member.membership.status))}
              </Link>
            </Button>
          ) : null}
          {canPay && !member.archivedAt ? (
            <RecordPaymentDialog
              member={member}
              trigger={
                <Button variant={member.balance > 0 ? 'default' : 'outline'}>
                  <CreditCard data-icon="inline-start" /> {t('recordPayment')}
                </Button>
              }
            />
          ) : null}
          {canEdit && !member.archivedAt ? (
            <Button asChild variant="outline">
              <Link href={`/members/${member.id}/edit`}>
                <Pencil data-icon="inline-start" /> {t('edit')}
              </Link>
            </Button>
          ) : null}
          {canMessage && !member.archivedAt ? (
            <SendMessageDialog
              member={member}
              trigger={
                <Button variant="outline">
                  <MessageCircle data-icon="inline-start" /> {t('message')}
                </Button>
              }
            />
          ) : null}
          {(canMessage || canEdit) && hasMemberPage && !member.archivedAt ? (
            <MemberLinkDialog
              member={member}
              trigger={
                <Button variant="outline" size="icon" aria-label={t('pageLink.button')}>
                  <Link2 />
                </Button>
              }
            />
          ) : null}
          <MemberQrDialog
            member={member}
            trigger={
              <Button variant="outline" size="icon" aria-label={t('qr.button')}>
                <QrCode />
              </Button>
            }
          />
          <Button variant="outline" size="icon" aria-label={t('addTask')} onClick={() => setTaskOpen(true)}>
            <ListTodo />
          </Button>
          {canArchive && !member.archivedAt ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="icon" aria-label={t('more')}>
                  <MoreHorizontal />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem variant="destructive" onSelect={() => setArchiveOpen(true)}>
                  <Archive /> {t('archive')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </div>
      </div>

      {member.possibleDuplicates.length ? (
        <Alert variant="warning">
          <TriangleAlert />
          <AlertTitle>{t('duplicatesTitle')}</AlertTitle>
          <AlertDescription>
            {t('duplicatesBody')}{' '}
            {member.possibleDuplicates.map((d, i) => (
              <span key={d.id}>
                {i > 0 ? ', ' : null}
                <Link href={`/members/${d.id}`} className="font-bold underline">
                  {d.fullName}
                </Link>
                {d.archivedAt ? ` (${tf('duplicateArchived')})` : null}
                {canMerge ? <MergeDialog keep={member} duplicate={d} /> : null}
              </span>
            ))}
          </AlertDescription>
        </Alert>
      ) : null}

      {/* key figures */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={t('stats.validUntil')} value={formatDate(membership.validUntil)} />
        <Stat label={t('stats.plan')} value={membership.currentPlan ?? t('noPlan')} />
        <Stat
          label={t('stats.balance')}
          value={<Money amount={Math.max(member.balance, 0)} currency={currency} />}
          tone={member.balance > 0 ? 'destructive' : undefined}
        />
        <Stat
          label={t('stats.credit')}
          value={<Money amount={member.credit} currency={currency} />}
          help={th('payments.credit')}
        />
      </div>

      <Tabs defaultValue="memberships">
        {/* six tabs: scroll sideways on phones rather than squash */}
        <TabsList>
          <TabsTrigger value="memberships">{t('tabs.memberships')}</TabsTrigger>
          <TabsTrigger value="calendar">{t('tabs.calendar')}</TabsTrigger>
          <TabsTrigger value="payments">{t('tabs.payments')}</TabsTrigger>
          <TabsTrigger value="visits">{t('tabs.visits')}</TabsTrigger>
          <TabsTrigger value="classes">{t('tabs.classes')}</TabsTrigger>
          <TabsTrigger value="messages">{t('tabs.messages')}</TabsTrigger>
          <TabsTrigger value="notes">
            {t('tabs.notes')}
            {member.notesCount ? (
              <span className="text-muted-foreground tabular-nums">{member.notesCount}</span>
            ) : null}
          </TabsTrigger>
          <TabsTrigger value="details">{t('tabs.details')}</TabsTrigger>
        </TabsList>
        <TabsContent value="memberships" className="pt-4">
          <Memberships member={member} />
        </TabsContent>
        <TabsContent value="calendar" className="pt-4">
          <MemberCalendar memberId={member.id} today={today} currency={currency} timeZone={timezone} />
        </TabsContent>
        <TabsContent value="payments" className="pt-4">
          <Payments member={member} />
        </TabsContent>
        <TabsContent value="visits" className="pt-4">
          <AttendanceLog
            title={t('visitsTitle')}
            showDay
            showMember={false}
            query={{ memberId: member.id, from: addDays(today, -89), to: today, pageSize: 100 }}
          />
        </TabsContent>
        <TabsContent value="classes" className="pt-4">
          <MemberClasses memberId={member.id} />
        </TabsContent>
        <TabsContent value="messages" className="pt-4">
          <MemberMessages memberId={member.id} />
        </TabsContent>
        <TabsContent value="notes" className="pt-4">
          <MemberNotes memberId={member.id} />
        </TabsContent>
        <TabsContent value="details" className="pt-4">
          <Details member={member} />
        </TabsContent>
      </Tabs>

      <ArchiveDialog member={member} open={archiveOpen} onOpenChange={setArchiveOpen} />
      {taskOpen ? (
        <TaskDialog
          preset={{ member: { id: member.id, fullName: member.fullName, memberNumber: member.memberNumber } }}
          onClose={() => setTaskOpen(false)}
        />
      ) : null}
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
  help,
}: {
  label: string;
  value: React.ReactNode;
  tone?: 'destructive';
  help?: string;
}) {
  return (
    <div className="rounded-2xl bg-card p-4 ring-1 ring-foreground/8">
      <p className="flex items-center gap-1 text-caption text-muted-foreground">
        {label}
        {help ? <HelpTip>{help}</HelpTip> : null}
      </p>
      <p
        className={cn(
          'mt-1 truncate text-title',
          tone === 'destructive' && 'text-destructive-soft-foreground',
        )}
      >
        {value}
      </p>
    </div>
  );
}

function PhotoButton({ member, editable }: { member: MemberDetail; editable: boolean }) {
  const t = useTranslations('member');
  const upload = useUploadMemberPhoto(member.id);
  const input = useRef<HTMLInputElement>(null);
  const avatar = (
    <MemberAvatar name={member.fullName} photoUrl={member.photoUrl} className="size-20 text-xl" />
  );
  if (!editable) return avatar;
  return (
    <div className="relative w-fit">
      {avatar}
      <Button
        type="button"
        size="icon-sm"
        variant="secondary"
        className="absolute -right-1 -bottom-1 rounded-full shadow-md"
        aria-label={t('photo')}
        loading={upload.isPending}
        onClick={() => input.current?.click()}
      >
        {upload.isPending ? null : <Camera />}
      </Button>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        capture="user"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          e.target.value = '';
          if (!file) return;
          upload.mutate(file, {
            onSuccess: () => toast.success(t('photoUpdated')),
            onError: (err) => toast.error(errorMessage(err)),
          });
        }}
      />
    </div>
  );
}

function Memberships({ member }: { member: MemberDetail }) {
  const tc = useTranslations('common');
  const t = useTranslations('member');
  const tm = useTranslations('membership');
  const canSell = useCanAct('sales', 'subscriptions.manage');
  const canAdjust = useCan('subscriptions.adjust');
  const today = todayInTimezone(useMe().data?.tenant?.timezone ?? 'Africa/Kigali');
  if (!member.subscriptions.length) {
    return (
      <Empty className="rounded-2xl border border-dashed bg-card py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Plus />
          </EmptyMedia>
          <EmptyTitle>{t('membershipsEmpty')}</EmptyTitle>
          <EmptyDescription>{t('membershipsEmptyBody')}</EmptyDescription>
        </EmptyHeader>
        {canSell && !member.archivedAt ? (
          <Button asChild variant="pop">
            <Link href={`/members/${member.id}/sell`}>
              <Plus data-icon="inline-start" /> {tc(membershipActionKey(member.membership.status))}
            </Link>
          </Button>
        ) : null}
      </Empty>
    );
  }
  return (
    <ul className="space-y-3">
      {member.subscriptions.map((s) => (
        <li key={s.id}>
          <Card size="sm">
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{s.planName}</span>
                  {s.priceOptionName ? (
                    <span className="text-caption text-muted-foreground">· {s.priceOptionName}</span>
                  ) : null}
                </p>
                <p className="text-caption text-muted-foreground tabular-nums">
                  {formatDate(s.startDate)} – {formatDate(s.endDate)}
                  {s.visitLimit
                    ? ` · ${t('subscription.visits', { used: s.visitsUsed, limit: s.visitLimit })}`
                    : null}
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <SubscriptionStateBadge state={s.state} />
                  {s.state !== 'CANCELLED' ? <PaymentStatusBadge status={s.paymentStatus} /> : null}
                  {s.isStacked ? (
                    <Badge variant="outline" title={s.stackReason ?? undefined}>
                      <Layers data-icon="inline-start" /> {t('stacked')}
                    </Badge>
                  ) : null}
                </div>
                <FreezeNote subscription={s} />
                {s.suspendedAt ? (
                  <p className="text-caption text-muted-foreground">
                    {tm('suspendedSince', {
                      date: formatDate(s.suspendedAt),
                      reason: s.suspendedReason ?? '',
                    })}
                  </p>
                ) : null}
              </div>
              {canAdjust && !member.archivedAt ? (
                <div className="order-first self-end sm:order-last sm:self-center">
                  <MembershipActions subscription={s} today={today} />
                </div>
              ) : null}
              <dl className="grid grid-cols-3 gap-4 text-caption sm:text-right">
                <div>
                  <dt className="text-muted-foreground">{t('subscription.price')}</dt>
                  <dd className="font-bold">
                    <Money amount={s.price} currency={s.currency} />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t('subscription.paid')}</dt>
                  <dd className="font-bold">
                    <Money amount={s.amountPaid} currency={s.currency} />
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">{t('subscription.due')}</dt>
                  <dd className={cn('font-bold', s.balance > 0 && 'text-destructive-soft-foreground')}>
                    <Money amount={Math.max(s.balance, 0)} currency={s.currency} />
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </li>
      ))}
    </ul>
  );
}

function FreezeNote({ subscription: s }: { subscription: MemberDetail['subscriptions'][number] }) {
  const tm = useTranslations('membership');
  const f = s.currentFreeze;
  if (!f) return null;
  const text =
    f.state === 'SCHEDULED' || f.state === 'REQUESTED'
      ? tm('freezeScheduled', { date: formatDate(f.startDate) })
      : f.endDate
        ? tm('frozenUntil', { date: formatDate(f.endDate) })
        : tm('frozenOpen', { date: formatDate(f.startDate) });
  return <p className="text-caption font-semibold text-info-soft-foreground">{text}</p>;
}

function Payments({ member }: { member: MemberDetail }) {
  const t = useTranslations('member');
  if (!member.payments.length) {
    return (
      <Empty className="rounded-2xl border border-dashed bg-card py-12">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <CreditCard />
          </EmptyMedia>
          <EmptyTitle>{t('paymentsEmpty')}</EmptyTitle>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <Card className="py-0">
      <ul className="divide-y">
        {member.payments.map((p) => (
          <li key={p.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 space-y-0.5">
              <p className="flex flex-wrap items-center gap-2">
                <span className={cn('font-bold tabular-nums', p.status === 'REVERSED' && 'line-through')}>
                  <Money amount={p.amount} currency={p.currency} />
                </span>
                <span className="text-caption text-muted-foreground">
                  {PAYMENT_METHOD_LABELS[p.method]}
                  {p.reference ? ` · ${t('payment.reference')} ${p.reference}` : null}
                </span>
              </p>
              <p className="text-caption text-muted-foreground">
                {t('payment.receipt')} {p.receiptNumber} · {formatDateTime(p.paidAt)}
                {p.recordedBy ? ` · ${t('payment.recordedBy', { name: p.recordedBy })}` : null}
              </p>
              {p.allocations.length ? (
                <p className="text-caption">
                  {t('payment.allocatedTo', { plans: p.allocations.map((a) => a.planName).join(', ') })}
                </p>
              ) : null}
              {p.unallocated > 0 ? (
                <p className="text-caption text-link">
                  {t('payment.credit')} <Money amount={p.unallocated} currency={p.currency} />
                </p>
              ) : null}
            </div>
            <PaymentRecordBadge status={p.status} />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function Details({ member }: { member: MemberDetail }) {
  const t = useTranslations('member');
  const tf = useTranslations('memberForm');
  const rows: [string, React.ReactNode][] = [
    [t('details.phone'), formatPhone(member.phone)],
    [t('details.email'), member.email],
    [t('details.gender'), member.gender ? tf(`genders.${member.gender}`) : null],
    [t('details.dateOfBirth'), member.dateOfBirth ? formatDate(member.dateOfBirth) : null],
    [t('details.address'), member.address],
    [
      t('details.emergency'),
      member.emergencyContactName || member.emergencyContactPhone
        ? [
            member.emergencyContactName,
            member.emergencyContactPhone && formatPhone(member.emergencyContactPhone),
          ]
            .filter(Boolean)
            .join(' · ')
        : null,
    ],
    [t('details.language'), member.language ? LANGUAGE_NAMES[member.language] : tf('languageDefault')],
    [t('details.registered'), formatDate(member.registrationDate)],
    [t('details.source'), t(`sources.${member.registrationSource}`)],
    [t('details.branch'), member.branch?.name],
    [t('details.groups'), member.groups.map((g) => g.name).join(', ') || null],
  ];
  return (
    <Card>
      <CardContent className="space-y-6">
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {rows.map(([label, value]) => (
            <div key={label}>
              <dt className="text-caption text-muted-foreground">{label}</dt>
              <dd className="font-semibold">{value || '—'}</dd>
            </div>
          ))}
        </dl>
        {member.notes ? (
          <div className="rounded-xl bg-muted p-4">
            <p className="text-caption font-bold text-muted-foreground">{t('details.notes')}</p>
            <p className="text-body whitespace-pre-wrap">{member.notes}</p>
          </div>
        ) : null}
        <p className="text-caption text-muted-foreground">
          {t('since', { date: format(new Date(member.createdAt), 'MMM yyyy') })}
        </p>
      </CardContent>
    </Card>
  );
}

function ArchiveDialog({
  member,
  open,
  onOpenChange,
}: {
  member: MemberDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const t = useTranslations('member');
  const archive = useArchiveMember(member.id);
  const [reason, setReason] = useState('');
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('archiveTitle', { name: member.fullName })}
      description={t('archiveBody')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{t('keep')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant="destructive-solid"
            loading={archive.isPending}
            onClick={() =>
              archive.mutate(reason.trim() || null, {
                onSuccess: () => {
                  toast.success(t('archived', { name: member.fullName }));
                  onOpenChange(false);
                },
                onError: (err) => toast.error(errorMessage(err)),
              })
            }
          >
            {t('archiveConfirm')}
          </Button>
        </>
      }
    >
      <Field>
        <FieldLabel htmlFor="archive-reason">{t('archiveReason')}</FieldLabel>
        <Input id="archive-reason" value={reason} onChange={(e) => setReason(e.target.value)} />
        <FieldDescription>{t('archiveReasonHint')}</FieldDescription>
      </Field>
    </ResponsiveDialog>
  );
}

function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <Skeleton className="h-8 w-28" />
      <div className="flex items-center gap-5">
        <Skeleton className="size-20 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}
