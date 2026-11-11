'use client';

import { CircleCheck, KeyRound, MailCheck, MapPin, Sparkles, UserPlus } from 'lucide-react';
import Link from 'next/link';
import { useTranslations } from 'next-intl';

import { ComingSoonBadge } from '@/components/status-badge';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useMe, useRequestEmailVerification } from '@/features/auth/queries';
import { useTenantSettings } from '@/features/tenant/queries';
import { cn } from '@/lib/utils';
import { PERMISSION_LABELS, type MeResponse } from '@/shared';

/** Phase 1 home: greeting, setup checklist and what this person can do. Live figures come next. */
export function DashboardHome() {
  const t = useTranslations('dashboard');
  const tr = useTranslations('roles');
  const { data: me } = useMe();
  if (!me?.tenant) return null;

  const firstName = me.user.fullName.split(' ')[0] ?? me.user.fullName;
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: 'numeric',
      hourCycle: 'h23',
      timeZone: me.tenant.timezone,
    }).format(new Date()),
  );
  const greeting =
    hour < 12 ? 'greetingMorning' : hour < 17 ? 'greetingAfternoon' : ('greetingEvening' as const);

  return (
    <div className="space-y-8">
      <header className="space-y-1.5">
        <h1 className="text-h1" suppressHydrationWarning>
          {t(greeting, { name: firstName })}
        </h1>
        <p className="text-body text-muted-foreground">
          {t('subtitle', { gym: me.tenant.name, role: me.role ? tr(me.role) : '' })}
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <SetupChecklist me={me} />
        <Card className="bg-brand-900 text-white ring-0 dark:bg-card dark:ring-1">
          <CardHeader>
            <span className="grid size-10 place-items-center rounded-xl bg-pop-400 text-brand-950">
              <Sparkles className="size-5" />
            </span>
          </CardHeader>
          <CardContent className="space-y-2">
            <CardTitle className="text-h3">{t('comingTitle')}</CardTitle>
            <p className="text-body text-white/75 dark:text-muted-foreground">{t('comingBody')}</p>
          </CardContent>
        </Card>
      </div>

      <AccessCard me={me} />
    </div>
  );
}

function SetupChecklist({ me }: { me: MeResponse }) {
  const t = useTranslations('dashboard');
  const settings = useTenantSettings();
  const verify = useRequestEmailVerification();
  const canManage = me.permissions.includes('settings.manage');
  const canInvite = me.permissions.includes('staff.manage');

  const located = settings.data ? settings.data.latitude !== null : false;
  const verified = !!me.user.emailVerifiedAt;

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('setupTitle')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ul className="divide-y">
          {canManage ? (
            <Step
              icon={MapPin}
              title={t('setupLocation')}
              body={t('setupLocationBody')}
              done={located}
              loading={settings.isPending}
              action={
                <Button asChild size="sm" variant={located ? 'ghost' : 'default'}>
                  <Link href="/onboarding">{located ? t('done') : t('start')}</Link>
                </Button>
              }
            />
          ) : null}
          <Step
            icon={MailCheck}
            title={t('setupVerify')}
            body={t('setupVerifyBody')}
            done={verified}
            action={
              <Button
                size="sm"
                variant="outline"
                loading={verify.isPending}
                disabled={verify.isSuccess}
                onClick={() => verify.mutate()}
              >
                {verify.isSuccess ? t('linkSent') : t('sendLink')}
              </Button>
            }
          />
          {canInvite ? (
            <Step
              icon={UserPlus}
              title={t('setupInvite')}
              body={t('setupInviteBody')}
              done={false}
              action={<ComingSoonBadge />}
            />
          ) : null}
        </ul>
      </CardContent>
    </Card>
  );
}

function Step({
  icon: Icon,
  title,
  body,
  done,
  loading,
  action,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  body: string;
  done: boolean;
  loading?: boolean;
  action: React.ReactNode;
}) {
  return (
    <li className="flex items-center gap-4 py-4 first:pt-0 last:pb-0">
      <span
        className={cn(
          'grid size-10 shrink-0 place-items-center rounded-xl',
          done ? 'bg-success-soft text-success-soft-foreground' : 'bg-accent text-accent-foreground',
        )}
      >
        {done ? <CircleCheck className="size-5" /> : <Icon className="size-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className={cn('font-bold', done && 'text-muted-foreground line-through decoration-2')}>{title}</p>
        <p className="text-caption text-muted-foreground">{body}</p>
      </div>
      {loading ? <Skeleton className="h-8 w-16" /> : done ? null : action}
    </li>
  );
}

function AccessCard({ me }: { me: MeResponse }) {
  const t = useTranslations('dashboard');
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <KeyRound className="size-4 text-link" /> {t('accessTitle')}
        </CardTitle>
        <CardDescription>{t('accessBody', { gym: me.tenant?.name ?? '' })}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-wrap gap-2">
          {me.permissions.map((p) => (
            <li key={p}>
              <Badge variant="secondary" className="h-7 font-semibold">
                {PERMISSION_LABELS[p]}
              </Badge>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
