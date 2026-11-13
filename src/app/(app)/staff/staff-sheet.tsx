'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Lock } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import type { z } from 'zod';

import { FormError } from '@/components/form-error';
import { PhoneInput } from '@/components/phone-input';
import { PrerequisiteAlert } from '@/components/prerequisite-alert';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { useMe } from '@/features/auth/queries';
import { useSaveStaffProfile, useStaffProfile, useUpdateStaff } from '@/features/staff/queries';
import { errorMessage } from '@/lib/api/errors';
import { formatPhone } from '@/lib/format';
import { applyServerErrors } from '@/lib/forms';
import { cn } from '@/lib/utils';
import {
  ASSIGNABLE_ROLES,
  type BranchListItem,
  PERMISSIONS,
  PERMISSION_LABELS,
  type Permission,
  ROLE_DEFAULT_PERMISSIONS,
  type StaffMember,
  type StaffRole,
  staffProfileSchema,
} from '@/shared';
import { HelpTip } from '@/components/help-tip';

export function StaffSheet({
  member,
  branches,
  onClose,
}: {
  member: StaffMember | null;
  branches: BranchListItem[];
  onClose: () => void;
}) {
  const t = useTranslations('staff.edit');
  const tr = useTranslations('roles');
  return (
    <Sheet open={!!member} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        {member ? (
          <>
            <SheetHeader>
              <SheetTitle>{t('title', { name: member.fullName })}</SheetTitle>
              <SheetDescription>
                {tr(member.role)} · {member.email}
                {member.phone ? ` · ${formatPhone(member.phone)}` : null}
              </SheetDescription>
            </SheetHeader>
            <Tabs defaultValue="access" className="px-4 pb-6">
              <TabsList>
                <TabsTrigger value="access">{t('access')}</TabsTrigger>
                <TabsTrigger value="profile">{t('profile')}</TabsTrigger>
              </TabsList>
              <TabsContent value="access" className="pt-4">
                <AccessForm key={member.id} member={member} branches={branches} />
              </TabsContent>
              <TabsContent value="profile" className="pt-4">
                <ProfileForm key={member.id} staffId={member.id} />
              </TabsContent>
            </Tabs>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}

/* ─── Access: role, branch, sign-in, permissions ──────────────────────────── */

function AccessForm({ member, branches }: { member: StaffMember; branches: BranchListItem[] }) {
  const t = useTranslations('staff.edit');
  const ts = useTranslations('staff');
  const tr = useTranslations('roles');
  const th = useTranslations('help');
  const mine = useMe().data?.permissions ?? [];
  const update = useUpdateStaff();
  const locked = member.role === 'OWNER' || member.isYou;

  const [role, setRole] = useState<StaffRole>(member.role);
  const [branchId, setBranchId] = useState<string | null>(member.branch?.id ?? null);
  const [active, setActive] = useState(member.status === 'ACTIVE');
  // Stored as differences from the role's defaults, exactly like the backend.
  const [grants, setGrants] = useState(new Set(member.grants as Permission[]));
  const [revokes, setRevokes] = useState(new Set(member.revokes as Permission[]));

  const defaults = new Set(ROLE_DEFAULT_PERMISSIONS[role]);
  const allowed = (p: Permission) => (defaults.has(p) && !revokes.has(p)) || grants.has(p);

  const toggle = (p: Permission) => {
    if (defaults.has(p)) {
      const next = new Set(revokes);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      setRevokes(next);
    } else {
      const next = new Set(grants);
      if (next.has(p)) next.delete(p);
      else next.add(p);
      setGrants(next);
    }
  };

  const changeRole = (next: StaffRole) => {
    const d = new Set(ROLE_DEFAULT_PERMISSIONS[next]);
    // keep only differences that still mean something for the new role
    setGrants(new Set([...grants].filter((p) => !d.has(p))));
    setRevokes(new Set([...revokes].filter((p) => d.has(p))));
    setRole(next);
  };

  const save = () =>
    update.mutate(
      {
        id: member.id,
        body: {
          role: role as (typeof ASSIGNABLE_ROLES)[number],
          branchId,
          status: active ? 'ACTIVE' : 'DISABLED',
          grants: [...grants],
          revokes: [...revokes],
        },
      },
      {
        onSuccess: () => toast.success(t('saved')),
        onError: (err) => toast.error(errorMessage(err)),
      },
    );

  const needsBranch = role === 'RECEPTIONIST' && branches.length > 1;
  const missingBranch = needsBranch && !branchId;

  return (
    <FieldGroup>
      {member.needsBranch ? (
        <PrerequisiteAlert title={t('needsBranchTitle')}>{t('needsBranchBody')}</PrerequisiteAlert>
      ) : null}
      {locked ? (
        <Alert variant="info">
          <Lock />
          <AlertDescription>{member.role === 'OWNER' ? t('ownerLocked') : t('selfLocked')}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="staff-role" className="flex items-center gap-1">
            {t('role')} <HelpTip>{th('staff.roles')}</HelpTip>
          </FieldLabel>
          <Select value={role} onValueChange={(v) => changeRole(v as StaffRole)} disabled={locked}>
            <SelectTrigger id="staff-role" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(member.role === 'OWNER' ? ['OWNER' as const] : ASSIGNABLE_ROLES).map((r) => (
                <SelectItem key={r} value={r}>
                  {tr(r)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
        <Field data-invalid={missingBranch}>
          <FieldLabel htmlFor="staff-branch" className="flex items-center gap-1">
            {t('branch')}
          </FieldLabel>
          <Select
            value={branchId ?? (needsBranch ? '' : 'all')}
            onValueChange={(v) => setBranchId(v === 'all' ? null : v)}
            disabled={locked}
          >
            <SelectTrigger id="staff-branch" className="w-full">
              <SelectValue placeholder={ts('chooseBranch')} />
            </SelectTrigger>
            <SelectContent>
              {needsBranch ? null : <SelectItem value="all">{ts('allBranches')}</SelectItem>}
              {branches.map((b) => (
                <SelectItem key={b.id} value={b.id}>
                  {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {needsBranch ? (
            <FieldDescription
              className={missingBranch ? 'font-semibold text-warning-soft-foreground' : undefined}
            >
              {ts('receptionistBranch')}
            </FieldDescription>
          ) : null}
        </Field>
      </div>

      <Field orientation="horizontal">
        <FieldContent>
          <FieldLabel htmlFor="staff-active">{t('status')}</FieldLabel>
          <FieldDescription>{t('statusHint')}</FieldDescription>
        </FieldContent>
        <Switch id="staff-active" checked={active} onCheckedChange={setActive} disabled={locked} />
      </Field>

      <div className="space-y-2">
        <p className="flex items-center gap-1 font-bold">{t('permissions')}</p>
        <p className="text-caption text-muted-foreground">{t('permissionsHint')}</p>
        <ul className="divide-y overflow-hidden rounded-xl border">
          {PERMISSIONS.map((p) => {
            const on = member.role === 'OWNER' || allowed(p);
            const changed = grants.has(p) ? 'added' : revokes.has(p) ? 'removed' : null;
            // the backend refuses to hand out permissions the editor doesn't have
            const cantGrant = !on && !mine.includes(p);
            return (
              <li key={p}>
                <label
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 text-sm',
                    locked || cantGrant
                      ? 'cursor-not-allowed opacity-60'
                      : 'cursor-pointer hover:bg-muted/50',
                  )}
                  title={cantGrant ? t('cantGrant') : undefined}
                >
                  <Checkbox checked={on} onCheckedChange={() => toggle(p)} disabled={locked || cantGrant} />
                  <span className="flex-1">{PERMISSION_LABELS[p]}</span>
                  {changed ? (
                    <Badge
                      variant={changed === 'added' ? 'info' : 'warning'}
                      className="h-5 text-[0.6875rem]"
                    >
                      {t(changed)}
                    </Badge>
                  ) : null}
                </label>
              </li>
            );
          })}
        </ul>
      </div>

      {locked ? null : (
        <Button
          loading={update.isPending}
          disabled={missingBranch && !locked}
          onClick={save}
          className="w-full"
        >
          {t('save')}
        </Button>
      )}
    </FieldGroup>
  );
}

/* ─── HR details ──────────────────────────────────────────────────────────── */

type ProfileIn = z.input<typeof staffProfileSchema>;
type ProfileOut = z.output<typeof staffProfileSchema>;

function ProfileForm({ staffId }: { staffId: string }) {
  const t = useTranslations('staff.profile');
  const { data, isPending } = useStaffProfile(staffId);
  const save = useSaveStaffProfile();
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ProfileIn, unknown, ProfileOut>({ resolver: zodResolver(staffProfileSchema) });

  useEffect(() => {
    if (!data) return;
    reset({
      jobTitle: data.jobTitle ?? '',
      employeeNumber: data.employeeNumber ?? '',
      startDate: data.startDate ?? '',
      endDate: data.endDate ?? '',
      emergencyContactName: data.emergencyContactName ?? '',
      emergencyContactPhone: data.emergencyContactPhone ? formatPhone(data.emergencyContactPhone) : '',
      notes: data.notes ?? '',
    });
  }, [data, reset]);

  if (isPending) return <Skeleton className="h-64 rounded-xl" />;

  const submit = handleSubmit(async (values) => {
    try {
      await save.mutateAsync({ id: staffId, body: values });
      toast.success(t('saved'));
    } catch (err) {
      applyServerErrors(err, setError);
    }
  });

  return (
    <form onSubmit={submit} noValidate>
      <FieldGroup>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="hr-title">{t('jobTitle')}</FieldLabel>
            <Input id="hr-title" {...register('jobTitle')} />
          </Field>
          <Field>
            <FieldLabel htmlFor="hr-number">{t('employeeNumber')}</FieldLabel>
            <Input id="hr-number" {...register('employeeNumber')} />
          </Field>
          <Field data-invalid={!!errors.startDate}>
            <FieldLabel htmlFor="hr-start">{t('startDate')}</FieldLabel>
            <Input id="hr-start" type="date" {...register('startDate')} />
            <FieldError errors={[errors.startDate]} />
          </Field>
          <Field data-invalid={!!errors.endDate}>
            <FieldLabel htmlFor="hr-end">{t('endDate')}</FieldLabel>
            <Input id="hr-end" type="date" {...register('endDate')} />
            <FieldError errors={[errors.endDate]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="hr-ec-name">{t('emergencyName')}</FieldLabel>
            <Input id="hr-ec-name" {...register('emergencyContactName')} />
          </Field>
          <Field data-invalid={!!errors.emergencyContactPhone}>
            <FieldLabel htmlFor="hr-ec-phone">{t('emergencyPhone')}</FieldLabel>
            <PhoneInput id="hr-ec-phone" {...register('emergencyContactPhone')} />
            <FieldError errors={[errors.emergencyContactPhone]} />
          </Field>
        </div>
        <Field>
          <FieldLabel htmlFor="hr-notes">{t('notes')}</FieldLabel>
          <Textarea id="hr-notes" rows={3} {...register('notes')} />
        </Field>
        <FormError message={errors.root?.server?.message} />
        <Button type="submit" loading={isSubmitting} className="w-full">
          {t('save')}
        </Button>
      </FieldGroup>
    </form>
  );
}
