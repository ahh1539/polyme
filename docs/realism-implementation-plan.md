# PolyMe Realism Implementation Plan

Status: proposed implementation plan
Scope: simulator, character derivation, enemy modeling, ratings, odds, and presentation boundaries
Implementation status: planning only; this document does not change gameplay

## Executive summary

PolyMe should keep its playful voxel models, exaggerated reactions, humorous copy, and approachable creator while making the battle result come from a consistent, deterministic, physically informed ruleset.

The existing code has a strong foundation: one seeded engine supports both auto and live battles, simulation events drive rendering, enemies are data-driven, challenge links carry a simulator version, and the test suite already includes deterministic and statistical balance checks. The main realism problem is not a single bad constant. Four different concepts of strength currently coexist:

1. Character MeLO is a weighted average of six character attributes.
2. Enemy MeLO reuses that human-oriented average but excludes HP and species advantages.
3. Pre-fight odds use a separate analytic threat formula.
4. The battle engine applies HP, species multipliers, AI behavior, terrain, morale, pile-ons, and chaos events that the displayed ratings do not fully represent.

The recommended solution is to introduce one canonical unit profile, derive it once from creator or enemy data, and make rendering, simulation, ratings, and odds consume that profile. Presentation remains downstream of simulation events and can stay funny without changing outcomes.

## Product definition of “realistic”

For PolyMe, realism should mean:

- Relative outcomes are credible: elite humans remain within a human envelope, large animals are qualitatively more dangerous, and numbers help in a plausible but non-magical way.
- Inputs have causal effects: height affects visual height and reach; mass affects movement and impact; training affects technique; stamina affects fatigue rather than acting as extra flesh.
- The same fact is represented once. A trait, age, or fitness choice must not boost a capability through multiple formulas.
- The simulation is reproducible: the same ruleset, options, and seed produce the same result.
- Displayed odds are calibrated against the actual simulator and communicate uncertainty.
- Humor lives primarily in labels, animations, camera work, sound, and event narration.

This is not intended to become a medical injury simulator, a photorealistic physics engine, or a claim that fictional forced-fight scenarios predict real incidents exactly. The target is internally consistent biomechanics and credible relative outcomes within a stylized, non-graphic game.

## Existing architecture audit

### Current data flow

```text
AvatarConfig -> computeCombatAttrs -> BattleOptions -> simulation engine -> BattleEvent[] -> battle renderer
       |                |                  |
       |                +-> MeLO           +-> analytic pre-fight odds
       +-> mesh params

EnemyDef -> attrs + HP + combat multipliers -> BattleOptions
        +-> independently authored targetHeight -> enemy renderer
```

Relevant implementation areas:

- Character inputs and derived attributes: `lib/avatar/types.ts`, `lib/avatar/melo.ts`, `lib/avatar/defaults.ts`
- Character and enemy rendering scale: `lib/avatar/mesh.ts`, `lib/enemies/visual-kit.ts`, `components/avatar/VoxelMiniFig.tsx`
- Enemy source of truth: `lib/enemies/types.ts`, `lib/enemies/registry.ts`, `content/enemies/*.ts`
- Battle assembly: `lib/battle/options.ts`, `lib/scenarios/*`
- Simulation and odds: `lib/sim/engine.ts`, `lib/sim/balance.ts`, `lib/sim/arena-obstacles.ts`
- Presentation: `components/battle/*`, `components/setup/*`, `components/results/*`
- Existing verification: `test/*`, `scripts/benchmark-enemy-balance.ts`, `scripts/validate-odds-*.ts`

### Foundations to preserve

- `createSeededRng` and ID-derived personalities make repeated simulations deterministic.
- Auto and live modes share the same engine instead of maintaining separate combat rules.
- Simulation emits typed events, and React Three Fiber consumes those events for movement and animation.
- Enemy definitions colocate attributes, HP, behavior tags, and visuals in a registry.
- Arena obstacles are defined as data and are shared with arena rendering.
- `SIM_VERSION` already gives replay-changing work an explicit compatibility boundary.
- The current suite verifies deterministic runs, live/auto equivalence, event integrity, scenario resolution, model scaling, and broad balance outcomes.

