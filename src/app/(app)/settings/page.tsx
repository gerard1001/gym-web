import type { Metadata } from 'next';

import { SettingsPage } from './settings-page';

export const metadata: Metadata = { title: 'Gym settings' };

export default function Page() {
  return <SettingsPage />;
}
