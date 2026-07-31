import { openai } from '@ai-sdk/openai';
import { generateText, Output } from 'ai';
import {
  computeCombatAttrs,
  computeMeLO,
  resolveAdvanced,
} from '@/lib/avatar';
import type { AvatarConfig } from '@/lib/avatar';
import { generateFixtureDraft, FIXTURE_MODEL } from './fixture';
import { buildCharacterForgePrompt, CHARACTER_FORGE_SYSTEM_PROMPT } from './prompt';
import {
  avatarConfigSchema,
  characterGenerationRequestSchema,
  generatedCharacterDraftSchema,
  type CharacterGenerationRequest,
  type GeneratedCharacterDraft,
} from './schemas';
import type { CharacterDraft, CharacterDraftResponse } from './types';

const DEFAULT_OPENAI_MODEL = 'gpt-5.6-luna';
const CHARACTER_GENERATION_TIMEOUT_MS = 30_000;
/** Keep retries inside the route maxDuration (60s). */
const CHARACTER_GENERATION_MAX_RETRIES = 1;

type CharacterGenerationRequestOptions = {
  abortSignal?: AbortSignal;
};

export class CharacterForgeConfigurationError extends Error {}

function cleanText(value: string): string {
  return value.trim().replace(/\s+/g, ' ');
}

function normalizeConfig(
  config: GeneratedCharacterDraft['config'],
  concept: string,
  visualBrief: string,
): AvatarConfig {
  const parsed = avatarConfigSchema.parse({
    ...config,
    quick: {
      ...config.quick,
      skinTone: config.quick.skinTone.toLowerCase(),
      hairColor: config.quick.hairColor.toLowerCase(),
      outfitColor: config.quick.outfitColor.toLowerCase(),
      ...(config.quick.name ? { name: cleanText(config.quick.name) } : {}),
    },
    brief: { concept: cleanText(concept), visualBrief: cleanText(visualBrief) },
  });
  return parsed;
}

function warningsFor(config: AvatarConfig): string[] {
  const warnings: string[] = [];
  const advanced = resolveAdvanced(config);
  if (advanced.sleepHours <= 4.5) {
    warnings.push('Low sleep adds volatility; the local ruleset offsets that with stamina risk.');
  }
  if (config.quick.traits.includes('clumsy')) {
    warnings.push('Clumsy boosts chaos but gives up some clean execution.');
  }
  if (config.quick.fitness === 'couch' && advanced.combatSports >= 70) {
    warnings.push('A couch vibe can still know the moves—this draft keeps that contrast playful.');
  }
  return warnings;
}

function toResponse(
  generated: GeneratedCharacterDraft,
  provider: CharacterDraftResponse['provider'],
): CharacterDraftResponse {
  const config = normalizeConfig(generated.config, generated.concept, generated.visualBrief);
  const draft: CharacterDraft = {
    config,
    concept: config.brief!.concept,
    visualBrief: config.brief!.visualBrief,
    mappingNotes: generated.mappingNotes.map(cleanText),
    statNotes: generated.statNotes.map(cleanText),
  };
  return {
    draft,
    evaluation: {
      resolvedAdvanced: resolveAdvanced(config),
      combatAttrs: computeCombatAttrs(config),
      melo: computeMeLO(config),
      warnings: warningsFor(config),
    },
    provider,
  };
}

function currentProvider(): 'openai' | 'fixture' {
  const configured = process.env.POLYME_CHARACTER_AI_PROVIDER?.trim().toLowerCase();
  return configured === 'fixture' ? 'fixture' : 'openai';
}

function currentModel(): string {
  return process.env.POLYME_CHARACTER_AI_MODEL?.trim() || DEFAULT_OPENAI_MODEL;
}

export async function generateCharacterDraft(
  input: unknown,
  requestOptions: CharacterGenerationRequestOptions = {},
): Promise<CharacterDraftResponse> {
  const request = characterGenerationRequestSchema.parse(input);
  if (currentProvider() === 'fixture') {
    return toResponse(generateFixtureDraft(request), {
      provider: 'fixture',
      model: FIXTURE_MODEL,
      fallbackUsed: false,
    });
  }

  if (!process.env.OPENAI_API_KEY?.trim()) {
    throw new CharacterForgeConfigurationError('OpenAI API key is not configured.');
  }

  const model = currentModel();
  const { output } = await generateText({
    model: openai.chat(model),
    system: CHARACTER_FORGE_SYSTEM_PROMPT,
    prompt: buildCharacterForgePrompt(request),
    output: Output.object({ schema: generatedCharacterDraftSchema }),
    providerOptions: {
      openai: { reasoningEffort: 'medium' },
    },
    maxOutputTokens: 1400,
    abortSignal: requestOptions.abortSignal,
    timeout: CHARACTER_GENERATION_TIMEOUT_MS,
    maxRetries: CHARACTER_GENERATION_MAX_RETRIES,
  });

  if (!output) throw new Error('Character Forge did not return a draft.');
  return toResponse(output, {
    provider: 'openai',
    model,
    fallbackUsed: false,
  });
}

export {
  CHARACTER_FORGE_SYSTEM_PROMPT,
  buildCharacterForgePrompt,
  characterGenerationRequestSchema,
  generatedCharacterDraftSchema,
};
export type { CharacterGenerationRequest };
