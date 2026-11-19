import type { Metadata } from 'next';

import { AdminOverview } from './overview';

export const metadata: Metadata = { title: 'Overview · Admin', robots: { index: false } };

export default function Page() {
  return <AdminOverview />;
}
