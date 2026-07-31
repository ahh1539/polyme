'use client';

import type { ReactNode } from 'react';
import { useAuth } from './AuthProvider';

export function AuthGate({
  children,
  fallback,
  loading,
}: {
  children: ReactNode;
  fallback: ReactNode;
  loading?: ReactNode;
}) {
  const { status } = useAuth();
  if (status === 'loading') return <>{loading ?? fallback}</>;
  if (status !== 'signed-in') return <>{fallback}</>;
  return <>{children}</>;
}
