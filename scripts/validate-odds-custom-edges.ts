import { defaultAvatarConfig } from '@/lib/avatar'
import { buildBattleOptions, estimateOdds } from '@/lib/battle/options'
import type { CustomEnemyPick } from '@/lib/scenarios'
import { runBattle } from '@/lib/sim'
import type { ArenaId } from '@/lib/arenas/types'

const SAMPLE_COUNT = 250
const FAIL_ABS_ERROR = 0.2
const ARENA_SHIFT_THRESHOLD = 0.08

type CaseResult = {
  label: string
  customEnemies: CustomEnemyPick[]
  cloneCount: number
  arenaId: ArenaId
  predictedOdds: number
  empiricalWinRate: number
  absError: number
  playerWins: number
  enemyWins: number
  draws: number
  sampleCount: number
  failWrongSide: boolean
  failAbsError: boolean
  fail: boolean
}

type ArenaResult = {
  arenaId: ArenaId
  predictedOdds: number
  empiricalWinRate: number
  playerWins: number
  enemyWins: number
  draws: number
}

type OddsAlignmentCheck = {
  label: string
  hudOdds: number
  runBattleOdds: number
  match: boolean
}

function runSimulations(
  options: NonNullable<ReturnType<typeof buildBattleOptions>>,
  sampleCount: number,
  seedPrefix: string,
): Pick<
  CaseResult,
  'empiricalWinRate' | 'playerWins' | 'enemyWins' | 'draws' | 'sampleCount'
> {
  let playerWins = 0
  let enemyWins = 0
  let draws = 0

  for (let i = 0; i < sampleCount; i++) {
    const result = runBattle({
      ...options,
      seed: `${seedPrefix}-${i}`,
    })
    if (result.winner === 'player') playerWins++
    else if (result.winner === 'enemy') enemyWins++
    else draws++
  }

  return {
    playerWins,
    enemyWins,
    draws,
    sampleCount,
    empiricalWinRate: playerWins / sampleCount,
  }
}

function evaluateCase(args: {
  label: string
  customEnemies: CustomEnemyPick[]
  cloneCount?: number
  arenaId?: ArenaId
  sampleCount?: number
}): CaseResult {
  const avatar = defaultAvatarConfig()
  const cloneCount = args.cloneCount ?? 20
  const arenaId = args.arenaId ?? 'plains'
  const sampleCount = args.sampleCount ?? SAMPLE_COUNT

  const options = buildBattleOptions({
    scenarioId: 'custom',
    arenaId,
    cloneCount,
    seed: 'validate-odds',
    avatar,
    customEnemies: args.customEnemies,
  })
  if (!options) {
    throw new Error(`Failed to build battle options for ${args.label}`)
  }

  const predictedOdds = estimateOdds(
    options.playerAttrs,
    options.playerCount,
    options.enemies,
  )

  const sim = runSimulations(
    options,
    sampleCount,
    `validate-custom-${args.label.replace(/\s+/g, '-')}`,
  )

  const absError = Math.abs(predictedOdds - sim.empiricalWinRate)
  const failWrongSide =
    (predictedOdds >= 0.5 && sim.empiricalWinRate < 0.5) ||
    (predictedOdds < 0.5 && sim.empiricalWinRate >= 0.5)
  const failAbsError = absError > FAIL_ABS_ERROR
  const fail = failWrongSide || failAbsError

  return {
    label: args.label,
    customEnemies: args.customEnemies,
    cloneCount,
    arenaId,
    predictedOdds: round4(predictedOdds),
    empiricalWinRate: round4(sim.empiricalWinRate),
    absError: round4(absError),
    playerWins: sim.playerWins,
    enemyWins: sim.enemyWins,
    draws: sim.draws,
    sampleCount: sim.sampleCount,
    failWrongSide,
    failAbsError,
    fail,
  }
}

function round4(n: number): number {
  return Math.round(n * 10_000) / 10_000
}

