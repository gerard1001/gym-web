import type { Metadata } from 'next';

import { NewMember } from './new-member';

export const metadata: Metadata = { title: 'Add a member' };

export default function NewMemberPage() {
  return <NewMember />;
}
