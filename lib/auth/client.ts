'use client';

import { createAuthClient } from '@neondatabase/auth/next';

/** One browser auth client for every auth consumer in the app. */
export const authClient = createAuthClient();