### Findings that currently limit realism

#### 1. Creator inputs are counted more than once

`computeCombatAttrs` begins with a fitness baseline and then applies advanced values synthesized from that same fitness choice. This makes fitness affect the result both directly and indirectly.

The same duplication occurs elsewhere:

- Age modifies attributes directly and also lowers the synthesized reaction score.
- `caffeinated`, `stubborn`, and `clumsy` set synthesized advanced values and then receive another direct trait modifier.
- `build` and `bodyType` both modify physical capabilities, including stackable `tank` choices, even though their user-facing meanings overlap.

This is the primary reason a normal Quick creator selection can approach animal-looking MeLO values. The correction should be architectural: normalize each input into one evidence channel and derive each capability once, rather than reducing a few constants while retaining duplicate paths.

#### 2. Physical data and visual data are disconnected

Character height now changes the rendered model, but the simulator only converts the full 140–210 cm range into a very small power, speed, and critical-hit adjustment. It does not model reach, mass, collision size, stride, or target exposure.

Enemies declare `targetHeight` in renderer world units rather than physical units. Player models also receive a separate `CLONE_RENDER_SCALE` of `0.85`. Consequently, a character’s centimeters and an enemy’s target height cannot be compared through one documented world conversion.

The simulator uses one `ATTACK_RANGE` and one obstacle body radius for all toddlers, athletes, bears, gorillas, doors, and player characters. Units do not collide with each other, allowing unrealistically dense pile-ons.

#### 3. Core combat abstractions are arcade-oriented

- Stamina primarily increases maximum HP; there is no dynamic fatigue pool.
- Every ordinary attack in range hits.
- Speed directly increases both movement speed and attack frequency.
- Critical-hit probability can reach 45%, independent of target defense or position.
- Grit acts as universal damage reduction and retreat resistance.
- Species differences are opaque multipliers instead of explicit reach, mass, natural-weapon, and durability capabilities.
- `heroic_punch` can produce a mechanically large free hit at extended range.
- Global arena multipliers affect all units rather than depending on their location or locomotion.

These mechanics are usable for an arcade battle, but several do not explain *why* a realistic advantage exists.

#### 4. All enemy categories use nearly the same actor model

AI has useful local target selection, commitment, retreat, revenge, and skirmisher behavior, but enemy definitions expose only `skirmisher` and `triggersWildlifeFear` tags.

As a result:

- Humans, animals, toddlers, luggage, doors, and escalators all pass through the same generic movement, attack, morale, and victory logic.
- Stationary objects can conceptually chase or retreat.
- The Toddler Party says “containment, not KO” while the engine only supports last-team-standing elimination.
- Animal behavior, human teamwork, mechanical hazards, and immobile objectives cannot be represented explicitly.

#### 5. MeLO, threat, and odds answer different questions

MeLO is explicitly an ELO-like presentation score, not a rating learned from match history. Enemy MeLO excludes HP and species multipliers, so it should not be compared with a player’s displayed MeLO as if equal numbers indicate an even fight.

`combatThreat` includes HP and a species threat multiplier, but `estimateCombatOdds` does not include arena geometry, arena modifiers, wildlife fear, individual unit spacing, target-selection behavior, or chaos mechanics. Its player count exponent is a fitted approximation to focus fire rather than a mechanic shared with the engine.

The custom scenario builder currently displays enemy MeLO, which makes the least representative number the most visible comparison.

#### 6. Duplicated domain rules make drift likely

- `CombatAttrs` is declared independently in `lib/avatar/types.ts` and `lib/sim/types.ts`.
- Base HP and the stamina-to-HP scale are repeated in `lib/sim/engine.ts` and `lib/sim/balance.ts`.
- Weighted player-attribute aggregation exists in both battle assembly and the engine.
- Character rating weights and combat-threat weights are separate, but their names do not clearly communicate their different purposes.
- Physical meaning is split between character math, mesh math, enemy visual data, and combat profiles.

