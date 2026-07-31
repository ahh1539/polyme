import { z } from 'zod';
import {
  HEX_COLOR_PATTERN,
  QUICK_AGE_MAX,
  QUICK_AGE_MIN,
  QUICK_HEIGHT_MAX,
  QUICK_HEIGHT_MIN,
  QUICK_NAME_MAX_LENGTH,
} from '@/lib/avatar/validation';

const buildSchema = z.enum(['slim', 'average', 'stocky', 'tank']);
const bodyTypeSchema = z.enum(['bean', 'brick', 'lanky', 'tank']);
const fitnessSchema = z.enum(['couch', 'casual', 'active', 'beast']);
const traitSchema = z.enum([
  'caffeinated',
  'stubborn',
  'afraidOfBirds',
  'dadJokeEnergy',
  'clumsy',
]);
const hairStyleSchema = z.enum([
  'bald',
  'short',
  'messy',
  'ponytail',
  'afro',
  'mohawk',
  'bun',
  'long',
]);
const dominantHandSchema = z.enum(['left', 'right', 'ambidextrous']);

const traitsSchema = z
  .array(traitSchema)
  .max(2)
  .refine((traits) => new Set(traits).size === traits.length, {
    message: 'Traits must not contain duplicates.',
  });

export const characterBriefSchema = z
  .object({
    concept: z.string().trim().min(1).max(140),
    visualBrief: z.string().trim().min(1).max(360),
  })
  .strict();

export const quickStatsSchema = z
  .object({
    heightCm: z.number().finite().int().min(QUICK_HEIGHT_MIN).max(QUICK_HEIGHT_MAX),
    build: buildSchema,
    age: z.number().finite().int().min(QUICK_AGE_MIN).max(QUICK_AGE_MAX),
    bodyType: bodyTypeSchema,
    fitness: fitnessSchema,
    traits: traitsSchema,
    skinTone: z.string().regex(HEX_COLOR_PATTERN),
    hairStyle: hairStyleSchema,
    hairColor: z.string().regex(HEX_COLOR_PATTERN),
    outfitColor: z.string().regex(HEX_COLOR_PATTERN),
    name: z.string().trim().min(1).max(QUICK_NAME_MAX_LENGTH).optional(),
  })
  .strict();

const completeAdvancedStatsSchema = z
  .object({
    pushUps: z.number().finite().min(0).max(100),
    cardioFeel: z.number().finite().min(0).max(100),
    reaction: z.number().finite().min(0).max(100),
    combatSports: z.number().finite().min(0).max(100),
    sleepHours: z.number().finite().min(3).max(10).multipleOf(0.5),
    caffeine: z.number().finite().min(0).max(100),
    fearOfAnimals: z.number().finite().min(0).max(100),
    stubbornness: z.number().finite().min(0).max(100),
    clumsiness: z.number().finite().min(0).max(100),
    dominantHand: dominantHandSchema,
  })
  .strict();

export const advancedStatsSchema = completeAdvancedStatsSchema.partial().strict();

export const avatarConfigSchema = z
  .object({
    quick: quickStatsSchema,
    advanced: advancedStatsSchema.optional(),
    brief: characterBriefSchema.optional(),
  })
  .strict();

/** The LLM has no access to persisted briefs; the service attaches it from top-level output. */
export const generatedCharacterDraftSchema = z
  .object({
    config: z
      .object({
        quick: quickStatsSchema.extend({
          name: z.string().trim().min(1).max(24),
        }),
        advanced: completeAdvancedStatsSchema,
      })
      .strict(),
    concept: z.string().trim().min(1).max(140),
    visualBrief: z.string().trim().min(1).max(360),
    mappingNotes: z.array(z.string().trim().min(1).max(220)).max(4),
    statNotes: z.array(z.string().trim().min(1).max(220)).max(4),
  })
  .strict();

export const characterGenerationRequestSchema = z
  .object({
    prompt: z.string().trim().min(3).max(1200),
    mode: z.enum(['create', 'refine']),
    baseConfig: avatarConfigSchema.optional(),
  })
  .strict()
  .superRefine((request, ctx) => {
    if (request.mode === 'refine' && !request.baseConfig) {
      ctx.addIssue({
        code: 'custom',
        path: ['baseConfig'],
        message: 'A base configuration is required for refinement.',
      });
    }
  });

export type CharacterGenerationRequest = z.infer<
  typeof characterGenerationRequestSchema
>;
export type GeneratedCharacterDraft = z.infer<
  typeof generatedCharacterDraftSchema
>;
