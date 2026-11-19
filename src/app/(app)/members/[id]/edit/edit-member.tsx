'use client';

import { useParams, useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { PageHeader } from '@/components/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { useMember, useUpdateMember } from '@/features/members/queries';
import { formatPhone } from '@/lib/format';

import { MemberForm } from '../../_components/member-form';

export function EditMember() {
  const t = useTranslations('memberForm');
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: member } = useMember(id);
  const update = useUpdateMember(id);

  if (!member) return <Skeleton className="h-[32rem] rounded-2xl" />;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t('editTitle', { name: member.fullName })} />
      <MemberForm
        memberId={member.id}
        submitLabel={t('submitEdit')}
        defaultValues={{
          fullName: member.fullName,
          phone: formatPhone(member.phone),
          email: member.email ?? '',
          gender: member.gender,
          dateOfBirth: member.dateOfBirth ?? '',
          address: member.address ?? '',
          emergencyContactName: member.emergencyContactName ?? '',
          emergencyContactPhone: member.emergencyContactPhone
            ? formatPhone(member.emergencyContactPhone)
            : '',
          notes: member.notes ?? '',
          language: member.language,
        }}
        onCancel={() => router.back()}
        onSubmit={async ({ registrationDate: _r, ...changed }) => {
          const { confirmDuplicate, ...fields } = changed;
          if (Object.keys(fields).length) await update.mutateAsync({ ...fields, confirmDuplicate });
          toast.success(t('saved'));
          router.replace(`/members/${id}`);
        }}
      />
    </div>
  );
}