These are natural seams for incremental development, but they should be consolidated before adding more mechanics.

### Baseline verification recorded during this audit

- `npm test`: 18 test files, 80 tests passed.
- Deterministic benchmark, three active humans versus two gorillas: 0 wins in 200 simulations.
- Deterministic benchmark, three Beast humans versus two gorillas: 5 wins in 200 simulations in the unit suite.
- Deterministic benchmark, six active humans versus two gorillas: 187 wins in 200 simulations.
- Default gorilla scenario: 30.3% analytic player odds versus 0.7% empirical wins over 300 simulations.
- Three active humans versus one bear: 12.5% analytic odds versus 54.5% empirical wins over 200 simulations.
- One active human versus one athlete: 69.3% analytic odds versus 60% empirical wins over 200 simulations.
- Default NBA scenario: 92.8% analytic odds and approximately 99–100% empirical player wins.

These results show that the engine’s current outcomes are often more informative than its displayed rating and odds layers, while also exposing outcomes that need explicit realism targets before tuning.

## Recommended target architecture

### Simplicity constraints

The implementation should solve current problems with the fewest new concepts possible:

- Keep combat code in `lib/sim`; do not create another domain package solely to reorganize files.
- Introduce one canonical `UnitProfile`, not separate physical, attack, defense, capability, behavior, and archetype object graphs.
- Keep the existing `CombatAttrs` during migration and replace fields only when a mechanic needs a clearer concept.
- Prefer pure helper functions over classes, services, dependency injection, or plugin systems.
- Keep one realism ruleset. Funny presentation does not require a second Party-mode simulator.
- Do not add an exact weight field, background worker, spatial index, or new scenario-objective framework until benchmarks show the simpler implementation is insufficient.
- Extract code from `engine.ts` only when the extraction creates a reusable pure function or makes tests materially easier.

### One canonical unit profile

Define one flat, framework-agnostic `UnitProfile` in `lib/sim/types.ts` and use it for both characters and enemies. A minimal first version needs only:

- Existing combat attributes
- Physical height, estimated mass, reach, and body radius
- Maximum condition/HP
- A small number of explicit attack/durability modifiers
- Mobility mode: mobile or stationary
- Behavior style: mobile fighter, animal, or stationary hazard; existing brawler/skirmisher variation stays internal to mobile fighters

Keep visuals where they already live. Enemy voxel blueprints and avatar mesh parameters remain presentation data, but derive their overall scale from the same physical height stored in `UnitProfile`. Simulation code must never inspect mesh geometry or animation state.

### Intended data flow

```text
Creator inputs ---------> deriveHumanUnitProfile ---+
                                                    |
Enemy definition -------> resolveEnemyUnitProfile --+--> BattleOptions
                                                    |         |
                                                    |         +--> deterministic simulation
                                                    |         |         |
                                                    |         |         +--> semantic events
                                                    |         |
                                                    |         +--> calibrated odds
                                                    |
                                                    +--> human MeLO / enemy facts
                                                    +--> world-scale rendering

Semantic events -> playful event formatter -> animations, copy, sound, camera effects
```

### Character derivation policy

Use a staged derivation pipeline with no circular or repeated contributions:

1. Validate and normalize creator input.
2. Resolve missing Advanced fields from Quick priors.
3. Convert body inputs into physical fields.
4. Convert performance and training inputs into combat attributes.
5. Apply bounded age and temporary-condition effects once.
6. Apply correlations, tradeoffs, diminishing returns, and human ceilings.
7. Produce the immutable human unit profile and display explanation.

Recommended input responsibilities:

