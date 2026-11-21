import type { Metadata } from 'next';
import { Suspense } from 'react';

import { BranchesPage } from './branches-page';

export const metadata: Metadata = { title: 'Branches' };

export default function Page() {
  // reads ?branch=&tab=&edit= (nuqs), so it renders inside Suspense
  return (
    <Suspense>
      <BranchesPage />
    </Suspense>
  );
}
