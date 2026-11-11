import type { Metadata } from 'next';

import { GroupProfile } from './group-profile';

export const metadata: Metadata = { title: 'Group' };

export default function Page() {
  return <GroupProfile />;
}
