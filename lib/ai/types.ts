import type { AvatarConfig, CombatAttrs, MeLOResult } from '@/lib/avatar';

export type CharacterDraft = {
  config: AvatarConfig;
  concept: string;
  visualBrief: string;
  mappingNotes: string[];
  statNotes: string[];
};

export type CharacterDraftResponse = {
  draft: CharacterDraft;
  evaluation: {
    resolvedAdvanced: AvatarConfig['advanced'];
    combatAttrs: CombatAttrs;
    melo: MeLOResult;
    warnings: string[];
  };
  provider: {
    provider: 'openai' | 'fixture';
    model: string;
    /** Retained for the existing creator contract; this single-provider service never falls back. */
    fallbackUsed: false;
  };
};
