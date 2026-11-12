import type { Metadata } from 'next';
import { Suspense } from 'react';

import { Skeleton } from '@/components/ui/skeleton';

import { ContactForm } from './contact-form';

export const metadata: Metadata = {
  title: 'Contact us',
  description: 'Questions about GymDesk, putting your gym online, or support: write to us.',
};

export default function Page() {
  return (
    <div className="mx-auto max-w-2xl space-y-6 px-4 py-12 sm:px-6">
      <Suspense fallback={<Skeleton className="h-[32rem] rounded-2xl" />}>
        <ContactForm />
      </Suspense>
    </div>
  );
}
