'use client';

import {
  Archive,
  CalendarClock,
  CircleCheck,
  CirclePause,
  LifeBuoy,
  MoreHorizontal,
  RotateCcw,
  Search,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useTranslations } from 'next-intl';
import { parseAsStringLiteral, useQueryState } from 'nuqs';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { PageHeader } from '@/components/page-header';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Empty, EmptyHeader, EmptyTitle } from '@/components/ui/empty';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import {
  type AdminGymFilter,
  type AdminGymRow,
  useAdminGyms,
  useGymLifecycleMutations,
} from '@/features/gym-lifecycle/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';
import { EnterGymDialog } from '../_components/enter-gym-dialog';
import { formatDate, formatDateTime } from '@/lib/format';

const FILTERS = ['all', 'ACTIVE', 'SUSPENDED', 'DEACTIVATED', 'planned', 'deleting', 'deleted'] as const;
const MAX_NOTICE_DAYS = 90;
const DAY = 86_400_000;

type Stop = 'SUSPENDED' | 'DEACTIVATED';
type Dialog =
  | { kind: 'status'; gym: AdminGymRow; status: Stop | 'ACTIVE' }
  | { kind: 'cancelPlanned'; gym: AdminGymRow }
  | { kind: 'delete'; gym: AdminGymRow }
  | { kind: 'cancelDelete'; gym: AdminGymRow }
  | { kind: 'enter'; gym: AdminGymRow };

const daysUntil = (iso: string) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / DAY));

