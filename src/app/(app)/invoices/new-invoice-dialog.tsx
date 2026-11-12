'use client';

import { Plus } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { PrerequisiteAlert } from '@/components/prerequisite-alert';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Button } from '@/components/ui/button';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useBillingAccounts } from '@/features/billing/queries';
import { useInvoiceMutations } from '@/features/invoices/queries';
import { errorMessage, isApiError } from '@/lib/api/errors';

/** Bill an account's unpaid memberships (optionally only those starting in a period). */
export function NewInvoiceDialog({
  accountId,
  onClose,
  onCreateAccount,
}: {
  accountId: string | null;
  onClose: () => void;
  /** Shown when the gym has no billing account yet: open "New billing account" instead. */
  onCreateAccount?: () => void;
}) {
  const t = useTranslations('invoices.form');
  const tc = useTranslations('common');
  const router = useRouter();
  const { data: accounts } = useBillingAccounts({});
  const { create } = useInvoiceMutations();
  const [account, setAccount] = useState(accountId ?? '');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [notes, setNotes] = useState('');
  const [issue, setIssue] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = () =>
    create.mutate(
      {
        billingAccountId: account,
        periodStart: periodStart || null,
        periodEnd: periodEnd || null,
        dueDate: dueDate || null,
        notes: notes.trim() || null,
        issue,
      },
      {
        onSuccess: (inv) => {
          toast.success(t('created'));
          onClose();
          router.push(`/invoices/${inv.id}`);
        },
        onError: (err) =>
          setError(
            isApiError(err) ? (Object.values(err.fieldErrors)[0] ?? errorMessage(err)) : errorMessage(err),
          ),
      },
    );

  return (
    <ResponsiveDialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t('title')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          {accounts && !accounts.length ? null : (
            <Button loading={create.isPending} disabled={!account} onClick={submit}>
              {t('submit')}
            </Button>
          )}
        </>
      }
    >
      {accounts && !accounts.length ? (
        <PrerequisiteAlert
          title={t('noAccountsTitle')}
          action={
            onCreateAccount ? (
              <Button size="sm" variant="outline" onClick={onCreateAccount}>
                <Plus data-icon="inline-start" /> {t('createAccount')}
              </Button>
            ) : null
          }
        >
          {t('noAccounts')}
        </PrerequisiteAlert>
      ) : (
        <FieldGroup>
          <Field>
            <FieldLabel htmlFor="ni-account">{t('account')}</FieldLabel>
            {accounts?.length ? (
              <Select value={account} onValueChange={setAccount}>
                <SelectTrigger id="ni-account" className="w-full">
                  <SelectValue placeholder={t('account')} />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : null}
          </Field>
          <div className="grid grid-cols-2 gap-4">
            <Field>
              <FieldLabel htmlFor="ni-from">{t('periodStart')}</FieldLabel>
              <Input
                id="ni-from"
                type="date"
                value={periodStart}
                onChange={(e) => setPeriodStart(e.target.value)}
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="ni-to">{t('periodEnd')}</FieldLabel>
              <Input
                id="ni-to"
                type="date"
                value={periodEnd}
                onChange={(e) => setPeriodEnd(e.target.value)}
              />
            </Field>
          </div>
          <FieldDescription>{t('periodHint')}</FieldDescription>
          <Field>
            <FieldLabel htmlFor="ni-due">{t('dueDate')}</FieldLabel>
            <Input
              id="ni-due"
              type="date"
              className="max-w-xs"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="ni-notes">{t('notes')}</FieldLabel>
            <Textarea id="ni-notes" rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
          </Field>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="ni-issue">{t('issueNow')}</FieldLabel>
            </FieldContent>
            <Switch id="ni-issue" checked={issue} onCheckedChange={setIssue} />
          </Field>
          <FormError message={error ?? undefined} />
        </FieldGroup>
      )}
    </ResponsiveDialog>
  );
}
