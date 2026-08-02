import { describe, expect, it } from 'vitest'
import { computeCombatAttrs, defaultAvatarConfig } from '@/lib/avatar'
import { runBattle } from '@/lib/sim'

describe('allied social squads', () => {
  it('simulates distinct friendly waves deterministically', () => {
    const you = defaultAvatarConfig()
    const friend = {
      ...defaultAvatarConfig(),
      quick: {
        ...defaultAvatarConfig().quick,
        name: 'Friend',
        outfitColor: '#ef476f',
        fitness: 'beast' as const,
      },
    }
    const options = {
      seed: 'squad-seed',
      playerAttrs: computeCombatAttrs(you),
      playerCount: 4,
      playerName: 'You',
      playerWaves: [
        { id: 'self', name: 'You', count: 4, attrs: computeCombatAttrs(you) },
        { id: 'friend', name: 'Friend', count: 3, attrs: computeCombatAttrs(friend) },
      ],
      enemies: [
        {
          kind: 'goose',
          name: 'The Goose',
          count: 1,
          attrs: { power: 48, speed: 64, stamina: 38, grit: 30, chaos: 68, crit: 18 },
        },
      ],
      arenaId: 'park' as const,
    }

    const first = runBattle(options)
    const replay = runBattle(options)
    const players = first.units.filter((unit) => unit.team === 'player')

    expect(players).toHaveLength(7)
    expect(new Set(players.map((unit) => unit.squadId))).toEqual(
      new Set(['self', 'friend']),
    )
    expect(first.events.filter((event) => event.type === 'spawn')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ payload: expect.objectContaining({ squadId: 'self' }) }),
        expect.objectContaining({ payload: expect.objectContaining({ squadId: 'friend' }) }),
      ]),
    )
    expect(replay).toEqual(first)
  })
})
