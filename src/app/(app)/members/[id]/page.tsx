import type { Metadata } from 'next';

import { MemberProfile } from './member-profile';

export const metadata: Metadata = { title: 'Member' };

export default function MemberPage() {
  return <MemberProfile />;
}
