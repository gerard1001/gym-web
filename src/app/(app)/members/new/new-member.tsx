'use client';

import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { parseAsString, useQueryStates } from 'nuqs';
import { toast } from 'sonner';

import { PageHeader } from '@/components/page-header';
import { useCreateMember } from '@/features/members/queries';

import { MemberForm, type MemberFormOut } from '../_components/member-form';

export function NewMember() {
  const t = useTranslations('memberForm');
  const router = useRouter();
  const create = useCreateMember();
  // e.g. from an event sign-up: "Add as member" → ?name=…&phone=…&email=…
  const [{ name, phone, email }] = useQueryStates({
    name: parseAsString.withDefault(''),
    phone: parseAsString.withDefault(''),
    email: parseAsString.withDefault(''),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <PageHeader title={t('newTitle')} description={t('newSubtitle')} />
      <MemberForm
        defaultValues={{
          ...(name ? { fullName: name } : {}),
          ...(phone ? { phone } : {}),
          ...(email ? { email } : {}),
        }}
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
