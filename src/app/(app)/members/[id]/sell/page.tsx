import type { Metadata } from 'next';

import { SellMembership } from './sell-membership';

export const metadata: Metadata = { title: 'Sell a membership' };

export default function SellPage() {
  return <SellMembership />;
}