/** GymPin admins: stop (suspend), archive, restore and delete gyms. */
export function GymLifecycle() {
  const t = useTranslations('admin.lifecycle');
  const [filter, setFilter] = useQueryState('status', parseAsStringLiteral(FILTERS).withDefault('all'));
  const [q, setQ] = useState('');
  const { data, isPending } = useAdminGyms(filter as AdminGymFilter);
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const needle = q.trim().toLowerCase();
  const rows = (data ?? []).filter(
    (g) =>
      !needle ||
      g.name.toLowerCase().includes(needle) ||
      g.owner?.email.toLowerCase().includes(needle) ||
      g.email?.toLowerCase().includes(needle),
  );

  return (
    <div className="space-y-6">
      <PageHeader title={t('title')} description={t('subtitle')} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <InputGroup className="sm:max-w-xs">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('search')}
            aria-label={t('search')}
          />
        </InputGroup>
        <ToggleGroup
          type="single"
          variant="outline"
          className="flex-wrap"
          value={filter}
          onValueChange={(v) => v && void setFilter(v === 'all' ? null : (v as (typeof FILTERS)[number]))}
        >
          {FILTERS.map((f) => (
            <ToggleGroupItem key={f} value={f} className="px-3">
              {t(`filters.${f}`)}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </div>

      {isPending ? (
        <Skeleton className="h-64 rounded-2xl" />
      ) : !rows.length ? (
        <Empty className="rounded-2xl border">
          <EmptyHeader>
            <EmptyTitle>{t('empty')}</EmptyTitle>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          {/* phones: one card per gym */}
          <ul className="space-y-2 md:hidden">
            {rows.map((g) => (
              <li key={g.id}>
                <Card className="gap-3 p-4">
                  <div className="flex items-start gap-2">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{g.name}</p>
                      {!g.deletedAt ? (
                        <p className="truncate text-caption text-muted-foreground">
                          {g.owner ? `${g.owner.fullName} · ${g.owner.email}` : (g.email ?? '—')}
                        </p>
                      ) : null}
                    </div>
                    <RowMenu gym={g} open={setDialog} />
                  </div>
                  <GymState gym={g} />
                  {!g.deletedAt ? (
                    <p className="text-caption text-muted-foreground">
                      {t('cardCounts', { members: g.counts.members, staff: g.counts.staff })} ·{' '}
                      {t('joined', { date: formatDate(g.createdAt) })}
                    </p>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
          <Card className="hidden overflow-x-auto py-0 md:block">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="px-4">{t('gym')}</TableHead>
                  <TableHead>{t('state')}</TableHead>
                  <TableHead className="text-right">{t('members')}</TableHead>
                  <TableHead className="text-right">{t('staff')}</TableHead>
                  <TableHead>{t('created')}</TableHead>
                  <TableHead className="w-12 px-4" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((g) => (
                  <TableRow key={g.id}>
                    <TableCell className="px-4">
                      <p className="font-semibold">{g.name}</p>
                      {!g.deletedAt ? (
                        <p className="text-caption text-muted-foreground">
                          {g.owner ? `${g.owner.fullName} · ${g.owner.email}` : (g.email ?? '—')}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell className="max-w-sm whitespace-normal">
                      <GymState gym={g} />
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {g.deletedAt ? '—' : g.counts.members}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {g.deletedAt ? '—' : g.counts.staff}
                    </TableCell>
                    <TableCell className="text-caption text-muted-foreground">
                      {formatDate(g.createdAt)}
                    </TableCell>
                    <TableCell className="px-4">
                      <RowMenu gym={g} open={setDialog} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </>
      )}

      {dialog?.kind === 'status' ? (
        <StatusDialog gym={dialog.gym} status={dialog.status} onClose={() => setDialog(null)} />
      ) : null}
      {dialog?.kind === 'delete' ? <DeleteDialog gym={dialog.gym} onClose={() => setDialog(null)} /> : null}
      {dialog?.kind === 'enter' ? <EnterGymDialog gym={dialog.gym} onClose={() => setDialog(null)} /> : null}
      {dialog?.kind === 'cancelPlanned' || dialog?.kind === 'cancelDelete' ? (
        <CancelDialog kind={dialog.kind} gym={dialog.gym} onClose={() => setDialog(null)} />
      ) : null}
    </div>
  );
}

/** Status = colour + icon + word, then what is coming (planned stop, deletion countdown). */
export function GymState({ gym: g }: { gym: AdminGymRow }) {
  const t = useTranslations('admin.lifecycle');
  if (g.deletedAt) {
    return (
      <Badge variant="destructive">
        <Trash2 data-icon="inline-start" /> {t('deletedOn', { date: formatDate(g.deletedAt) })}
      </Badge>
    );
  }
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1">
        {g.status === 'ACTIVE' ? (
          <Badge variant="success">
            <CircleCheck data-icon="inline-start" /> {t('status.ACTIVE')}
          </Badge>
        ) : g.status === 'SUSPENDED' ? (
          <Badge variant="warning">
            <CirclePause data-icon="inline-start" /> {t('status.SUSPENDED')}
          </Badge>
        ) : (
          <Badge variant="neutral">
            <Archive data-icon="inline-start" /> {t('status.DEACTIVATED')}
          </Badge>
        )}
        {g.pendingStatus && g.pendingStatusAt ? (
          <Badge variant="info">
            <CalendarClock data-icon="inline-start" />
            {t(g.pendingStatus === 'SUSPENDED' ? 'plannedStop' : 'plannedArchive', {
              date: formatDateTime(g.pendingStatusAt),
            })}
          </Badge>
        ) : null}
        {g.deleteAt ? (
          <Badge variant="destructive">
            <Trash2 data-icon="inline-start" /> {t('deletingIn', { days: daysUntil(g.deleteAt) })}
          </Badge>
        ) : null}
      </div>
      {g.deleteAt ? (
        <p className="text-caption text-muted-foreground">
          {t('deletingOn', { date: formatDateTime(g.deleteAt) })}
          {g.deletionReason ? ` · ${g.deletionReason}` : ''}
        </p>
      ) : g.pendingReason ? (
        <p className="text-caption text-muted-foreground">{g.pendingReason}</p>
      ) : g.status !== 'ACTIVE' && g.statusReason ? (
        <p className="text-caption text-muted-foreground">
          {g.statusReason}
          {g.statusChangedAt ? ` · ${formatDate(g.statusChangedAt)}` : ''}
        </p>
      ) : null}
    </div>
  );
}

function RowMenu({ gym: g, open }: { gym: AdminGymRow; open: (d: Dialog) => void }) {
  const t = useTranslations('admin.lifecycle');
  if (g.deletedAt) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon-sm" aria-label={t('actions', { gym: g.name })}>
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => open({ kind: 'enter', gym: g })}>
          <LifeBuoy /> {t('openGym')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        {g.status !== 'ACTIVE' ? (
          <DropdownMenuItem onSelect={() => open({ kind: 'status', gym: g, status: 'ACTIVE' })}>
            <RotateCcw /> {t('restore')}
          </DropdownMenuItem>
        ) : null}
        {g.pendingStatus ? (
          <DropdownMenuItem onSelect={() => open({ kind: 'cancelPlanned', gym: g })}>
            <X /> {t('cancelPlanned')}
          </DropdownMenuItem>
        ) : null}
        {g.status === 'ACTIVE' ? (
          <DropdownMenuItem onSelect={() => open({ kind: 'status', gym: g, status: 'SUSPENDED' })}>
            <CirclePause /> {t('stop')}
          </DropdownMenuItem>
        ) : null}
        {g.status !== 'DEACTIVATED' ? (
          <DropdownMenuItem onSelect={() => open({ kind: 'status', gym: g, status: 'DEACTIVATED' })}>
            <Archive /> {t('archive')}
          </DropdownMenuItem>
        ) : null}
        {g.status === 'DEACTIVATED' ? (
          <>
            <DropdownMenuSeparator />
            {g.deleteAt ? (
              <DropdownMenuItem onSelect={() => open({ kind: 'cancelDelete', gym: g })}>
                <Undo2 /> {t('cancelDelete')}
              </DropdownMenuItem>
            ) : (
              <DropdownMenuItem variant="destructive" onSelect={() => open({ kind: 'delete', gym: g })}>
                <Trash2 /> {t('delete')}
              </DropdownMenuItem>
            )}
          </>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** Stop or archive (now or on a date), or restore. A reason is always needed (audit log + email). */
function StatusDialog({
  gym,
  status,
  onClose,
}: {
  gym: AdminGymRow;
  status: Stop | 'ACTIVE';
  onClose: () => void;
}) {
  const t = useTranslations('admin.lifecycle');
  const tc = useTranslations('common');
  const { setStatus } = useGymLifecycleMutations();
  const [reason, setReason] = useState('');
  const [later, setLater] = useState(false);
  const [at, setAt] = useState('');
  const [notify, setNotify] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [atError, setAtError] = useState<string | null>(null);
  const restoring = status === 'ACTIVE';
  // datetime-local wants local "YYYY-MM-DDTHH:mm"
  const local = (ms: number) => {
    const d = new Date(ms);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  };
  const [bounds] = useState(() => ({
    min: local(Date.now() + 3_600_000),
    max: local(Date.now() + MAX_NOTICE_DAYS * DAY),
  }));
  const valid = reason.trim().length >= 3 && (!later || !!at);
  const key = restoring ? 'restore' : status === 'SUSPENDED' ? 'stop' : 'archive';

  const submit = () => {
    setError(null);
    setAtError(null);
    setStatus.mutate(
      {
        id: gym.id,
        body: {
          status,
          reason: reason.trim(),
          at: !restoring && later ? new Date(at).toISOString() : null,
          notifyOwner: notify,
        },
      },
      {
        onSuccess: () => {
          toast.success(t(later && !restoring ? 'planned' : `done.${key}`, { gym: gym.name }));
          onClose();
        },
        onError: (e) => {
          if (isApiError(e) && e.fieldErrors.at) setAtError(e.fieldErrors.at);
          else setError(errorMessage(e));
        },
      },
    );
  };

  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t(`dialog.${key}Title`, { gym: gym.name })}
      description={t(`dialog.${key}Body`)}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant={restoring ? 'default' : 'destructive'}
            disabled={!valid}
            loading={setStatus.isPending}
            onClick={submit}
          >
            {later && !restoring ? t('dialog.plan') : t(key)}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {!restoring ? (
          <Field>
            <FieldLabel>{t('dialog.when')}</FieldLabel>
            <ToggleGroup
              type="single"
              variant="outline"
              value={later ? 'later' : 'now'}
              onValueChange={(v) => v && setLater(v === 'later')}
            >
              <ToggleGroupItem value="now" className="px-4">
                {t('dialog.now')}
              </ToggleGroupItem>
              <ToggleGroupItem value="later" className="px-4">
                <CalendarClock data-icon="inline-start" /> {t('dialog.later')}
              </ToggleGroupItem>
            </ToggleGroup>
            {later ? (
              <>
                <Input
                  type="datetime-local"
                  aria-label={t('dialog.at')}
                  min={bounds.min}
                  max={bounds.max}
                  value={at}
                  aria-invalid={!!atError}
                  onChange={(e) => setAt(e.target.value)}
                  className="max-w-64"
                />
                {atError ? <FieldError>{atError}</FieldError> : null}
                <FieldDescription>{t('dialog.laterHint', { days: MAX_NOTICE_DAYS })}</FieldDescription>
              </>
            ) : (
              <FieldDescription>{t(`dialog.nowHint.${status}`)}</FieldDescription>
            )}
          </Field>
        ) : gym.deleteAt || gym.pendingStatus ? (
          <Alert variant="info">
            <CalendarClock />
            <AlertDescription>{t('dialog.restoreCancels')}</AlertDescription>
          </Alert>
        ) : null}
        <Field>
          <FieldLabel htmlFor="lifecycle-reason">{t('dialog.reason')}</FieldLabel>
          <Textarea
            id="lifecycle-reason"
            autoFocus
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <FieldDescription>{t('dialog.reasonHint')}</FieldDescription>
        </Field>
        <NotifySwitch checked={notify} onChange={setNotify} />
        <FormError message={error ?? undefined} />
      </div>
    </ResponsiveDialog>
  );
}

function NotifySwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  const t = useTranslations('admin.lifecycle.dialog');
  return (
    <Field orientation="horizontal">
      <Switch id="lifecycle-notify" checked={checked} onCheckedChange={onChange} />
      <FieldLabel htmlFor="lifecycle-notify">{t('notify')}</FieldLabel>
    </Field>
  );
}

/** Archived gyms only: everything is erased 30 days later unless cancelled. Type the name to confirm. */
function DeleteDialog({ gym, onClose }: { gym: AdminGymRow; onClose: () => void }) {
  const t = useTranslations('admin.lifecycle');
  const tc = useTranslations('common');
  const { scheduleDeletion } = useGymLifecycleMutations();
  const [name, setName] = useState('');
  const [reason, setReason] = useState('');
  const [notify, setNotify] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const matches = name.trim().toLowerCase() === gym.name.trim().toLowerCase();

  const submit = () => {
    setError(null);
    setNameError(null);
    scheduleDeletion.mutate(
      { id: gym.id, body: { confirmName: name.trim(), reason: reason.trim(), notifyOwner: notify } },
      {
        onSuccess: () => {
          toast.success(t('done.delete', { gym: gym.name }));
          onClose();
        },
        onError: (e) => {
          if (isApiError(e) && e.fieldErrors.confirmName) setNameError(e.fieldErrors.confirmName);
          else setError(errorMessage(e));
        },
      },
    );
  };

  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t('dialog.deleteTitle', { gym: gym.name })}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant="destructive"
            disabled={!matches || reason.trim().length < 3}
            loading={scheduleDeletion.isPending}
            onClick={submit}
          >
            <Trash2 data-icon="inline-start" /> {t('dialog.deleteAction')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Alert variant="destructive">
          <Trash2 />
          <AlertTitle>{t('dialog.deleteWarnTitle')}</AlertTitle>
          <AlertDescription>
            <ul className="list-disc space-y-1 pl-4">
              <li>{t('dialog.deleteWarn1')}</li>
              <li>{t('dialog.deleteWarn2')}</li>
              <li>{t('dialog.deleteWarn3')}</li>
            </ul>
          </AlertDescription>
        </Alert>
        <Field>
          <FieldLabel htmlFor="lifecycle-name">
            {t.rich('dialog.typeName', {
              gym: gym.name,
              b: (c) => <strong className="font-bold select-all">{c}</strong>,
            })}
          </FieldLabel>
          <Input
            id="lifecycle-name"
            autoComplete="off"
            spellCheck={false}
            value={name}
            aria-invalid={!!nameError}
            onChange={(e) => setName(e.target.value)}
          />
          {nameError ? <FieldError>{nameError}</FieldError> : null}
        </Field>
        <Field>
          <FieldLabel htmlFor="lifecycle-reason">{t('dialog.reason')}</FieldLabel>
          <Textarea
            id="lifecycle-reason"
            rows={3}
            maxLength={500}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <FieldDescription>{t('dialog.reasonHint')}</FieldDescription>
        </Field>
        <NotifySwitch checked={notify} onChange={setNotify} />
        <FormError message={error ?? undefined} />
      </div>
    </ResponsiveDialog>
  );
}

/** Cancel a planned stop / archive, or a scheduled deletion (the gym stays archived). */
function CancelDialog({
  kind,
  gym,
  onClose,
}: {
  kind: 'cancelPlanned' | 'cancelDelete';
  gym: AdminGymRow;
  onClose: () => void;
}) {
  const t = useTranslations('admin.lifecycle');
  const tc = useTranslations('common');
  const m = useGymLifecycleMutations();
  const mutation = kind === 'cancelPlanned' ? m.cancelPlanned : m.cancelDeletion;
  const [error, setError] = useState<string | null>(null);
  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t(`dialog.${kind}Title`, { gym: gym.name })}
      description={t(`dialog.${kind}Body`)}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            loading={mutation.isPending}
            onClick={() =>
              mutation.mutate(gym.id, {
                onSuccess: () => {
                  toast.success(t(`done.${kind}`, { gym: gym.name }));
                  onClose();
                },
                onError: (e) => setError(errorMessage(e)),
              })
            }
          >
            {t(kind)}
          </Button>
        </>
      }
    >
      <FormError message={error ?? undefined} />
    </ResponsiveDialog>
  );
}
