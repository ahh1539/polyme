import { defaultAvatarConfig } from '@/lib/avatar'
import type { AvatarConfig, Fitness } from '@/lib/avatar/types'
import { buildBattleOptions, estimateOdds } from '@/lib/battle/options'
import { getScenario } from '@/lib/scenarios'
import { runBattle } from '@/lib/sim'

const SAMPLE_COUNT = 200

type SweepCase = {
  scenarioId: string
  cloneCounts: number[]
}

const SWEEPS: SweepCase[] = [
  { scenarioId: 'gorillas', cloneCounts: [5, 10, 15, 20, 25, 30, 40] },
  { scenarioId: 'goose', cloneCounts: [1, 5, 10, 20, 40] },
  { scenarioId: 'black-friday', cloneCounts: [10, 25, 50, 80] },
  { scenarioId: 'nba', cloneCounts: [5, 10, 15, 25] },
  { scenarioId: 'escalator', cloneCounts: [1, 2, 3, 5] },
]

const FITNESS_VARIANTS: Fitness[] = ['couch', 'casual', 'active', 'beast']

type RowResult = {
  scenarioId: string
  cloneCount: number
  fitness?: Fitness
  predicted: number
  empirical: number
  absError: number
  sameSide: boolean
  playerWins: number
  decisive: boolean
  fail: boolean
}

function avatarWithFitness(fitness: Fitness): AvatarConfig {
  const base = defaultAvatarConfig()
  return {
    ...base,
    quick: { ...base.quick, fitness },
  }
}

function runCase(args: {
  scenarioId: string
  cloneCount: number
  avatar?: AvatarConfig
  fitness?: Fitness
}): RowResult | null {
  const scenario = getScenario(args.scenarioId)
  if (!scenario) return null

  const avatar = args.avatar ?? defaultAvatarConfig()
  const options = buildBattleOptions({
    scenarioId: args.scenarioId,
    arenaId: scenario.defaultArena,
    cloneCount: args.cloneCount,
    seed: 'validate-odds-preview',
    avatar,
  })
  if (!options) return null

  const predicted = estimateOdds(
    options.playerAttrs,
    options.playerCount,
    options.enemies,
  )

  let playerWins = 0
  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const result = runBattle({
      seed: `validate-odds-${args.scenarioId}-${args.cloneCount}-${args.fitness ?? 'default'}-${i}`,
      playerAttrs: options.playerAttrs,
      playerCount: options.playerCount,
      playerName: options.playerName,
      enemies: options.enemies,
      arenaId: options.arenaId,
      wildlifeFear: options.wildlifeFear,
    })
    if (result.winner === 'player') playerWins++
  }

  const empirical = playerWins / SAMPLE_COUNT
  const absError = Math.abs(predicted - empirical)
  const sameSide =
    (predicted >= 0.5 && empirical >= 0.5) ||
    (predicted < 0.5 && empirical < 0.5)
  const decisive = empirical >= 0.55 || empirical <= 0.45
  const fail = absError > 0.2 || (decisive && !sameSide)

  return {
    scenarioId: args.scenarioId,
    cloneCount: options.playerCount,
    fitness: args.fitness,
    predicted,
    empirical,
    absError,
    sameSide,
    playerWins,
    decisive,
    fail,
  }
}

function pct(n: number): string {
  return `${(n * 100).toFixed(1)}%`
}

function findCrossover(
  rows: RowResult[],
  field: 'predicted' | 'empirical',
): number | null {
  const sorted = [...rows].sort((a, b) => a.cloneCount - b.cloneCount)
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i]!
    const b = sorted[i + 1]!
    const va = field === 'predicted' ? a.predicted : a.empirical
    const vb = field === 'predicted' ? b.predicted : b.empirical
    if ((va >= 0.5 && vb < 0.5) || (va < 0.5 && vb >= 0.5)) {
      const t = (0.5 - va) / (vb - va)
      return a.cloneCount + t * (b.cloneCount - a.cloneCount)
    }
  }
  return null
}

function printTable(title: string, rows: RowResult[]): void {
  console.log(`\n### ${title}`)
  console.log(
    'cloneCount | predicted | empirical | absError | sameSide | decisive | FAIL',
  )
  for (const row of rows) {
    console.log(
      `${String(row.cloneCount).padStart(10)} | ${pct(row.predicted).padStart(9)} | ${pct(row.empirical).padStart(9)} | ${row.absError.toFixed(3).padStart(8)} | ${String(row.sameSide).padStart(8)} | ${String(row.decisive).padStart(8)} | ${row.fail ? 'YES' : 'no'}`,
    )
  }

  const predCross = findCrossover(rows, 'predicted')
  const empCross = findCrossover(rows, 'empirical')
  console.log(
    `50% crossover — predicted: ${predCross != null ? predCross.toFixed(1) : 'n/a'}, empirical: ${empCross != null ? empCross.toFixed(1) : 'n/a'}`,
  )
}

const allRows: RowResult[] = []

console.log('# Odds clone-count calibration validation')
console.log(`Samples per cell: N=${SAMPLE_COUNT}`)

for (const sweep of SWEEPS) {
  const rows: RowResult[] = []
  for (const cloneCount of sweep.cloneCounts) {
    const row = runCase({ scenarioId: sweep.scenarioId, cloneCount })
    if (row) {
      rows.push(row)
      allRows.push(row)
    }
  }
  printTable(sweep.scenarioId, rows)
}

const fitnessRows: RowResult[] = []
for (const fitness of FITNESS_VARIANTS) {
  const row = runCase({
    scenarioId: 'gorillas',
    cloneCount: 20,
    avatar: avatarWithFitness(fitness),
    fitness,
  })
  if (row) {
    fitnessRows.push(row)
    allRows.push(row)
  }
}

printTable('gorillas x20 — fitness variants', fitnessRows)

const errors = allRows.map((r) => r.absError)
const meanAbsError = errors.reduce((a, b) => a + b, 0) / errors.length
const maxAbsError = Math.max(...errors)
const fails = allRows.filter((r) => r.fail)

console.log('\n## Summary stats')
console.log(`Total cases: ${allRows.length}`)
console.log(`Mean abs error: ${meanAbsError.toFixed(3)}`)
console.log(`Max abs error: ${maxAbsError.toFixed(3)}`)
console.log(`FAIL count: ${fails.length}`)

if (fails.length > 0) {
  console.log('\nFAIL cases:')
  for (const row of fails) {
    const label = row.fitness
      ? `${row.scenarioId} x${row.cloneCount} (${row.fitness})`
      : `${row.scenarioId} x${row.cloneCount}`
    console.log(
      `  ${label}: predicted=${pct(row.predicted)}, empirical=${pct(row.empirical)}, absError=${row.absError.toFixed(3)}, sameSide=${row.sameSide}`,
    )
  }
}