- Height controls visual stature, reach, stride range, and part of estimated mass—not generic critical-hit chance.
- Build controls an estimated mass/frame band. Avoid adding another creator input until playtesting proves the estimate is inadequate.
- Body type should be cosmetic unless it has a distinct, documented physical meaning not already covered by height and mass.
- Fitness controls conditioning priors, not combat technique.
- Combat sports controls technique, accuracy, defensive reactions, and composure under pressure.
- Push-ups are one noisy strength indicator, not a direct damage multiplier.
- Reaction affects action timing and defense, not a generic “critical hit” stat.
- Comedy traits primarily influence behavior, event flavor, or variance. A trait may set a default advanced input or apply one direct effect, never both.
- Age uses one documented smooth curve per affected capability.

Human caps should be capability-specific and use diminishing returns. A creator can represent an exceptional person, but no legal combination should imply gorilla- or bear-equivalent biology. Rare combinations should read as elite human percentiles rather than animal-equivalent ratings.

### Enemy definition policy

Extend each `EnemyDef` with the minimal physical and behavior fields needed to produce a `UnitProfile`. Replace opaque multipliers where height, mass, reach, durability, or behavior can explain the same result. Retain a narrow multiplier escape hatch for unusual fictional enemies.

Examples:

- Athlete: very tall human, high movement speed/endurance, ordinary human durability, strong teamwork, and no automatic combat-technique bonus unless the scenario explicitly says the athletes are trained fighters.
- Gorilla: high mass, reach, impact, resilience, and threat response; limited human-style team tactics.
- Bear: much higher mass and natural-weapon danger; not merely a large HP pool.
- Goose: low mass and durability, high mobility/aggression, limited damage, and a context-specific fear response.
- Door: stationary destructible objective with no morale or chase behavior.
- Escalator: stationary or path-bound mechanical hazard rather than a brawler.
- Toddler: evasive behavior and low damage. Keep scenario wording compatible with the existing elimination objective until a separate containment feature is explicitly approved.
- Suitcase: moving environmental hazard or obstacle, not a biological fighter.

Author real-world dimensions in physical units. Derive renderer world height and collision size from those values using one documented conversion. Visual blueprints should describe shape, not independently define canonical size.

## Phased implementation plan

### Phase 0 — Approve the realism contract and benchmark matrix

Before changing formulas, define the assumptions that make fictional matchups testable.

Deliverables:

- A short simulation rules document covering unarmed combat, aggression/commitment assumptions, incapacitation, arena boundaries, and whether characters coordinate.
- A sourced physical-profile worksheet for human percentiles and every enemy type.
- A reference matchup matrix with acceptable win-rate ranges rather than exact winners.
- Baseline runtime, odds calibration, and outcome reports committed as generated artifacts or summarized fixtures.

The matrix should include human-versus-human, human-versus-athlete, animal, object, swarm, mixed-wave, terrain, and social-squad cases. Product approval is required for controversial targets such as how many unarmed humans can plausibly overcome a gorilla or bear; constants should not silently encode those assumptions.

Exit criteria:

- Every featured scenario has a documented objective and target outcome band.
- “Beast” has a documented human percentile meaning.
- NBA athletes have a documented height/mass/training assumption.
- Comedy mechanics are classified as presentation-only or grounded simulation events.

### Phase 1 — Consolidate domain types and constants without changing outcomes

Consolidate the existing simulation types and constants in place. This phase should be behavior-preserving and should avoid compatibility layers unless a single PR cannot migrate all callers safely.

Work items:

- Keep one canonical `CombatAttrs` type in `lib/sim/types.ts`.
- Centralize tick rate, base condition/HP compatibility values, distance units, clamps, attribute keys, and weighted aggregation helpers.
- Replace hand-written social-wave averaging with one shared aggregator.
- Name rating functions by purpose: human profile score, internal odds contribution, and matchup odds.
- Extract only the damage/range calculations and shared profile derivation needed by later phases. Leave orchestration and AI together until a concrete testing or reuse need justifies another module.

Tests:

- Characterization tests proving identical events and results for a representative seed corpus.
- Type-checking and focused unit tests proving avatar and simulation code use the same canonical domain types.
- Unit tests for shared constants and aggregation.

