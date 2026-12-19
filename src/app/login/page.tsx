import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/LoginForm';

export const metadata: Metadata = { title: 'Sign in' };

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-white">
      <LoginForm />
    </div>
  );
}
