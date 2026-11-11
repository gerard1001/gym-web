import type { Metadata } from 'next';

import { DiscountsPage } from './discounts-page';

export const metadata: Metadata = { title: 'Discounts & promotions' };

export default function Page() {
  return <DiscountsPage />;
}
