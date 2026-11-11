'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useSetImportMapping } from '@/features/imports/queries';
import { usePlans } from '@/features/plans/queries';
import { errorMessage } from '@/lib/api/errors';
import { DURATION_UNITS, type DurationUnit, type ImportJobDetail } from '@/shared';

type Choice = NonNullable<ImportJobDetail['options']>['plans'][number];

/** Plan names found in the sheet: use an existing plan, create one, or keep the generic "Imported membership". */
export function PlanChoices({ job, disabled }: { job: ImportJobDetail; disabled?: boolean }) {
  const t = useTranslations('imports.plans');
  const tu = useTranslations('imports.units');
  const { data: plans = [] } = usePlans();
  const save = useSetImportMapping(job.id);
  const [choices, setChoices] = useState<Record<string, Choice>>(() =>
    Object.fromEntries(
      job.plans.map((p) => {
        const saved = job.options?.plans.find((c) => c.name.toLowerCase() === p.name.toLowerCase());
        return [p.name, saved ?? { name: p.name, action: p.action, planId: p.planId ?? undefined }];
      }),
    ),
  );
  const set = (name: string, patch: Partial<Choice>) =>
    setChoices((c) => ({ ...c, [name]: { ...c[name]!, ...patch } }));
  const incomplete = Object.values(choices).some(
    (c) =>
      (c.action === 'EXISTING' && !c.planId) ||
      (c.action === 'CREATE' && (!c.durationValue || !c.durationUnit)),
  );

  if (!job.plans.length) return null;

  const apply = () =>
    save.mutate(
      {
        mapping: job.mapping ?? {},
        dateOrder: job.options?.dateOrder,
        duplicates: job.options?.duplicates,
        branchId: job.options?.branchId ?? null,
        plans: Object.values(choices).map((c) => ({
          name: c.name,
          action: c.action,
          ...(c.action === 'EXISTING' ? { planId: c.planId } : {}),
          ...(c.action === 'CREATE'
            ? { price: c.price, durationValue: c.durationValue, durationUnit: c.durationUnit }
            : {}),
        })),
      },
      {
        onSuccess: () => toast.success(t('saved')),
        onError: (err) => toast.error(errorMessage(err)),
      },
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('title')}</CardTitle>
        <CardDescription>{t('subtitle')}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="divide-y">
          {job.plans.map((p) => {
            const c = choices[p.name]!;
            return (
              <li
                key={p.name}
                className="grid gap-3 py-3 md:grid-cols-[minmax(0,1fr)_14rem_minmax(0,1.2fr)] md:items-center"
              >
                <div className="min-w-0">
                  <p className="truncate font-semibold">{p.name}</p>
                  <p className="text-caption text-muted-foreground">
                    {t('rows', { count: p.rows })} · {t('now', { plan: p.planName })}
                  </p>
                </div>
                <Select
                  disabled={disabled}
                  value={c.action}
                  onValueChange={(v) => set(p.name, { action: v as Choice['action'] })}
                >
                  <SelectTrigger className="w-full" aria-label={t('action')}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="EXISTING">{t('actions.EXISTING')}</SelectItem>
                    <SelectItem value="CREATE">{t('actions.CREATE')}</SelectItem>
                    <SelectItem value="IMPORTED">{t('actions.IMPORTED')}</SelectItem>
                  </SelectContent>
                </Select>
                {c.action === 'EXISTING' ? (
                  <Select
                    disabled={disabled}
                    value={c.planId ?? ''}
                    onValueChange={(v) => set(p.name, { planId: v })}
                  >
                    <SelectTrigger className="w-full" aria-label={t('plan')}>
                      <SelectValue placeholder={t('pickPlan')} />
                    </SelectTrigger>
                    <SelectContent>
                      {plans
                        .filter((pl) => pl.status === 'ACTIVE')
                        .map((pl) => (
                          <SelectItem key={pl.id} value={pl.id}>
                            {pl.name}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                ) : c.action === 'CREATE' ? (
                  <div className="grid grid-cols-[1fr_4.5rem_6.5rem] gap-2">
                    <Input
                      disabled={disabled}
                      type="number"
                      inputMode="numeric"
                      min={0}
                      aria-label={t('price')}
                      placeholder={t('price')}
                      value={c.price ?? ''}
                      onChange={(e) =>
                        set(p.name, { price: e.target.value === '' ? undefined : Number(e.target.value) })
                      }
                    />
                    <Input
                      disabled={disabled}
                      type="number"
                      inputMode="numeric"
                      min={1}
                      aria-label={t('length')}
                      placeholder="1"
                      value={c.durationValue ?? ''}
                      onChange={(e) =>
                        set(p.name, {
                          durationValue: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                    />
                    <Select
                      disabled={disabled}
                      value={c.durationUnit ?? ''}
                      onValueChange={(v) => set(p.name, { durationUnit: v as DurationUnit })}
                    >
                      <SelectTrigger className="w-full" aria-label={t('unit')}>
                        <SelectValue placeholder={t('unit')} />
                      </SelectTrigger>
                      <SelectContent>
                        {DURATION_UNITS.map((u) => (
                          <SelectItem key={u} value={u}>
                            {tu(u)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ) : (
                  <p className="text-caption text-muted-foreground">{t('importedHint')}</p>
                )}
              </li>
            );
          })}
        </ul>
        {!disabled ? (
          <div className="flex justify-end">
            <Button variant="outline" disabled={incomplete} loading={save.isPending} onClick={apply}>
              {t('apply')}
            </Button>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
