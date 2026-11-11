import type { Metadata } from 'next';

import { InvoiceDetailPage } from './invoice-detail';

export const metadata: Metadata = { title: 'Invoice' };

export default function Page() {
  return <InvoiceDetailPage />;
}