function findNearEvenMatchup(): {
  label: string
  customEnemies: CustomEnemyPick[]
  predictedOdds: number
} {
  const avatar = defaultAvatarConfig()
  const cloneCount = 20
  let best: {
    label: string
    customEnemies: CustomEnemyPick[]
    predictedOdds: number
    distanceFromHalf: number
  } | null = null

  for (let gorillas = 1; gorillas <= 12; gorillas++) {
    const customEnemies: CustomEnemyPick[] = [{ kind: 'gorilla', count: gorillas }]
    const options = buildBattleOptions({
      scenarioId: 'custom',
      arenaId: 'plains',
      cloneCount,
      seed: 'validate-odds',
      avatar,
      customEnemies,
    })
    if (!options) continue

    const predictedOdds = estimateOdds(
      options.playerAttrs,
      options.playerCount,
      options.enemies,
    )
    if (predictedOdds < 0.35 || predictedOdds > 0.65) continue

    const distanceFromHalf = Math.abs(predictedOdds - 0.5)
    const label = `near-even: 20 clones vs ${gorillas} gorilla(s)`
    if (!best || distanceFromHalf < best.distanceFromHalf) {
      best = { label, customEnemies, predictedOdds, distanceFromHalf }
    }
  }

  if (best) return best

  for (let athletes = 1; athletes <= 8; athletes++) {
    const customEnemies: CustomEnemyPick[] = [{ kind: 'athlete', count: athletes }]
    const options = buildBattleOptions({
      scenarioId: 'custom',
      arenaId: 'plains',
      cloneCount,
      seed: 'validate-odds',
      avatar,
      customEnemies,
    })
    if (!options) continue

    const predictedOdds = estimateOdds(
      options.playerAttrs,
      options.playerCount,
      options.enemies,
    )
    if (predictedOdds < 0.35 || predictedOdds > 0.65) continue

    const distanceFromHalf = Math.abs(predictedOdds - 0.5)
    const label = `near-even: 20 clones vs ${athletes} athlete(s)`
    if (!best || distanceFromHalf < best.distanceFromHalf) {
      best = { label, customEnemies, predictedOdds, distanceFromHalf }
    }
  }

  if (best) return best

  return {
    label: 'near-even fallback: 20 clones vs 4 gorillas',
    customEnemies: [{ kind: 'gorilla', count: 4 }],
    predictedOdds: 0.5,
  }
}

function runArenaSensitivity(): {
  label: string
  predictedOddsByArena: Record<ArenaId, number>
  predictedOddsIdentical: boolean
  arenas: ArenaResult[]
  maxEmpiricalSpread: number
  arenaShiftFlag: boolean
} {
  const avatar = defaultAvatarConfig()
  const cloneCount = 20
  const customEnemies: CustomEnemyPick[] = [{ kind: 'gorilla', count: 10 }]
  const arenaIds: ArenaId[] = ['plains', 'park', 'city']

  const predictedOddsByArena = Object.create(null) as Record<ArenaId, number>
  const arenas: ArenaResult[] = []

  for (const arenaId of arenaIds) {
    const options = buildBattleOptions({
      scenarioId: 'custom',
      arenaId,
      cloneCount,
      seed: 'validate-odds',
      avatar,
      customEnemies,
    })
    if (!options) throw new Error('Failed arena sensitivity setup')

    const predictedOdds = estimateOdds(
      options.playerAttrs,
      options.playerCount,
      options.enemies,
    )
    predictedOddsByArena[arenaId] = round4(predictedOdds)

    const sim = runSimulations(
      options,
      SAMPLE_COUNT,
      `validate-arena-${arenaId}`,
    )
    arenas.push({
      arenaId,
      predictedOdds: round4(predictedOdds),
      empiricalWinRate: round4(sim.empiricalWinRate),
      playerWins: sim.playerWins,
      enemyWins: sim.enemyWins,
      draws: sim.draws,
    })
  }

  const predictedValues = arenaIds.map((id) => predictedOddsByArena[id])
  const predictedOddsIdentical = predictedValues.every((v) => v === predictedValues[0])

  const empiricalRates = arenas.map((a) => a.empiricalWinRate)
  const maxEmpiricalSpread =
    Math.max(...empiricalRates) - Math.min(...empiricalRates)

  const arenaShiftFlag =
    predictedOddsIdentical && maxEmpiricalSpread > ARENA_SHIFT_THRESHOLD

  return {
    label: '20 casual clones vs 10 gorillas (arena sensitivity)',
    predictedOddsByArena,
    predictedOddsIdentical,
    arenas,
    maxEmpiricalSpread: round4(maxEmpiricalSpread),
    arenaShiftFlag,
  }
}