Exit criteria:

- No duplicated combat attribute type or HP constants.
- No intentional baseline outcome changes.
- Existing 80 tests remain green.

### Phase 2 — Introduce physical profiles and a single scale system

Add physical fields to human and enemy unit profiles, then make both rendering and simulation consume them.

Work items:

- Establish simulator meters and one world-unit conversion.
- Derive human height, mass estimate, reach, body radius, and stride from existing height and Build inputs.
- Author physical profiles for all enemy definitions.
- Replace enemy `targetHeight` as the canonical size with render scale derived from physical height.
- Pass unit-specific body radius to obstacle resolution and first-person camera height.
- Add simple deterministic unit separation so swarms cannot occupy the same point. Benchmark the direct implementation first; introduce a spatial grid only if maximum-size battles regress materially.

Tests:

- Height-to-world-scale tests for minimum, reference, maximum, and athlete heights.
- Enemy physical-profile validation for positive, plausible, and internally consistent dimensions.
- Reach and body-radius monotonicity tests.
- Collision and crowd-spacing tests for small, human, and large units.
- Determinism and a measured performance comparison for large battles.

Exit criteria:

- A centimeter value maps to the same world scale everywhere.
- Rendered dimensions and simulation dimensions agree within a documented tolerance.
- Large units occupy more space; small units no longer share the same collision radius.

### Phase 3 — Rebuild human capability derivation

Replace additive Quick-plus-derived-Advanced stacking with one derivation model.

Work items:

- Implement separate normalization, prior resolution, capability derivation, and display-explanation functions.
- Remove duplicate fitness, age, and trait influence paths.
- Give Build and Body Type non-overlapping responsibilities.
- Model fitness, strength evidence, reaction, combat training, sleep, and temporary stimulation as bounded contributors with diminishing returns.
- Add capability-specific human ceilings and realistic tradeoffs.
- Keep the existing six attributes unless a later mechanic clearly requires replacing one.
- Update Character Forge guidance so generated characters respect the same human envelope.

Tests:

- Exhaustive grid/invariant tests across ages, heights, builds, fitness levels, and advanced extrema.
- Tests proving each input changes only its documented derived channels.
- Smoothness tests preventing single-step cliffs.
- Human-envelope tests covering default, trained, elite, and intentionally extreme creator configurations.
- Regression tests proving comedy traits do not grant duplicate stat bonuses.

Exit criteria:

- Default Quick selections cannot accidentally produce animal-comparable displays.
- Maxing unrelated sliders does not bypass human ceilings.
- Advanced values refine Quick priors rather than stacking a second copy of them.

### Phase 4 — Add physically explainable combat mechanics

Implement only the mechanics needed to address the observed realism gaps, in this order:

1. Replace the global attack range with attacker reach plus target radius.
2. Use estimated mass and existing power to calculate impact and durability.
3. Add one dynamic fatigue value that reduces movement and attack effectiveness over time; do not build a full injury or energy subsystem.
4. Make hit chance depend on attacker technique/reaction, target movement/reaction, fatigue, and position instead of making every in-range attack hit.
5. Replace the magic pile-on damage bonus with spacing and a capped positional advantage.
6. Add only the behavior distinctions the shipped enemies require: mobile fighter, animal, and stationary hazard. Keep the current brawler/skirmisher variation inside mobile fighters.
7. Make stationary enemies unable to chase, retreat, or receive morale effects.
8. Remove the extra-damage effect from impossible chaos events. Keep the funny animation and wording as presentation triggered by ordinary misses, stumbles, or high-impact hits.

Do not add acceleration, detailed hit locations, grappling, injury simulation, local terrain surfaces, or multiple scenario objective types in the first implementation. Reconsider each only after the core model is calibrated and playtesting identifies a concrete missing behavior. The existing last-team-standing objective can remain for now; scenario copy that promises containment or other unsupported behavior should be corrected until such mechanics exist.

