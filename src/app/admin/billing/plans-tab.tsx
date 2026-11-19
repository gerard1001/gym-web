'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Plus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { MoneyInput } from '@/components/money-input';
import { PlanSpecs } from '@/components/plan/plan-parts';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Field, FieldError, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { useAdminSaasMutations, useAdminSaasPlans } from '@/features/saas-admin/queries';
import { formatMoney } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import { SAAS_FEATURES, type SaasAdminPlan, saasPlanSchema } from '@/shared';

type Values = z.input<typeof saasPlanSchema>;

export function PlansTab() {
  const t = useTranslations('admin.plans');
  const { data, isPending } = useAdminSaasPlans();
  const [editing, setEditing] = useState<SaasAdminPlan | 'new' | null>(null);
  if (isPending) return <Skeleton className="h-64 rounded-2xl" />;
  return (
    <div className="space-y-4">
      <Button onClick={() => setEditing('new')}>
        <Plus data-icon="inline-start" /> {t('new')}
      </Button>
      <div className="grid gap-4 md:grid-cols-3">
        {(data ?? []).map((p) => (
          <Card key={p.id}>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                {p.name}
                <span className="font-mono text-caption text-muted-foreground">{p.code}</span>
                {p.status === 'ARCHIVED' ? <Badge variant="neutral">{t('archived')}</Badge> : null}
                {!p.isPublic ? <Badge variant="outline">{t('hidden')}</Badge> : null}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="tabular-nums">
                {t('prices', {
                  month: formatMoney(p.monthlyPrice, 'RWF'),
                  year: formatMoney(p.annualPrice, 'RWF'),
                })}
              </p>
              <p className="text-caption text-muted-foreground">{t('gyms', { count: p.gyms })}</p>
              <PlanSpecs plan={p} />
              <Button size="sm" variant="outline" onClick={() => setEditing(p)}>
                <Pencil data-icon="inline-start" /> {t('edit')}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
      {editing ? (
        <PlanDialog plan={editing === 'new' ? null : editing} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  );
}

function PlanDialog({ plan, onClose }: { plan: SaasAdminPlan | null; onClose: () => void }) {
  const t = useTranslations('admin.plans');
  const tf = useTranslations('billing.features');
  const tl = useTranslations('billing.limits');
  const tc = useTranslations('common');
  const { createPlan, updatePlan } = useAdminSaasMutations();
  const form = useForm<Values>({
    resolver: zodResolver(saasPlanSchema),
    defaultValues: plan
      ? {
          code: plan.code,
          name: plan.name,
          description: plan.description ?? '',
          monthlyPrice: plan.monthlyPrice,
          annualPrice: plan.annualPrice,
          maxMembers: plan.limits.members,
          maxBranches: plan.limits.branches,
          maxStaff: plan.limits.staff,
          messagesPerMonth: plan.limits.messages,
          features: plan.features,
          isPublic: plan.isPublic,
          status: plan.status,
          sortOrder: plan.sortOrder,
        }
      : {
          code: '',
          name: '',
          description: '',
          monthlyPrice: 0,
          annualPrice: 0,
          features: [],
          isPublic: true,
          status: 'ACTIVE',
          sortOrder: 0,
          maxMembers: null,
          maxBranches: null,
          maxStaff: null,
          messagesPerMonth: null,
        },
  });
  const { register, control, handleSubmit, setError, formState } = form;
  const { errors, isSubmitting } = formState;

  const onSubmit = handleSubmit(async (v) => {
    try {
      if (plan) {
        const { code: _code, ...rest } = v;
        await updatePlan.mutateAsync({ id: plan.id, body: rest });
      } else await createPlan.mutateAsync(v);
      toast.success(t('saved'));
      onClose();
    } catch (e) {
      applyServerErrors(e, setError);
    }
  });

  const limitField = (
    name: 'maxMembers' | 'maxBranches' | 'maxStaff' | 'messagesPerMonth',
    label: string,
  ) => (
    <Controller
      control={control}
      name={name}
      render={({ field }) => (
        <Field>
          <FieldLabel htmlFor={name}>{label}</FieldLabel>
          <Input
            id={name}
            type="number"
            min={0}
            placeholder={t('unlimited')}
            value={field.value ?? ''}
            onChange={(e) => field.onChange(e.target.value === '' ? null : Number(e.target.value))}
          />
        </Field>
      )}
    />
  );

  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={plan ? t('editTitle', { name: plan.name }) : t('new')}
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button loading={isSubmitting} onClick={() => void onSubmit()}>
            {tc('save')}
          </Button>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="-mx-1 px-1 pb-1 md:max-h-[65dvh] md:overflow-y-auto">
        <FieldGroup>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field data-invalid={!!errors.code}>
              <FieldLabel htmlFor="code">{t('code')}</FieldLabel>
              <Input id="code" disabled={!!plan} className="font-mono uppercase" {...register('code')} />
              <FieldError errors={[errors.code]} />
            </Field>
            <Field data-invalid={!!errors.name}>
              <FieldLabel htmlFor="name">{t('name')}</FieldLabel>
              <Input id="name" {...register('name')} />
              <FieldError errors={[errors.name]} />
            </Field>
          </div>
          <Field>
            <FieldLabel htmlFor="description">{t('description')}</FieldLabel>
            <Textarea id="description" rows={2} {...register('description')} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Controller
              control={control}
              name="monthlyPrice"
              render={({ field }) => (
                <Field data-invalid={!!errors.monthlyPrice}>
                  <FieldLabel htmlFor="monthlyPrice">{t('monthly')}</FieldLabel>
                  <MoneyInput
                    id="monthlyPrice"
                    currency="RWF"
                    value={field.value}
                    onChange={(v) => field.onChange(v ?? 0)}
                  />
                  <FieldError errors={[errors.monthlyPrice]} />
                </Field>
              )}
            />
            <Controller
              control={control}
              name="annualPrice"
              render={({ field }) => (
                <Field data-invalid={!!errors.annualPrice}>
                  <FieldLabel htmlFor="annualPrice">{t('annual')}</FieldLabel>
                  <MoneyInput
                    id="annualPrice"
                    currency="RWF"
                    value={field.value}
                    onChange={(v) => field.onChange(v ?? 0)}
                  />
                  <FieldError errors={[errors.annualPrice]} />
                </Field>
              )}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {limitField('maxMembers', tl('members'))}
            {limitField('maxBranches', tl('branches'))}
            {limitField('maxStaff', tl('staff'))}
            {limitField('messagesPerMonth', tl('messages'))}
          </div>
          <Controller
            control={control}
            name="features"
            render={({ field }) => (
              <Field>
                <FieldLabel>{t('features')}</FieldLabel>
                <div className="space-y-2">
                  {SAAS_FEATURES.map((f) => {
                    const on = (field.value ?? []).includes(f);
                    return (
                      <label key={f} className="flex items-center gap-2 text-body">
                        <Checkbox
                          checked={on}
                          onCheckedChange={(c) =>
                            field.onChange(
                              c ? [...(field.value ?? []), f] : (field.value ?? []).filter((x) => x !== f),
                            )
                          }
                        />
                        {tf(f)}
                      </label>
                    );
                  })}
                </div>
              </Field>
            )}
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <Controller
              control={control}
              name="isPublic"
              render={({ field }) => (
                <label className="flex items-center gap-2 font-semibold">
                  <Switch checked={!!field.value} onCheckedChange={field.onChange} /> {t('public')}
                </label>
              )}
            />
            <Controller
              control={control}
              name="status"
              render={({ field }) => (
                <label className="flex items-center gap-2 font-semibold">
                  <Switch
                    checked={field.value !== 'ARCHIVED'}
                    onCheckedChange={(c) => field.onChange(c ? 'ACTIVE' : 'ARCHIVED')}
                  />{' '}
                  {t('active')}
                </label>
              )}
            />
            <Field>
              <FieldLabel htmlFor="sortOrder">{t('order')}</FieldLabel>
              <Input
                id="sortOrder"
                type="number"
                min={0}
                {...register('sortOrder', { valueAsNumber: true })}
              />
            </Field>
          </div>
          <FormError message={errors.root?.server?.message} />
        </FieldGroup>
      </form>
    </ResponsiveDialog>
  );
}