function verifyOddsAlignment(): OddsAlignmentCheck[] {
  const avatar = defaultAvatarConfig()
  const samples: Array<{
    label: string
    customEnemies: CustomEnemyPick[]
    cloneCount: number
    arenaId: ArenaId
  }> = [
    {
      label: '5 gorillas default custom',
      customEnemies: [{ kind: 'gorilla', count: 5 }],
      cloneCount: 20,
      arenaId: 'plains',
    },
    {
      label: '1 bear',
      customEnemies: [{ kind: 'bear', count: 1 }],
      cloneCount: 20,
      arenaId: 'plains',
    },
    {
      label: '1 goose park',
      customEnemies: [{ kind: 'goose', count: 1 }],
      cloneCount: 20,
      arenaId: 'park',
    },
    {
      label: 'escalator + suitcase city',
      customEnemies: [
        { kind: 'escalator', count: 1 },
        { kind: 'suitcase', count: 1 },
      ],
      cloneCount: 20,
      arenaId: 'city',
    },
  ]

  return samples.map((sample) => {
    const options = buildBattleOptions({
      scenarioId: 'custom',
      arenaId: sample.arenaId,
      cloneCount: sample.cloneCount,
      seed: 'validate-odds-alignment',
      avatar,
      customEnemies: sample.customEnemies,
    })
    if (!options) throw new Error(`Failed alignment setup: ${sample.label}`)

    const hudOdds = estimateOdds(
      options.playerAttrs,
      options.playerCount,
      options.enemies,
    )
    const result = runBattle(options)
    const runBattleOdds = result.odds ?? NaN

    return {
      label: sample.label,
      hudOdds: round4(hudOdds),
      runBattleOdds: round4(runBattleOdds),
      match: hudOdds === runBattleOdds,
    }
  })
}

const nearEven = findNearEvenMatchup()

const customCases: CaseResult[] = [
  evaluateCase({
    label: '1. default custom: 5 gorillas',
    customEnemies: [{ kind: 'gorilla', count: 5 }],
  }),
  evaluateCase({
    label: '2. 1 bear',
    customEnemies: [{ kind: 'bear', count: 1 }],
  }),
  evaluateCase({
    label: '3. 10 gorillas',
    customEnemies: [{ kind: 'gorilla', count: 10 }],
  }),
  evaluateCase({
    label: '4. 1 goose',
    customEnemies: [{ kind: 'goose', count: 1 }],
    arenaId: 'park',
  }),
  evaluateCase({
    label: '5. 8 toddlers',
    customEnemies: [{ kind: 'toddler', count: 8 }],
    arenaId: 'park',
  }),
  evaluateCase({
    label: '6. 1 door',
    customEnemies: [{ kind: 'door', count: 1 }],
    arenaId: 'city',
  }),
  evaluateCase({
    label: '7. 1 escalator + 1 suitcase',
    customEnemies: [
      { kind: 'escalator', count: 1 },
      { kind: 'suitcase', count: 1 },
    ],
    arenaId: 'city',
  }),
  evaluateCase({
    label: '8. 1 bouncer',
    customEnemies: [{ kind: 'bouncer', count: 1 }],
    arenaId: 'city',
  }),
  evaluateCase({
    label: '9. 5 athletes',
    customEnemies: [{ kind: 'athlete', count: 5 }],
  }),
  evaluateCase({
    label: `10. ${nearEven.label} (predicted ${round4(nearEven.predictedOdds)})`,
    customEnemies: nearEven.customEnemies,
  }),
]

const arenaSensitivity = runArenaSensitivity()
const oddsAlignment = verifyOddsAlignment()

const failedCases = customCases.filter((c) => c.fail)
const alignmentFailures = oddsAlignment.filter((c) => !c.match)
const overallFail =
  failedCases.length > 0 ||
  alignmentFailures.length > 0 ||
  arenaSensitivity.arenaShiftFlag

const report = {
  meta: {
    sampleCount: SAMPLE_COUNT,
    avatar: 'defaultAvatarConfig() (casual fitness)',
    cloneCountDefault: 20,
    failThresholds: {
      absError: FAIL_ABS_ERROR,
      arenaEmpiricalSpread: ARENA_SHIFT_THRESHOLD,
    },
    timestamp: new Date().toISOString(),
  },
  oddsAlignment: {
    allMatch: alignmentFailures.length === 0,
    checks: oddsAlignment,
  },
  customCases,
  arenaSensitivity,
  summary: {
    totalCases: customCases.length,
    failedCases: failedCases.map((c) => c.label),
    failCount: failedCases.length,
    alignmentOk: alignmentFailures.length === 0,
    arenaShiftFlag: arenaSensitivity.arenaShiftFlag,
    verdict: overallFail
      ? 'UNTRUSTWORTHY — one or more FAIL flags triggered'
      : 'TRUSTWORTHY — setup odds track empirical outcomes within thresholds',
  },
}

console.log(JSON.stringify(report, null, 2))

if (overallFail) {
  process.exitCode = 1
}
