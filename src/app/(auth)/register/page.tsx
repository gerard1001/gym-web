import type { Metadata } from 'next';

import { RegisterForm } from './register-form';

export const metadata: Metadata = {
  title: 'Register your gym',
  description: 'Start managing members, memberships and payments for your gym in Rwanda.',
};

export default function RegisterPage() {
  return <RegisterForm />;
}
