'use client';

import type { AvatarConfig } from '@/lib/avatar/types';
import type { CharacterDto } from './types';

export class CharacterApiError extends Error {
  readonly status: number;
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'CharacterApiError';
    this.status = status;
    this.code = code;
  }
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: 'same-origin',
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    let message = 'Character roster request failed.';
    let code: string | undefined;
    try {
      const payload = (await response.json()) as {
        error?: unknown;
        code?: unknown;
      };
      if (typeof payload.error === 'string' && payload.error.trim()) {
        message = payload.error.trim();
      }
      if (typeof payload.code === 'string') code = payload.code;
    } catch {
      // Keep the stable fallback when the response isn't JSON.
    }
    throw new CharacterApiError(message, response.status, code);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export function listCharacters(): Promise<{ characters: CharacterDto[] }> {
  return request('/api/characters');
}

export function createCharacter(input: {
  sourceKey: string;
  name: string;
  config: AvatarConfig;
}): Promise<CharacterDto> {
  return request('/api/characters', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export function updateCharacter(
  cloudId: string,
  input: { name: string; config: AvatarConfig },
): Promise<CharacterDto> {
  return request(`/api/characters/${encodeURIComponent(cloudId)}`, {
    method: 'PATCH',
    body: JSON.stringify(input),
  });
}

export function deleteCharacter(cloudId: string): Promise<void> {
  return request(`/api/characters/${encodeURIComponent(cloudId)}`, {
    method: 'DELETE',
  });
}

export function syncCharacters(
  characters: Array<{ sourceKey: string; name: string; config: AvatarConfig }>,
): Promise<{ characters: CharacterDto[] }> {
  return request('/api/characters/sync', {
    method: 'POST',
    body: JSON.stringify({ characters }),
  });
}