Tests:

- Pure unit tests for each added formula and state transition.
- Relative mechanic tests: longer reach attacks earlier; fatigue lowers sustained output; mass affects impact; training improves accuracy/defense.
- Negative tests for impossible actions and inapplicable behaviors.
- Seeded multi-unit tests for flanking, crowding, retreat, obstacles, and mixed profiles.
- Event tests proving funny presentation cues do not change simulation state.

Exit criteria:

- Every major matchup advantage can be traced to profile data and a small set of shared mechanics.
- Removing the renderer produces identical battle results.
- Large-animal strength no longer depends primarily on HP and opaque multipliers.

### Phase 5 — Clarify MeLO and calibrate matchup odds

Keep the display model simple: MeLO describes humans, enemy facts describe enemies, and matchup odds compare sides.

Work items:

- Keep MeLO as a playful human profile/percentile score, or rename it if the product wants to avoid implying a true competitive ELO.
- Do not assign human MeLO to animals, objects, or hazards.
- Show a few direct enemy facts such as height, mass class, durability, and behavior instead of inventing another universal score.
- Make matchup odds the cross-species comparison because danger is contextual and numbers/terrain matter.
- Change the odds API to accept complete `BattleOptions`, eliminating the current omission of arena and fear inputs.
- Update the current analytic estimator to use the same profile fields and shared constants as the engine, then calibrate it with the existing fixed-seed scripts.
- Display rounded odds bands rather than false single-percent precision.

Tests:

- UI tests proving enemies no longer display MeLO.
- Unit tests for human rating bands and labels.
- Odds calibration tests using fixed seed sets, mean absolute error, and side-of-50 checks.
- Tests proving odds include arena modifiers, morale/fear, mixed waves, and physical profiles.

Exit criteria:

- No UI suggests that equal human and animal MeLO means equal fight strength.
- Preset-scenario odds mean absolute error is at most 10%, with no benchmark above 15%, unless an approved exception documents why.
- The current 29.6-point gorilla-scenario odds error is eliminated.

### Phase 6 — Preserve and expand playful presentation

Keep the simulation semantic and let presentation exaggerate it safely.

Work items:

- Move humorous combat strings out of damage mechanics into one small event-formatting helper.
- Keep animation modes and squash/stretch effects renderer-only.
- Keep current animations and add size-aware adjustments only where visual testing finds a clear problem.
- Update creator explanations to show how height, mass, fitness, and training affect the unit profile.
- Update results to explain decisive factors such as reach, fatigue, encirclement, or morale rather than only reporting KOs.

Tests:

- Tests for event text and cue mapping where behavior is not already covered.
- Tests proving presentation choices do not mutate simulation data or RNG.
- Accessibility tests for reduced motion and text equivalents.

Exit criteria:

- The game remains visually funny and energetic.
- Disabling effects, audio, or animation cannot change an outcome or replay.

### Phase 7 — Calibrate, version, and roll out

Work items:

- Run the approved reference matrix across large fixed seed sets.
- Tune profile data before adding arbitrary global multipliers.
- Increment `SIM_VERSION` when deterministic outcomes change.
- Use the existing older-version warning for legacy links; do not maintain multiple simulator implementations.
- Revisit featured scenario clone counts and descriptions after the model stabilizes; do not tune the engine solely to preserve current scripted winners.

Exit criteria:

- All approved benchmark bands pass.
- Odds calibration gates pass.
- Determinism, performance, lint, type-check, unit tests, and production build pass.
- Product review confirms that presentation is playful and outcomes are credibly serious.

## Testing and quality strategy

### Fast PR test suite

Keep `npm test` fast and deterministic. Add focused suites for:

- `human-profile`: input normalization, priors, caps, tradeoffs, and explanations
- `physical-profile`: units, scale conversion, mass/reach/body radius, and validation
- `movement`: speed, collision, and obstacles
- `combat-actions`: range, accuracy, damage/condition, fatigue, and cooldowns
- `behavior`: targeting, retreat, morale, stationary actors, and hazards
- `rating`: human MeLO and enemy-facts separation
- `odds`: complete-options API and calibration
- `presentation-events`: semantic event mapping without mechanics

