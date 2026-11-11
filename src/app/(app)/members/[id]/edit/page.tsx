import type { Metadata } from 'next';

import { EditMember } from './edit-member';

export const metadata: Metadata = { title: 'Edit member' };

export default function EditMemberPage() {
  return <EditMember />;
}
