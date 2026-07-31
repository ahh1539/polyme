import { describe, expect, it } from 'vitest'
import {
  decodeAvatarPayload,
  decodeSharePayload,
  encodeAvatarPayload,
  encodeSharePayload,
} from '@/lib/share/codec'
import type { QuickStats } from '@/lib/avatar/types'
import type { SharePayload } from '@/lib/share/codec'
import { SIM_VERSION } from '@/lib/sim'

const validPayload: SharePayload = {
  seed: 'share-seed',
  scenario: 'gorillas',
  arena: 'plains',
  cloneCount: 12,
  battleMode: 'hybrid',
  avatar: {
    name: 'Riley',
    heightCm: 180,
    build: 'average',
    age: 31,
    bodyType: 'brick',
    fitness: 'active',
    traits: ['caffeinated', 'clumsy'],
    skinTone: '#c68642',
    hairStyle: 'short',
    hairColor: '#2f1b0c',
    outfitColor: '#06d6a0',
  },
}

function encodeRaw(value: unknown): string {
  return encodeSharePayload(value as SharePayload)
}

describe('share payload codec', () => {
  it('preserves valid full payloads through encode/decode', () => {
    expect(decodeSharePayload(encodeSharePayload(validPayload))).toStrictEqual({
      ...validPayload,
      v: SIM_VERSION,
    })

    const minimal: SharePayload = {
      scenario: 'gorillas',
      arena: 'city',
      avatar: {},
    }
    expect(decodeSharePayload(encodeSharePayload(minimal))).toStrictEqual({
      ...minimal,
      v: SIM_VERSION,
    })
  })

  it('stamps SIM_VERSION and still decodes versionless (v0) payloads', () => {
    const encoded = encodeSharePayload(validPayload)
    const decoded = decodeSharePayload(encoded)
    expect(decoded?.v).toBe(SIM_VERSION)

    // Legacy links omit `v` entirely — treat as version 0.
    const legacyJson = JSON.stringify({
      seed: validPayload.seed,
      scenario: validPayload.scenario,
      arena: validPayload.arena,
      cloneCount: validPayload.cloneCount,
      battleMode: validPayload.battleMode,
      avatar: validPayload.avatar,
    })
    const legacyEncoded = Buffer.from(legacyJson, 'utf8')
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '')
    expect(decodeSharePayload(legacyEncoded)).toStrictEqual({
      ...validPayload,
      v: 0,
    })
  })

  it('rejects malformed full SharePayload shapes', () => {
    const malformed: unknown[] = [
      null,
      [],
      {},
      { ...validPayload, scenario: 42 },
      { ...validPayload, arena: 'moon' },
      { scenario: 'gorillas', arena: 'plains' },
      { ...validPayload, avatar: null },
      { ...validPayload, avatar: [] },
      { ...validPayload, seed: 42 },
      { ...validPayload, cloneCount: '12' },
      { ...validPayload, battleMode: 'manual' },
    ]

    for (const value of malformed) {
      expect(decodeSharePayload(encodeRaw(value))).toBeNull()
    }
  })

  it('rejects every malformed enum-like QuickStats field', () => {
    const malformedEnums: Array<[keyof QuickStats, unknown]> = [
      ['build', 'giant'],
      ['bodyType', 'sphere'],
      ['fitness', 'superhuman'],
      ['traits', ['not-a-trait']],
      ['hairStyle', 'rainbow'],
    ]

    for (const [field, value] of malformedEnums) {
      const payload = {
        ...validPayload,
        avatar: { ...validPayload.avatar, [field]: value },
      }
      expect(decodeSharePayload(encodeRaw(payload))).toBeNull()
    }

    expect(
      decodeSharePayload(
        encodeRaw({
          ...validPayload,
          avatar: { ...validPayload.avatar, traits: ['clumsy', 'clumsy'] },
        }),
      ),
    ).toBeNull()
  })

  it('validates enum-like fields in compact avatar payloads too', () => {
    const compactEnums: Array<[keyof QuickStats, unknown]> = [
      ['build', 'giant'],
      ['bodyType', 'sphere'],
      ['fitness', 'superhuman'],
      ['traits', ['not-a-trait']],
      ['hairStyle', 'rainbow'],
    ]

    for (const [field, value] of compactEnums) {
      const quick = { [field]: value } as Partial<QuickStats>
      expect(decodeAvatarPayload(encodeAvatarPayload(quick))).toBeNull()
    }

    const quick: Partial<QuickStats> = {
      build: 'slim',
      bodyType: 'lanky',
      fitness: 'beast',
      traits: ['stubborn'],
      hairStyle: 'bun',
    }
    expect(
      decodeAvatarPayload(
        encodeAvatarPayload(quick, { cloneCount: 8, battleMode: 'auto' }),
      ),
    ).toStrictEqual({ quick, cloneCount: 8, battleMode: 'auto' })
  })

  it('enforces quick-stat ranges, integer fields, names, and hex colors', () => {
    const malformedQuick: Partial<QuickStats>[] = [
      { name: '   ' },
      { name: 'x'.repeat(49) },
      { heightCm: 139 },
      { heightCm: 211 },
      { heightCm: 180.5 },
      { age: 4 },
      { age: 101 },
      { age: 30.25 },
      { skinTone: 'red' },
      { hairColor: '#fff' },
      { outfitColor: '#06d6a0; background:red' },
    ]

    for (const quick of malformedQuick) {
      expect(decodeAvatarPayload(encodeAvatarPayload(quick))).toBeNull()
      expect(
        decodeSharePayload(
          encodeRaw({ ...validPayload, avatar: quick }),
        ),
      ).toBeNull()
    }

    expect(
      decodeAvatarPayload(encodeAvatarPayload({ name: '  Riley  ' })),
    ).toStrictEqual({ quick: { name: 'Riley' } })
  })

  it('rejects unsafe battle metadata and oversized data before decoding', () => {
    for (const cloneCount of [0, 1.5, 81, Number.NaN]) {
      expect(
        decodeAvatarPayload(encodeAvatarPayload({}, { cloneCount })),
      ).toBeNull()
      expect(
        decodeSharePayload(encodeRaw({ ...validPayload, cloneCount })),
      ).toBeNull()
    }

    expect(
      decodeSharePayload(
        encodeRaw({ ...validPayload, scenario: 'x'.repeat(65) }),
      ),
    ).toBeNull()
    expect(
      decodeSharePayload(encodeRaw({ ...validPayload, seed: 'x'.repeat(129) })),
    ).toBeNull()

    const oversizedEncoded = 'A'.repeat(8_193)
    expect(decodeAvatarPayload(oversizedEncoded)).toBeNull()
    expect(decodeSharePayload(oversizedEncoded)).toBeNull()
    expect(decodeAvatarPayload('A')).toBeNull()
    expect(decodeSharePayload('A')).toBeNull()
  })
})
