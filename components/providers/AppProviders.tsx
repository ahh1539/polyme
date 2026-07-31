'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { CharacterRosterSync } from '@/components/characters/CharacterRosterSync';

export function AppProviders({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <CharacterRosterSync />
      {children}
    </AuthProvider>
  );
}
