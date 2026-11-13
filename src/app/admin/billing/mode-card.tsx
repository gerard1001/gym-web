'use client';

import { Power } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { FormError } from '@/components/form-error';
import { HelpTip } from '@/components/help-tip';
import { ResponsiveDialog, ResponsiveDialogClose } from '@/components/responsive-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useAdminSaasMutations, useAdminSaasTenants } from '@/features/saas-admin/queries';
import { errorMessage } from '@/lib/api/errors';
import { cn } from '@/lib/utils';
import { SAAS_BILLING_MODES, type SaasBillingMode, type SaasSettingsInfo } from '@/shared';

/**
 * The platform switch: OFF (gyms see nothing), PREVIEW (plans shown as "coming later"), ON (charging).
 * Turning ON gives every gym that isn't free forever a fresh trial and emails the owners, so it
 * always goes through a confirmation that says how many gyms that is.
 */
export function ModeCard({ settings }: { settings: SaasSettingsInfo }) {
  const t = useTranslations('admin.mode');
  const th = useTranslations('help.admin');
  const [target, setTarget] = useState<SaasBillingMode | null>(null);
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <Power className="size-4" /> {t('title')} <HelpTip>{th('mode')}</HelpTip>
          <Badge
            variant={settings.mode === 'ON' ? 'success' : settings.mode === 'PREVIEW' ? 'info' : 'neutral'}
          >
            {t(`modes.${settings.mode}`)}
          </Badge>
        </CardTitle>
        <CardDescription>{t('body')}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-3 sm:grid-cols-3">
        {SAAS_BILLING_MODES.map((m) => {
          const current = m === settings.mode;
          return (
            <button
              key={m}
              type="button"
              disabled={current}
              onClick={() => setTarget(m)}
              className={cn(
                'rounded-2xl p-4 text-left ring-1 ring-border transition hover:ring-brand-300 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none',
                current && 'cursor-default bg-accent ring-2 ring-primary hover:ring-primary',
              )}
            >
              <p className="font-semibold">{t(`modes.${m}`)}</p>
              <p className="text-caption text-muted-foreground">{t(`hints.${m}`)}</p>
            </button>
          );
        })}
      </CardContent>
      {target ? <ModeDialog settings={settings} target={target} onClose={() => setTarget(null)} /> : null}
    </Card>
  );
}

function ModeDialog({
  settings,
  target,
  onClose,
}: {
  settings: SaasSettingsInfo;
  target: SaasBillingMode;
  onClose: () => void;
}) {
  const t = useTranslations('admin.mode');
  const tc = useTranslations('common');
  const { setMode } = useAdminSaasMutations();
  const tenants = useAdminSaasTenants({ status: 'all' });
  const [days, setDays] = useState(String(settings.trialDays || 14));
  const [announce, setAnnounce] = useState(true);
  const on = target === 'ON';
  const gyms = (tenants.data ?? []).filter((g) => !g.freeForever).length;
  const validDays = Number(days) >= 1 && Number(days) <= 180;

  return (
    <ResponsiveDialog
      open
      onOpenChange={(o) => !o && onClose()}
      title={t(`confirmTitle.${target}`)}
      description={
        on
          ? tenants.data
            ? t('confirmOn', { gyms, days: Number(days) || 0 })
            : t('counting')
          : t(`confirmBody.${target}`)
      }
      footer={
        <>
          <ResponsiveDialogClose>
            <Button variant="outline">{tc('cancel')}</Button>
          </ResponsiveDialogClose>
          <Button
            variant={on ? 'pop' : 'default'}
            disabled={on && (!validDays || !tenants.data)}
            loading={setMode.isPending}
            onClick={() =>
              setMode.mutate(
                on ? { mode: target, trialDays: Number(days), announce } : { mode: target, announce: false },
                {
                  onSuccess: (r) => {
                    toast.success(
                      r.mode === 'ON'
                        ? t('doneOn', { gyms: r.gymsStarted })
                        : t('done', { mode: t(`modes.${r.mode}`) }),
                    );
                    onClose();
                  },
                },
              )
            }
          >
            {t(`confirm.${target}`)}
          </Button>
        </>
      }
    >
      {on ? (
        <div className="space-y-4">
          <Field>
            <FieldLabel htmlFor="mode-days">{t('trialDays')}</FieldLabel>
            <Input
              id="mode-days"
              type="number"
              min={1}
              max={180}
              value={days}
              onChange={(e) => setDays(e.target.value)}
              className="w-28"
            />
            <FieldDescription>{t('trialDaysHint')}</FieldDescription>
          </Field>
          <label className="flex items-center gap-3 font-semibold">
            <Switch checked={announce} onCheckedChange={setAnnounce} />
            {t('announce')}
          </label>
        </div>
      ) : null}
      <FormError message={setMode.error ? errorMessage(setMode.error) : undefined} />
    </ResponsiveDialog>
  );
}
