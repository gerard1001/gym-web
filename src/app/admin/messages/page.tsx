import type { Metadata } from 'next';

import { ContactInbox } from './contact-inbox';

export const metadata: Metadata = { title: 'Messages · Admin', robots: { index: false } };

export default function Page() {
  return <ContactInbox />;
}
