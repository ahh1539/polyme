import { defaultAvatarConfig, resolveAdvanced } from '@/lib/avatar';
import type { AvatarConfig, Trait } from '@/lib/avatar';
import type { CharacterGenerationRequest, GeneratedCharacterDraft } from './schemas';

const FIXTURE_MODEL = 'polyme-fixture-v1';

function addTrait(traits: Trait[], trait: Trait): Trait[] {
  return traits.includes(trait) || traits.length >= 2 ? traits : [...traits, trait];
}

function titleFromPrompt(prompt: string): string {
  const clean = prompt
    .replace(/[\r\n]+/g, ' ')
    .replace(/[^\p{L}\p{N}\s'’-]/gu, '')
    .trim();
  if (!clean) return 'Fresh PolyMe build';
  return clean.slice(0, 96).replace(/\s+\S*$/, '').trim() || 'Fresh PolyMe build';
}

/** Deterministic local generator for tests, development, and keyless demos. */
export function generateFixtureDraft(
  request: CharacterGenerationRequest,
): GeneratedCharacterDraft {
  const lower = request.prompt.toLowerCase();
  const source: AvatarConfig =
    request.mode === 'refine' && request.baseConfig
      ? request.baseConfig
      : defaultAvatarConfig();
  const config: GeneratedCharacterDraft['config'] = {
    quick: {
      ...source.quick,
      name: source.quick.name ?? 'PolyMe',
      traits: [...source.quick.traits],
    },
    advanced: resolveAdvanced(source),
  };

  let traits = config.quick.traits;
  if (/bird|pigeon|goose|fear/.test(lower)) traits = addTrait(traits, 'afraidOfBirds');
  if (/coffee|caffeine|espresso|sleep-depriv|tired|wizard/.test(lower)) {
    traits = addTrait(traits, 'caffeinated');
  }
  if (/clumsy|trip|banana peel/.test(lower)) traits = addTrait(traits, 'clumsy');
  if (/stubborn|refuse|won't quit/.test(lower)) traits = addTrait(traits, 'stubborn');
  if (/dad joke|pun/.test(lower)) traits = addTrait(traits, 'dadJokeEnergy');
  config.quick.traits = traits;

  if (/goblin|tiny|small/.test(lower)) {
    config.quick.heightCm = 150;
    config.quick.bodyType = 'bean';
  }
  if (/tank|giant|huge|ogre/.test(lower)) {
    config.quick.heightCm = 198;
    config.quick.build = 'tank';
    config.quick.bodyType = 'tank';
  }
  if (/boxer|fighter|athlete|martial/.test(lower)) {
    config.quick.fitness = 'active';
    config.advanced = { ...config.advanced, combatSports: 72, reaction: 68 };
  }
  if (/wizard|astronaut|robot/.test(lower)) {
    config.quick.outfitColor = lower.includes('neon') ? '#06d6a0' : '#118ab2';
  }
  if (/robot|bald/.test(lower)) config.quick.hairStyle = 'bald';
  if (/neon/.test(lower)) {
    config.quick.outfitColor = '#06d6a0';
    config.quick.hairColor = '#e85d04';
  }
  if (/grandmother|grandma|retired/.test(lower)) {
    config.quick.age = 68;
    config.quick.fitness = 'casual';
    config.advanced = { ...config.advanced, reaction: 64, stubbornness: 72 };
  }
  if (/sleep-depriv|tired/.test(lower)) {
    config.advanced = { ...config.advanced, sleepHours: 4, caffeine: 82 };
  }

  const concept = titleFromPrompt(request.prompt);
  return {
    config,
    concept,
    visualBrief: `A readable voxel ${config.quick.bodyType} build with ${config.quick.hairStyle} hair and a ${config.quick.outfitColor} outfit, preserving the requested personality through PolyMe's playable parts.`,
    mappingNotes: [
      'The fictional idea is translated into PolyMe’s current voxel vocabulary.',
    ],
    statNotes: [
      'Stats favor a characterful tradeoff instead of an all-max build.',
      ...(request.mode === 'refine'
        ? ['Unmentioned fields were carried forward from the pending draft.']
        : []),
    ],
  };
}

export { FIXTURE_MODEL };
