/**
 * Validate battle-setup HUD odds vs empirical win rates for preset scenarios.
 *
 * Run: npx vite-node -c vitest.config.ts scripts/validate-odds-presets.ts
 */
import { defaultAvatarConfig } from '@/lib/avatar'
import { buildBattleOptions, estimateOdds } from '@/lib/battle/options'
import { SCENARIOS } from '@/lib/scenarios'
import { runBattle } from '@/lib/sim'

const SAMPLE_COUNT = 300
const ABS_ERROR_FAIL = 0.2
const NEAR_EVEN_LOW = 0.45
const NEAR_EVEN_HIGH = 0.55

type CaseResult = {
  id: string
  title: string
  arena: string
  playerCount: number
  predictedOdds: number
  empiricalWinRate: number
  drawRate: number
  absError: number
  signedError: number
  wrongSideOf50: boolean
  fail: boolean
}

function pct(n: number): string {
  return `${(n * 100).toFixed(1)}%`
}

function signedPct(n: number): string {
  return (n >= 0 ? '+' : '-') + pct(Math.abs(n))
}

function runCase(scenario: (typeof SCENARIOS)[number]): CaseResult | null {
  const avatar = defaultAvatarConfig()
  const options = buildBattleOptions({
    scenarioId: scenario.id,
    arenaId: scenario.defaultArena,
    cloneCount: scenario.defaultPlayerCount,
    seed: 'validation',
    avatar,
  })
  if (!options) return null

  const predictedOdds = estimateOdds(
    options.playerAttrs,
    options.playerCount,
    options.enemies,
  )

  let playerWins = 0
  let draws = 0

  for (let i = 0; i < SAMPLE_COUNT; i++) {
    const result = runBattle({
      ...options,
      seed: `validate-odds-${scenario.id}-${i}`,
    })
    if (result.winner === 'player') playerWins++
    else if (result.winner === 'draw') draws++
  }

  const empiricalWinRate = playerWins / SAMPLE_COUNT
  const drawRate = draws / SAMPLE_COUNT
  const signedError = empiricalWinRate - predictedOdds
  const absError = Math.abs(signedError)
  const wrongSideOf50 =
    (predictedOdds >= 0.5) !== (empiricalWinRate >= 0.5)

  const predictedNearEven =
    predictedOdds >= NEAR_EVEN_LOW && predictedOdds <= NEAR_EVEN_HIGH
  const empiricalNearEven =
    empiricalWinRate >= NEAR_EVEN_LOW && empiricalWinRate <= NEAR_EVEN_HIGH
  const fail =
    absError > ABS_ERROR_FAIL ||
    (wrongSideOf50 && !(predictedNearEven && empiricalNearEven))

  return {
    id: scenario.id,
    title: scenario.title,
    arena: scenario.defaultArena,
    playerCount: options.playerCount,
    predictedOdds,
    empiricalWinRate,
    drawRate,
    absError,
    signedError,
    wrongSideOf50,
    fail,
  }
}

const results: CaseResult[] = []
for (const scenario of SCENARIOS) {
  const row = runCase(scenario)
  if (row) results.push(row)
}

const absErrors = results.map((r) => r.absError)
const meanAbsError =
  absErrors.reduce((sum, e) => sum + e, 0) / Math.max(1, absErrors.length)
const maxAbsError = Math.max(...absErrors, 0)
const fails = results.filter((r) => r.fail)
const worst = [...results].sort((a, b) => b.absError - a.absError).slice(0, 3)

function verdict(): 'accurate' | 'mostly accurate' | 'inaccurate' {
  if (fails.length === 0 && maxAbsError <= 0.1) return 'accurate'
  if (fails.length <= 1 && maxAbsError <= 0.15) return 'mostly accurate'
  if (fails.length === 0 && maxAbsError <= 0.15) return 'mostly accurate'
  if (fails.length <= Math.ceil(results.length * 0.25)) return 'mostly accurate'
  return 'inaccurate'
}

console.log('## Preset scenarios (defaults)\n')
console.log(
  [
    'scenario'.padEnd(16),
    'arena'.padEnd(8),
    'pred'.padStart(6),
    'emp'.padStart(6),
    'draw'.padStart(6),
    '|err|'.padStart(6),
    'signed'.padStart(7),
    'side?'.padStart(6),
    'FAIL'.padStart(5),
  ].join(' '),
)
console.log('-'.repeat(78))

for (const r of results) {
  console.log(
    [
      r.id.padEnd(16),
      r.arena.padEnd(8),
      pct(r.predictedOdds).padStart(6),
      pct(r.empiricalWinRate).padStart(6),
      pct(r.drawRate).padStart(6),
      pct(r.absError).padStart(6),
      signedPct(r.signedError).padStart(7),
      (r.wrongSideOf50 ? 'yes' : 'no').padStart(6),
      (r.fail ? 'YES' : '').padStart(5),
    ].join(' '),
  )
}

console.log('\n## Summary\n')
console.log(`- Simulations per scenario: ${SAMPLE_COUNT}`)
console.log(`- Mean absolute error: ${pct(meanAbsError)}`)
console.log(`- Max absolute error: ${pct(maxAbsError)}`)
console.log('- Worst cases:')
for (const r of worst) {
  console.log(
    `  - ${r.id}: predicted ${pct(r.predictedOdds)}, empirical ${pct(r.empiricalWinRate)}, |err| ${pct(r.absError)}`,
  )
}

console.log(`\n- FAIL count: ${fails.length}/${results.length}`)
if (fails.length > 0) {
  console.log('- FAILs:')
  for (const r of fails) {
    console.log(
      `  - ${r.id} (${r.title}): pred ${pct(r.predictedOdds)}, emp ${pct(r.empiricalWinRate)}, |err| ${pct(r.absError)}, wrongSide=${r.wrongSideOf50}`,
    )
  }
}

console.log(`\n- Verdict: **${verdict()}**`)
console.log('\n### Root-cause notes')
console.log(
  '- Setup odds (`estimateOdds` / `estimateCombatOdds`) ignore `arenaId` and `wildlifeFear`; battles use both via `buildBattleOptions`.',
)
console.log(
  '- Scenarios on park/city arenas (goose, toddler-party, black-friday, escalator, bouncer) may diverge more when terrain or fear modifiers matter.',
)
console.log(
  '- Draws count as non-player wins for empirical win rate; high draw rates can skew apparent error.',
)
