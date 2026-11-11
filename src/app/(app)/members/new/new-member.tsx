'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { PageHeader } from '@/components/page-header';
import { useCreateMember } from '@/features/members/queries';

import { MemberForm, type MemberFormOut } from '../_components/member-form';

export function NewMember() {
  const t = useTranslations('memberForm');
  const router = useRouter();
  const create = useCreateMember();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t('newTitle')} description={t('newSubtitle')} />
      <MemberForm
        submitLabel={t('submitNew')}
        onCancel={() => router.back()}
        onSubmit={async (values) => {
          const { id } = await create.mutateAsync(values as MemberFormOut);
          toast.success(t('created', { name: values.fullName ?? '' }));
          router.replace(`/members/${id}`);
        }}
      />
    </div>
  );
}
