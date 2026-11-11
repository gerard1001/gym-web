import type { Metadata } from 'next';

import { SelectGym } from './select-gym';

export const metadata: Metadata = { title: 'Choose a gym' };

export default function SelectGymPage() {
  return <SelectGym />;
}
