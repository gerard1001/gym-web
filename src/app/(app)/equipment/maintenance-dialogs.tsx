'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { PaymentMethodPicker } from '@/components/payment-method-picker';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useCan, useMe } from '@/features/auth/queries';
import { useEquipmentActions, useMaintenanceActions } from '@/features/equipment/queries';
import { useExpenseCategories } from '@/features/expenses/queries';
import { errorMessage } from '@/lib/api/errors';
import {
  MAINTENANCE_TYPES,
  type MaintenanceItem,
  type MaintenanceType,
  type PaymentMethod,
  todayInTimezone,
} from '@/shared';

function Shell({
  title,
  description,
  onClose,
  submitLabel,
  disabled,
  loading,
  onSubmit,
  destructive,
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  submitLabel: string;
  disabled?: boolean;
  loading?: boolean;
  onSubmit: () => void;
  destructive?: boolean;
  children: React.ReactNode;
}) {
  const tc = useTranslations('common');
  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={title}
      description={description}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant={destructive ? 'destructive' : 'default'}
            disabled={disabled}
            loading={loading}
            onClick={onSubmit}
          >
            {submitLabel}
          </Button>
        </>
      }
    >
      <div className="-mx-1 space-y-4 overflow-x-hidden px-1 pb-1 md:max-h-[65dvh] md:overflow-y-auto">
        {children}
      </div>
    </ResponsiveDialog>
  );
}

/** Anyone with equipment.report: something is wrong with this machine. */
export function FaultDialog({
  equipment,
  onClose,
}: {
  equipment: { id: string; name: string };
  onClose: () => void;
}) {
  const t = useTranslations('equipment.fault');
  const { reportFault } = useEquipmentActions(equipment.id);
  const [description, setDescription] = useState('');
  const [outOfOrder, setOutOfOrder] = useState(true);
  return (
    <Shell
      title={t('title', { name: equipment.name })}
      onClose={onClose}
      submitLabel={t('submit')}
      disabled={description.trim().length < 3}
      loading={reportFault.isPending}
      onSubmit={() =>
        reportFault.mutate(
          { description: description.trim(), outOfOrder },
          {
            onSuccess: () => {
              toast.success(t('done'));
              onClose();
            },
            onError: (err) => toast.error(errorMessage(err)),
          },
        )
      }
    >
      <Field>
        <FieldLabel htmlFor="f-desc">{t('description')}</FieldLabel>
        <Textarea
          id="f-desc"
          autoFocus
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t('placeholder')}
        />
      </Field>
      <label className="flex items-center gap-3 font-semibold">
        <Switch checked={outOfOrder} onCheckedChange={setOutOfOrder} />
        {t('outOfOrder')}
      </label>
    </Shell>
  );
}

