import type { Metadata } from 'next';

import { GroupSale } from './group-sale';

export const metadata: Metadata = { title: 'Sell memberships to a group' };

export default function Page() {
  return <GroupSale />;
}
