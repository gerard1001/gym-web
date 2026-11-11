import type { Metadata } from 'next';

import { InvoicePrint } from './invoice-print';

export const metadata: Metadata = { title: 'Invoice' };

export default function Page() {
  return <InvoicePrint />;
}
