import type { Metadata } from 'next';

import { OnboardingLocation } from './onboarding-location';

export const metadata: Metadata = { title: 'Set up your gym' };

export default function OnboardingPage() {
  return <OnboardingLocation />;
}