/** equipment.manage: plan a service, inspection, cleaning or repair. */
export function ScheduleDialog({
  equipment,
  onClose,
}: {
  equipment: { id: string; name: string };
  onClose: () => void;
}) {
  const t = useTranslations('equipment.schedule');
  const tt = useTranslations('equipment.types');
  const { data: me } = useMe();
  const today = todayInTimezone(me?.tenant?.timezone ?? 'Africa/Kigali');
  const { schedule } = useEquipmentActions(equipment.id);
  const [type, setType] = useState<MaintenanceType>('ROUTINE');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(today);
  return (
    <Shell
      title={t('title', { name: equipment.name })}
      onClose={onClose}
      submitLabel={t('submit')}
      disabled={description.trim().length < 3}
      loading={schedule.isPending}
      onSubmit={() =>
        schedule.mutate(
          { type, description: description.trim(), scheduledFor: date || undefined },
          {
            onSuccess: () => {
              toast.success(t('done'));
              onClose();
            },
            onError: (err) => toast.error(errorMessage(err)),
          },
        )
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="s-type">{t('type')}</FieldLabel>
          <Select value={type} onValueChange={(v) => setType(v as MaintenanceType)}>
            <SelectTrigger id="s-type" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MAINTENANCE_TYPES.map((m) => (
                <SelectItem key={m} value={m}>
                  {tt(m)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field>
          <FieldLabel htmlFor="s-date">{t('date')}</FieldLabel>
          <Input id="s-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="s-desc">{t('description')}</FieldLabel>
        <Textarea
          id="s-desc"
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder={t('placeholder')}
        />
      </Field>
    </Shell>
  );
}

/** equipment.manage: the work is done; optionally record what it cost as an expense. */
export function CompleteDialog({ item, onClose }: { item: MaintenanceItem; onClose: () => void }) {
  const t = useTranslations('equipment.complete');
  const { data: me } = useMe();
  const currency = me?.tenant?.currency ?? 'RWF';
  const today = todayInTimezone(me?.tenant?.timezone ?? 'Africa/Kigali');
  const canExpense = useCan('expenses.record');
  const { data: categories = [] } = useExpenseCategories(false, canExpense);
  const { complete } = useMaintenanceActions();
  const [completedOn, setCompletedOn] = useState(today);
  const [resolution, setResolution] = useState('');
  const [cost, setCost] = useState<number | null>(null);
  const [vendorName, setVendorName] = useState('');
  const [performedBy, setPerformedBy] = useState('');
  const [backInService, setBackInService] = useState(true);
  const [asExpense, setAsExpense] = useState(canExpense);
  const [method, setMethod] = useState<PaymentMethod>('CASH');
  const [reference, setReference] = useState('');
  const [categoryId, setCategoryId] = useState<string>('default');
  const withExpense = asExpense && canExpense && !!cost;

  return (
    <Shell
      title={t('title', { name: item.equipment.name })}
      description={item.description}
      onClose={onClose}
      submitLabel={withExpense ? t('submitWithExpense') : t('submit')}
      loading={complete.isPending}
      onSubmit={() =>
        complete.mutate(
          {
            id: item.id,
            body: {
              completedOn,
              resolution,
              cost,
              vendorName,
              performedBy,
              backInService,
              expense: withExpense
                ? {
                    method,
                    reference: reference.trim() || undefined,
                    categoryId: categoryId === 'default' ? undefined : categoryId,
                  }
                : undefined,
            },
          },
          {
            onSuccess: (r) => {
              toast.success(r.expenseId ? t('doneWithExpense') : t('done'));
              onClose();
            },
          },
        )
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="c-on">{t('completedOn')}</FieldLabel>
          <Input
            id="c-on"
            type="date"
            max={today}
            value={completedOn}
            onChange={(e) => setCompletedOn(e.target.value)}
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="c-cost">{t('cost')}</FieldLabel>
          <MoneyInput id="c-cost" currency={currency} value={cost} onChange={setCost} />
        </Field>
        <Field>
          <FieldLabel htmlFor="c-vendor">{t('vendor')}</FieldLabel>
          <Input id="c-vendor" value={vendorName} onChange={(e) => setVendorName(e.target.value)} />
        </Field>
        <Field>
          <FieldLabel htmlFor="c-by">{t('performedBy')}</FieldLabel>
          <Input id="c-by" value={performedBy} onChange={(e) => setPerformedBy(e.target.value)} />
        </Field>
      </div>
      <Field>
        <FieldLabel htmlFor="c-res">{t('resolution')}</FieldLabel>
        <Textarea
          id="c-res"
          rows={2}
          value={resolution}
          onChange={(e) => setResolution(e.target.value)}
          placeholder={t('resolutionPlaceholder')}
        />
      </Field>
      <label className="flex items-center gap-3 font-semibold">
        <Switch checked={backInService} onCheckedChange={setBackInService} />
        {t('backInService')}
      </label>
      {canExpense && cost ? (
        <>
          <label className="flex items-center gap-3 font-semibold">
            <Switch checked={asExpense} onCheckedChange={setAsExpense} />
            {t('asExpense')}
          </label>
          {asExpense ? (
            <div className="space-y-4 rounded-xl bg-muted/50 p-3">
              <Field>
                <FieldLabel>{t('method')}</FieldLabel>
                <PaymentMethodPicker value={method} onChange={setMethod} />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="c-ref">{t('reference')}</FieldLabel>
                  <Input id="c-ref" value={reference} onChange={(e) => setReference(e.target.value)} />
                </Field>
                <Field>
                  <FieldLabel htmlFor="c-cat">{t('category')}</FieldLabel>
                  <Select value={categoryId} onValueChange={setCategoryId}>
                    <SelectTrigger id="c-cat" className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="default">{t('defaultCategory')}</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>
              <FieldDescription>{t('expenseHint')}</FieldDescription>
            </div>
          ) : null}
        </>
      ) : null}
      <FormError message={complete.error ? errorMessage(complete.error) : undefined} />
    </Shell>
  );
}

export function CancelMaintenanceDialog({ item, onClose }: { item: MaintenanceItem; onClose: () => void }) {
  const t = useTranslations('equipment.cancel');
  const { cancel } = useMaintenanceActions();
  const [reason, setReason] = useState('');
  return (
    <Shell
      title={t('title')}
      description={item.description}
      onClose={onClose}
      submitLabel={t('submit')}
      destructive
      disabled={reason.trim().length < 3}
      loading={cancel.isPending}
      onSubmit={() =>
        cancel.mutate(
          { id: item.id, reason: reason.trim() },
          {
            onSuccess: () => {
              toast.success(t('done'));
              onClose();
            },
            onError: (err) => toast.error(errorMessage(err)),
          },
        )
      }
    >
      <Textarea
        autoFocus
        rows={3}
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={t('placeholder')}
        aria-label={t('placeholder')}
      />
    </Shell>
  );
}