Prefer invariant and range assertions over exact magic numbers. Exact event snapshots should be limited to a small versioned replay corpus where determinism itself is the requirement.

### Statistical balance suite

Create a separate `test:balance` command for fixed-seed Monte Carlo checks. Statistical tests should:

- Use approved win-rate intervals rather than exact counts.
- Use enough samples that interval width is meaningful.
- Report empirical rate, target band, predicted odds, calibration error, draw rate, and average survivors/condition.
- Fail on reversed matchup ordering, out-of-band results, or calibration thresholds.
- Keep full sweeps out of the default unit suite if they threaten PR speed; run a smaller matrix on PRs and the complete matrix in scheduled CI.

### Performance suite

Record baseline runtime for representative 1v1, 20v10, 80v80, and maximum custom battles. Re-run it after adding unit separation. Optimize with a spatial index only if the measured regression is unacceptable.

### Required quality gates

- Strict TypeScript passes without duplicate domain types.
- ESLint passes.
- Fast unit/integration suite passes.
- Statistical balance suite passes its bands.
- Odds calibration suite passes.
- Production build passes.
- Replay determinism passes for the current `SIM_VERSION`.
- Core pure mechanics have focused boundary and state-transition tests; do not add a coverage threshold solely for this project.

## Suggested pull-request sequence

1. Characterization tests plus canonical types, constants, and aggregation helpers.
2. Flat unit profiles, shared world scale, renderer integration, and simple unit separation.
3. Human derivation cleanup, human MeLO correction, and enemy profile data.
4. Reach, mass, fatigue, hit chance, crowding, and the three required behavior modes.
5. Human-MeLO/enemy-facts UI separation, complete-input odds calibration, scenario retuning, and the `SIM_VERSION` bump.

Each PR should leave the repository deployable, include tests for its behavior, and remove temporary migration code once all callers have moved.

## Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Overfitting to a few famous matchups | Use a broad approved matrix and tune capabilities/mechanics, not scenario-specific multipliers. |
| False precision about real-world fights | Document assumptions and sources; show odds ranges/confidence rather than certainty. |
| Balance work breaks replay links | Increment `SIM_VERSION` and retain the existing legacy warning. |
| Unit collision harms large-battle performance | Benchmark the simple implementation first and optimize only if needed. |
| Creator becomes intimidating | Keep Quick mode as sensible priors and avoid adding creator fields unless they prove necessary. |
| Humor leaks back into mechanics | Keep semantic simulation events and a separate presentation formatter. |
| Profile fields create data duplication | Make the flat `UnitProfile` canonical and derive renderer/rating values from it. |
| Statistical tests become flaky | Use fixed seeds, broad approved bands, and separate fast versus full matrices. |

## Decisions to confirm before implementation

The recommended defaults are listed first:

- Keep MeLO for human characters only; show direct facts for enemies and odds for matchups.
- Keep one realism ruleset; use playful animations and text without mechanically impossible bonus attacks.
- Derive estimated mass from height and Build; do not add a weight input initially.
- Treat Body Type as presentation-only unless a unique physical meaning is defined.
- Treat NBA athletes as elite general athletes, not trained fighters, unless the scenario text says otherwise.
- Use non-graphic incapacitation language. Keep one elimination objective initially and correct scenario copy that promises unsupported mechanics.
- Rebalance featured scenario counts after mechanics calibration rather than preserving all current default winners.

## Definition of done

This initiative is complete when one flat unit profile explains rendered size, movement, reach, fatigue, attacks, durability, behavior, rating, and matchup contribution; creator inputs affect that profile exactly once; shipped enemies respect their physical and mobility differences; odds are calibrated against the same shared rules; and humor remains presentation over deterministic, credible outcomes.
