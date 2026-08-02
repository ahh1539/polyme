import { describe, expect, it } from 'vitest'
import { avatarToMeshParams, defaultQuickStats } from '@/lib/avatar'
import {
  ENEMY_DEFS,
  getEnemyVisualRawHeight,
  getEnemyVisualScale,
} from '@/lib/enemies'

describe('battle model scaling', () => {
  it('turns entered character height into a uniform render scale', () => {
    const base = defaultQuickStats()
    const short = avatarToMeshParams({ ...base, heightCm: 140 })
    const average = avatarToMeshParams({ ...base, heightCm: 175 })
    const tall = avatarToMeshParams({ ...base, heightCm: 210 })

    expect(short.heightScale).toBeCloseTo(0.8)
    expect(average.heightScale).toBeCloseTo(1)
    expect(tall.heightScale).toBeCloseTo(1.2)
    expect(short.heightScale).toBeLessThan(average.heightScale!)
    expect(average.heightScale).toBeLessThan(tall.heightScale!)
  })

  it('normalizes every enemy blueprint to its declared standing height', () => {
    for (const def of ENEMY_DEFS) {
      const rawHeight = getEnemyVisualRawHeight(def.visual)
      const scale = getEnemyVisualScale(def.visual)

      expect(rawHeight, `${def.kind} raw height`).toBeGreaterThan(0)
      expect(scale, `${def.kind} scale`).toBeGreaterThan(0)
      expect(rawHeight * scale, `${def.kind} rendered height`).toBeCloseTo(
        def.visual.targetHeight,
        6,
      )
    }
  })

  it('keeps the NBA athlete visibly above the tall end of the PolyMe range', () => {
    const athlete = ENEMY_DEFS.find((def) => def.kind === 'athlete')
    expect(athlete?.visual.targetHeight).toBeGreaterThan(1.2)
  })
})
