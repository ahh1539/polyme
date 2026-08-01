'use client'

import Link from 'next/link'
import { useMemo } from 'react'
import { CharacterCardPreview } from '@/components/select/CharacterCardPreview'
import { computeMeLO } from '@/lib/avatar'
import type { AvatarConfig } from '@/lib/avatar/types'
import { cloneConfig } from '@/lib/characters/types'
import {
  useSavedCharactersStore,
  type SavedCharacter,
} from '@/lib/store/saved-characters-store'

type OpponentRosterPickerProps = {
  opponentConfig: AvatarConfig | null
  onPick: (config: AvatarConfig) => void
}

function isSameLook(a: AvatarConfig, b: AvatarConfig): boolean {
  return (
    a.quick.name === b.quick.name &&
    a.quick.skinTone === b.quick.skinTone &&
    a.quick.outfitColor === b.quick.outfitColor &&
    a.quick.hairColor === b.quick.hairColor &&
    a.quick.hairStyle === b.quick.hairStyle &&
    a.quick.heightCm === b.quick.heightCm &&
    a.quick.build === b.quick.build &&
    a.quick.bodyType === b.quick.bodyType
  )
}

function OpponentCard({
  character,
  selected,
  onPick,
}: {
  character: SavedCharacter
  selected: boolean
  onPick: () => void
}) {
  const melo = useMemo(() => computeMeLO(character.config), [character.config])

  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={selected}
      className={`overflow-hidden rounded-2xl border-[3px] border-[var(--poly-ink)] text-left shadow-[3px_3px_0_var(--poly-ink)] transition hover:-translate-y-0.5 ${
        selected
          ? 'bg-[var(--poly-coral)]/25 ring-2 ring-[var(--poly-coral)]'
          : 'bg-white hover:bg-[var(--poly-banana)]/40'
      }`}
    >
      <div className="aspect-[4/3] w-full">
        <CharacterCardPreview
          quick={character.config.quick}
          active={selected}
          compact
        />
      </div>
      <div className="space-y-0.5 p-2.5">
        <p className="truncate text-sm font-black">{character.name}</p>
        <p className="text-[10px] font-bold text-[var(--poly-ink-muted)]">
          MeLO {melo.score} · {melo.label}
        </p>
      </div>
    </button>
  )
}

export function OpponentRosterPicker({
  opponentConfig,
  onPick,
}: OpponentRosterPickerProps) {
  const savedCharacters = useSavedCharactersStore((s) => s.savedCharacters)

  if (savedCharacters.length === 0) {
    return (
      <div className="rounded-2xl border-[3px] border-dashed border-[var(--poly-ink)] bg-white/70 px-4 py-5 text-center shadow-[3px_3px_0_var(--poly-ink)]">
        <p className="text-sm font-bold text-[var(--poly-ink)]">
          Save at least one character to duel.
        </p>
        <p className="mt-1 text-xs font-semibold text-[var(--poly-ink-muted)]">
          Create a PolyMe, save it to your roster, then pick them as the opponent.
        </p>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          <Link
            href="/create"
            className="rounded-full bg-[var(--poly-coral)] px-3 py-1.5 text-xs font-black text-white shadow-[2px_2px_0_var(--poly-ink)]"
          >
            Create character
          </Link>
          <Link
            href="/select"
            className="rounded-full bg-white px-3 py-1.5 text-xs font-black text-[var(--poly-ink)] shadow-[2px_2px_0_var(--poly-ink)]"
          >
            Open roster
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-black uppercase tracking-wider text-[var(--poly-ink-muted)]">
        Opponent roster
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {savedCharacters.map((character) => {
          const selected =
            opponentConfig != null &&
            isSameLook(opponentConfig, character.config) &&
            (opponentConfig.quick.name?.trim() || character.name) ===
              character.name
          return (
            <OpponentCard
              key={character.id}
              character={character}
              selected={selected}
              onPick={() => {
                const snapshot = cloneConfig(character.config)
                if (!snapshot.quick.name?.trim()) {
                  snapshot.quick = { ...snapshot.quick, name: character.name }
                }
                onPick(snapshot)
              }}
            />
          )
        })}
      </div>
    </div>
  )
}
