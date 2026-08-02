'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useMemo, useState } from 'react'
import { ArenaPicker } from '@/components/setup/ArenaPicker'
import { CustomScenarioBuilder } from '@/components/setup/CustomScenarioBuilder'
import { CharacterCardPreview } from '@/components/select/CharacterCardPreview'
import { SignInPrompt } from '@/components/auth/SignInPrompt'
import { useAuth } from '@/components/auth/AuthProvider'
import { ProfileAvatar } from '@/components/profile/ProfileAvatar'
import { listArenas, type ArenaId } from '@/lib/arenas'
import { launchAcceptedSocialBattle } from '@/lib/battle/social'
import {
  acceptSocialChallenge,
  addSocialFriend,
  createSocialChallenge,
  loadSocialChallenge,
  loadSocialDashboard,
  updateSocialProfile,
} from '@/lib/social/client'
import type {
  SocialChallengeDto,
  SocialDashboardDto,
  SocialFriendDto,
  SocialMode,
} from '@/lib/social/types'
import { SOCIAL_MAX_CLONE_COUNT } from '@/lib/social/types'
import { socialChallengeLinkView } from '@/lib/social/routing'
import { useSavedCharactersStore, type SavedCharacter } from '@/lib/store/saved-characters-store'
import { DEFAULT_CUSTOM_ENEMIES, type CustomEnemyPick } from '@/lib/scenarios'

const primaryButton =
  'inline-flex items-center justify-center rounded-xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-coral)] px-4 py-2.5 text-sm font-extrabold text-white shadow-[3px_3px_0_var(--poly-ink)] transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0'
const secondaryButton =
  'inline-flex items-center justify-center rounded-xl border-[3px] border-[var(--poly-ink)] bg-white px-4 py-2.5 text-sm font-extrabold text-[var(--poly-ink)] shadow-[3px_3px_0_var(--poly-ink)] transition hover:-translate-y-0.5 active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0'
const inputClass =
  'w-full rounded-xl border-[3px] border-[var(--poly-ink)] bg-white px-3 py-2.5 text-sm font-bold text-[var(--poly-ink)] outline-none transition focus:border-[var(--poly-coral)]'

function apiMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback
}

function seedForChallenge(): string {
  return `friend-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function totalEnemies(picks: CustomEnemyPick[]): number {
  return picks.reduce((sum, pick) => sum + pick.count, 0)
}

function formatDate(timestamp: number): string {
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  })
}

function modeLabel(mode: SocialMode): string {
  return mode === 'duel' ? 'Rivalry' : 'Squad Run'
}

function DashboardAtmosphere() {
  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_8%_8%,#ffd84d_0%,transparent_36%),radial-gradient(ellipse_at_96%_18%,#3db8ff_0%,transparent_34%),linear-gradient(155deg,#fff8ef_0%,#eaf6ff_48%,#ffe3dc_100%)]"
      />
      <div aria-hidden className="poly-grid-dots pointer-events-none absolute inset-0 opacity-25" />
    </>
  )
}

function ProfileStrip({
  profile,
  onRefresh,
}: {
  profile: SocialDashboardDto['profile']
  onRefresh: (next: SocialDashboardDto['profile']) => void
}) {
  const [editing, setEditing] = useState(false)
  const [handle, setHandle] = useState(profile.handle)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const save = async () => {
    setBusy(true)
    setError(null)
    try {
      const result = await updateSocialProfile({ handle })
      onRefresh(result.profile)
      setEditing(false)
    } catch (nextError) {
      setError(apiMessage(nextError, 'Could not update your handle.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white/85 p-4 shadow-[4px_4px_0_var(--poly-ink)] backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <ProfileAvatar image={profile.image} name={profile.displayName} size="lg" />
        <div className="min-w-0">
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">
            Your social identity
          </p>
          {editing ? (
            <div className="mt-1 flex flex-wrap gap-2">
              <input
                value={handle}
                onChange={(event) => setHandle(event.target.value)}
                maxLength={20}
                className={`${inputClass} max-w-[14rem] py-1.5`}
                aria-label="Social handle"
              />
              <button type="button" className={primaryButton} disabled={busy} onClick={() => void save()}>
                {busy ? 'Saving…' : 'Save'}
              </button>
              <button type="button" className={secondaryButton} onClick={() => setEditing(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <p className="truncate font-display text-2xl font-bold text-[var(--poly-ink)]">
              @{profile.handle}
              <span className="ml-2 text-sm font-extrabold text-[var(--poly-ink-muted)]">
                #{profile.friendCode}
              </span>
            </p>
          )}
          {error ? <p className="mt-1 text-xs font-bold text-[var(--poly-coral-deep)]">{error}</p> : null}
        </div>
      </div>
      {!editing ? (
        <button type="button" className={secondaryButton} onClick={() => setEditing(true)}>
          Edit handle
        </button>
      ) : null}
    </section>
  )
}

function ModeCard({
  mode,
  onClick,
}: {
  mode: SocialMode
  onClick: () => void
}) {
  const duel = mode === 'duel'
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group relative overflow-hidden rounded-3xl border-[4px] border-[var(--poly-ink)] p-5 text-left shadow-[6px_6px_0_var(--poly-ink)] transition hover:-translate-y-1 active:translate-y-0 ${
        duel ? 'bg-[var(--poly-coral)] text-white' : 'bg-[var(--poly-sky)] text-[var(--poly-ink)]'
      }`}
    >
      <span aria-hidden className="absolute -right-3 -top-7 rotate-12 text-[7rem] opacity-20 transition group-hover:rotate-6">
        {duel ? '⚡' : '✚'}
      </span>
      <span className="relative text-4xl" aria-hidden>{duel ? '🥊' : '🧃'}</span>
      <p className="relative mt-4 text-[10px] font-black uppercase tracking-[0.25em] opacity-75">
        {duel ? 'Send a fighter' : 'Join forces'}
      </p>
      <h2 className="relative mt-1 font-display text-3xl font-bold">{modeLabel(mode)}</h2>
      <p className={`relative mt-2 max-w-xs text-sm font-bold ${duel ? 'text-white/85' : 'text-[var(--poly-ink)]/75'}`}>
        {duel
          ? 'Lock your character. Let your friend pick the response.'
          : 'Two clone squads. One ridiculous enemy scenario.'}
      </p>
      <span className={`relative mt-5 inline-flex rounded-full border-2 border-[var(--poly-ink)] px-3 py-1 text-xs font-black ${duel ? 'bg-white text-[var(--poly-ink)]' : 'bg-white/70'}`}>
        Build challenge →
      </span>
    </button>
  )
}

function FriendList({ friends }: { friends: SocialFriendDto[] }) {
  if (friends.length === 0) {
    return (
      <div className="rounded-2xl border-[3px] border-dashed border-[var(--poly-ink)] bg-white/60 px-4 py-5 text-center">
        <p className="font-display text-xl font-bold">No rivals yet</p>
        <p className="mt-1 text-sm font-semibold text-[var(--poly-ink-muted)]">
          Add a handle and friend code below to unlock challenge cards.
        </p>
      </div>
    )
  }
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {friends.map((friend) => (
        <div key={friend.userId} className="flex items-center gap-3 rounded-xl border-[3px] border-[var(--poly-ink)] bg-white/80 px-3 py-2.5">
          <ProfileAvatar image={friend.image} name={friend.displayName} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-base font-bold">{friend.displayName}</p>
            <p className="truncate text-xs font-bold text-[var(--poly-ink-muted)]">@{friend.handle} · #{friend.friendCode}</p>
          </div>
          <span className="rounded-full bg-[var(--poly-mint)] px-2 py-1 text-[9px] font-black uppercase tracking-wide">Friend</span>
        </div>
      ))}
    </div>
  )
}

function AddFriendCard({ onAdded }: { onAdded: (friends: SocialFriendDto[]) => void }) {
  const [handle, setHandle] = useState('')
  const [friendCode, setFriendCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const result = await addSocialFriend({ handle, friendCode })
      onAdded(result.friends)
      setHandle('')
      setFriendCode('')
    } catch (nextError) {
      setError(apiMessage(nextError, 'Could not add that player.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)]/35 p-4 shadow-[3px_3px_0_var(--poly-ink)]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">Friend code</p>
          <h3 className="font-display text-xl font-bold">Bring someone into the arena</h3>
        </div>
        <span aria-hidden className="text-3xl">📬</span>
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_9rem_auto]">
        <input value={handle} onChange={(event) => setHandle(event.target.value)} placeholder="friend_handle" className={inputClass} aria-label="Friend handle" />
        <input value={friendCode} onChange={(event) => setFriendCode(event.target.value.toUpperCase())} maxLength={6} placeholder="A1B2C3" className={`${inputClass} uppercase`} aria-label="Friend code" />
        <button type="submit" className={primaryButton} disabled={busy}>{busy ? 'Adding…' : 'Add friend'}</button>
      </div>
      {error ? <p role="alert" className="mt-2 text-xs font-bold text-[var(--poly-coral-deep)]">{error}</p> : null}
    </form>
  )
}

function ChallengeCard({
  challenge,
  userId,
  onPlay,
  onRemix,
}: {
  challenge: SocialChallengeDto
  userId: string
  onPlay: (challenge: SocialChallengeDto) => void
  onRemix: (challenge: SocialChallengeDto) => void
}) {
  const inbound = challenge.recipient.userId === userId
  const opponent = inbound ? challenge.sender : challenge.recipient
  const result = challenge.latestAttempt
  const statusLabel = inbound
    ? challenge.status === 'accepted'
      ? 'Accepted · replayable'
      : 'Needs your response'
    : challenge.status === 'accepted'
      ? `Accepted · ${challenge.attemptCount} attempt${challenge.attemptCount === 1 ? '' : 's'}`
      : `Waiting on ${opponent.displayName}`
  const [copied, setCopied] = useState(false)

  const copyInvite = async () => {
    if (typeof window === 'undefined') return
    const url = `${window.location.origin}/friends?challenge=${encodeURIComponent(challenge.id)}`
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      setCopied(false)
    }
  }
  return (
    <article className="overflow-hidden rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white/90 shadow-[4px_4px_0_var(--poly-ink)]">
      <div className={`flex items-start justify-between gap-3 px-4 py-3 ${challenge.payload.mode === 'duel' ? 'bg-[var(--poly-coral)]/15' : 'bg-[var(--poly-sky)]/20'}`}>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border-2 border-[var(--poly-ink)] bg-white px-2 py-0.5 text-[9px] font-black uppercase tracking-wide">{modeLabel(challenge.payload.mode)}</span>
            <span className="text-[10px] font-black uppercase tracking-wide text-[var(--poly-ink-muted)]">{inbound ? 'Incoming' : 'Sent'} · {formatDate(challenge.updatedAt)}</span>
          </div>
          <h3 className="mt-1 truncate font-display text-xl font-bold">{challenge.payload.title}</h3>
        </div>
        <span className="shrink-0 text-3xl" aria-hidden>{challenge.payload.mode === 'duel' ? '🥊' : '🧃'}</span>
      </div>
      <div className="space-y-3 p-4">
        <div className="flex items-center gap-3 rounded-xl border-2 border-[var(--poly-ink)]/15 bg-[var(--poly-paper)] px-3 py-2">
          <span className="grid size-9 place-items-center rounded-lg border-2 border-[var(--poly-ink)] bg-[var(--poly-mint)] font-display font-bold">{opponent.displayName.charAt(0).toUpperCase() || 'P'}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-black">{inbound ? `${opponent.displayName} sent you ${challenge.payload.senderCharacter.name}` : `You sent ${opponent.displayName} ${challenge.payload.senderCharacter.name}`}</p>
            <p className="text-xs font-semibold text-[var(--poly-ink-muted)]">{challenge.payload.senderCloneCount} locked clones · {challenge.payload.arenaId} · {challenge.attemptCount} attempt{challenge.attemptCount === 1 ? '' : 's'}</p>
          </div>
        </div>
        {challenge.payload.description ? <p className="text-sm font-semibold leading-snug text-[var(--poly-ink-muted)]">{challenge.payload.description}</p> : null}
        {result ? (
          <p className="rounded-xl border-2 border-[var(--poly-ink)] bg-[var(--poly-mint)]/35 px-3 py-2 text-xs font-black">
            Latest result: {result.winner === 'player' ? 'the responder won' : result.winner === 'enemy' ? 'the challenge held' : 'a draw'} · {result.durationTicks} ticks
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          {inbound ? <button type="button" className={primaryButton} onClick={() => onPlay(challenge)}>Play challenge →</button> : <span className={`rounded-xl border-2 border-[var(--poly-ink)] px-3 py-2 text-xs font-black ${challenge.status === 'accepted' ? 'bg-[var(--poly-mint)]' : 'bg-[var(--poly-banana)]/45'}`}>{statusLabel}</span>}
          {challenge.payload.mode === 'squad' ? <button type="button" className={secondaryButton} onClick={() => onRemix(challenge)}>Remix scenario</button> : null}
          <button type="button" className={secondaryButton} onClick={() => void copyInvite()}>{copied ? 'Link copied!' : 'Copy invite link'}</button>
        </div>
      </div>
    </article>
  )
}

function CharacterChoice({
  characters,
  selectedId,
  onSelect,
}: {
  characters: SavedCharacter[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  if (characters.length === 0) {
    return <p className="rounded-xl border-2 border-dashed border-[var(--poly-ink)] px-3 py-3 text-sm font-bold text-[var(--poly-ink-muted)]">Save a character to your cloud roster first.</p>
  }
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
      {characters.map((character) => {
        const selected = character.id === selectedId
        return (
          <button
            key={character.id}
            type="button"
            onClick={() => onSelect(character.id)}
            aria-pressed={selected}
            className={`overflow-hidden rounded-xl border-[3px] border-[var(--poly-ink)] text-left shadow-[2px_2px_0_var(--poly-ink)] transition hover:-translate-y-0.5 ${selected ? 'bg-[var(--poly-sky)] ring-2 ring-[var(--poly-coral)]' : 'bg-white hover:bg-[var(--poly-banana)]/30'}`}
          >
            <CharacterCardPreview quick={character.config.quick} active={selected} compact />
            <span className="block truncate px-2 py-2 text-xs font-black">{character.name}</span>
          </button>
        )
      })}
    </div>
  )
}

function Composer({
  mode,
  friends,
  characters,
  userId,
  initialChallenge,
  onBack,
  onSent,
}: {
  mode: SocialMode
  friends: SocialFriendDto[]
  characters: SavedCharacter[]
  userId: string
  initialChallenge?: SocialChallengeDto | null
  onBack: () => void
  onSent: (challenge: SocialChallengeDto) => void
}) {
  const initialFriendId = initialChallenge
    ? initialChallenge.sender.userId === userId
      ? initialChallenge.recipient.userId
      : initialChallenge.sender.userId
    : friends[0]?.userId ?? ''
  const [friendId, setFriendId] = useState(initialFriendId)
  const [characterId, setCharacterId] = useState(
    characters.find((character) => character.cloudId)?.id ?? '',
  )
  const [title, setTitle] = useState(initialChallenge ? `${initialChallenge.payload.title} remix` : '')
  const [description, setDescription] = useState(initialChallenge?.payload.description ?? '')
  const [arenaId, setArenaId] = useState<ArenaId>(initialChallenge?.payload.arenaId ?? 'plains')
  const [cloneCount, setCloneCount] = useState(initialChallenge?.payload.senderCloneCount ?? (mode === 'duel' ? 10 : 15))
  const [picks, setPicks] = useState<CustomEnemyPick[]>(initialChallenge?.payload.customEnemies.map((pick) => ({ ...pick })) ?? DEFAULT_CUSTOM_ENEMIES.map((pick) => ({ ...pick })))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const arenas = useMemo(() => listArenas(), [])
  const selectedFriend = friends.find((friend) => friend.userId === friendId)
  const cloudCharacters = characters.filter((item) => item.cloudId)
  const character = cloudCharacters.find((item) => item.id === characterId)

  const toggleEnemy = (kind: CustomEnemyPick['kind'], defaultCount: number) => {
    setPicks((current) => current.some((pick) => pick.kind === kind)
      ? current.filter((pick) => pick.kind !== kind)
      : [...current, { kind, count: defaultCount }])
  }
  const setEnemyCount = (kind: CustomEnemyPick['kind'], count: number) => {
    setPicks((current) => current.map((pick) => pick.kind === kind ? { ...pick, count } : pick))
  }

  const submit = async () => {
    if (!selectedFriend || !character) {
      setError('Choose a friend and a cloud-saved character first.')
      return
    }
    if (mode === 'squad' && totalEnemies(picks) < 1) {
      setError('Give the Squad Run at least one enemy.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const result = await createSocialChallenge({
        recipientId: selectedFriend.userId,
        payload: {
          mode,
          title: title.trim() || (mode === 'duel' ? `${character.name} says hello` : 'A deeply questionable team-up'),
          description: description.trim(),
          arenaId,
          seed: seedForChallenge(),
          senderCharacter: {
            sourceKey: character.sourceKey,
            name: character.name,
            config: character.config,
          },
          senderCloneCount: cloneCount,
          customEnemies: mode === 'squad' ? picks : [],
        },
      })
      onSent(result.challenge)
    } catch (nextError) {
      setError(apiMessage(nextError, 'Could not send that challenge.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <button type="button" onClick={onBack} className="text-xs font-black uppercase tracking-[0.18em] text-[var(--poly-coral-deep)] hover:underline">← Friends hub</button>
          <p className="mt-3 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">Challenge composer</p>
          <h1 className="font-display text-4xl font-bold tracking-tight">Build a {modeLabel(mode)}</h1>
        </div>
        <span className="rounded-full border-2 border-[var(--poly-ink)] bg-[var(--poly-banana)] px-3 py-1 text-xs font-black uppercase tracking-wide">Private invite</span>
      </div>

      {cloudCharacters.length === 0 ? <div className="rounded-xl border-[3px] border-[var(--poly-coral-deep)] bg-[var(--poly-coral)]/10 px-4 py-3 text-sm font-bold text-[var(--poly-coral-deep)]">Your cloud roster is still empty. Save a character while signed in, then come back here.</div> : null}

      <div className="grid gap-5 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-5">
          <section className="space-y-3 rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white/85 p-4 shadow-[4px_4px_0_var(--poly-ink)]">
            <div className="flex items-end justify-between gap-2"><div><p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">01 · Pick the recipient</p><h2 className="font-display text-2xl font-bold">Who gets the card?</h2></div><span aria-hidden className="text-3xl">📨</span></div>
            {friends.length === 0 ? <p className="text-sm font-semibold text-[var(--poly-ink-muted)]">Add a friend from the hub first.</p> : <select value={friendId} onChange={(event) => setFriendId(event.target.value)} className={inputClass} aria-label="Challenge recipient">{friends.map((friend) => <option key={friend.userId} value={friend.userId}>@{friend.handle} · {friend.displayName}</option>)}</select>}
          </section>

          <section className="space-y-3 rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white/85 p-4 shadow-[4px_4px_0_var(--poly-ink)]">
            <div><p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">02 · Lock your side</p><h2 className="font-display text-2xl font-bold">Choose the character</h2></div>
            <CharacterChoice characters={cloudCharacters} selectedId={characterId} onSelect={setCharacterId} />
            <div className="space-y-2 border-t-2 border-[var(--poly-ink)]/10 pt-3"><div className="flex items-end justify-between"><label htmlFor="social-clone-count" className="text-xs font-black uppercase tracking-wide">Your clone squad</label><span className="font-display text-2xl font-bold tabular-nums">{cloneCount}</span></div><input id="social-clone-count" type="range" min={1} max={mode === 'duel' ? 40 : SOCIAL_MAX_CLONE_COUNT} value={cloneCount} onChange={(event) => setCloneCount(Number(event.target.value))} className="poly-slider w-full" /><p className="text-xs font-semibold text-[var(--poly-ink-muted)]">This side is locked when the card is sent.</p></div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="space-y-3 rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white/85 p-4 shadow-[4px_4px_0_var(--poly-ink)]">
            <div><p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">03 · Give it a name</p><h2 className="font-display text-2xl font-bold">Make them curious</h2></div>
            <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={64} placeholder={mode === 'duel' ? 'The one where I win' : 'Goose gauntlet with a buddy'} className={inputClass} aria-label="Challenge title" />
            <textarea value={description} onChange={(event) => setDescription(event.target.value)} maxLength={180} rows={3} placeholder="Optional note, taunt, or survival tip…" className={`${inputClass} resize-none`} aria-label="Challenge description" />
          </section>

          <section className="space-y-3 rounded-2xl border-[3px] border-[var(--poly-ink)] bg-white/85 p-4 shadow-[4px_4px_0_var(--poly-ink)]">
            <div><p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">04 · Set the stage</p><h2 className="font-display text-2xl font-bold">Arena rules</h2></div>
            <ArenaPicker arenas={arenas} arenaId={arenaId} onSelect={setArenaId} />
            {mode === 'squad' ? <CustomScenarioBuilder picks={picks} onToggle={toggleEnemy} onSetCount={setEnemyCount} /> : <p className="rounded-xl border-2 border-dashed border-[var(--poly-ink)] bg-[var(--poly-banana)]/25 px-3 py-3 text-sm font-bold">Your friend chooses their response fighter. Same arena, same seed, clean little rivalry.</p>}
          </section>
        </div>
      </div>

      {error ? <p role="alert" className="rounded-xl border-[3px] border-[var(--poly-coral-deep)] bg-[var(--poly-coral)]/10 px-4 py-3 text-sm font-bold text-[var(--poly-coral-deep)]">{error}</p> : null}
      <div className="sticky bottom-0 z-10 -mx-4 border-t-[3px] border-[var(--poly-ink)] bg-[color-mix(in_srgb,var(--poly-paper)_92%,transparent)] px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3"><p className="text-sm font-bold text-[var(--poly-ink-muted)]">{selectedFriend ? <>Sending to <span className="text-[var(--poly-ink)]">@{selectedFriend.handle}</span></> : 'Pick a friend to send this card'}</p><button type="button" className={primaryButton} disabled={busy || !selectedFriend || !character || (mode === 'squad' && totalEnemies(picks) < 1)} onClick={() => void submit()}>{busy ? 'Sealing card…' : `Send ${modeLabel(mode)} →`}</button></div>
      </div>
    </section>
  )
}

function PlaySheet({
  challenge,
  characters,
  onBack,
  onStarted,
}: {
  challenge: SocialChallengeDto
  characters: SavedCharacter[]
  onBack: () => void
  onStarted: () => void
}) {
  const router = useRouter()
  const cloudCharacters = characters.filter((character) => character.cloudId)
  const [characterId, setCharacterId] = useState(cloudCharacters[0]?.id ?? '')
  const [cloneCount, setCloneCount] = useState(Math.min(challenge.payload.mode === 'duel' ? 40 : 80, 10))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const selected = cloudCharacters.find((character) => character.id === characterId)

  const play = async () => {
    if (!selected) {
      setError('Pick a cloud-saved character first.')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const accepted = await acceptSocialChallenge(challenge.id, {
        characterSourceKey: selected.sourceKey,
        cloneCount,
      })
      const launched = launchAcceptedSocialBattle(accepted)
      if (!launched.ok) throw new Error(launched.error)
      onStarted()
      router.push('/battle')
    } catch (nextError) {
      setError(apiMessage(nextError, 'Could not start this challenge.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><button type="button" onClick={onBack} className="text-xs font-black uppercase tracking-[0.18em] text-[var(--poly-coral-deep)] hover:underline">← Friends hub</button><p className="mt-3 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">Incoming {modeLabel(challenge.payload.mode)}</p><h1 className="font-display text-4xl font-bold tracking-tight">Answer {challenge.payload.senderCharacter.name}</h1></div><span className="rounded-full border-2 border-[var(--poly-ink)] bg-[var(--poly-mint)] px-3 py-1 text-xs font-black uppercase tracking-wide">Replayable card</span></div>
      <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <section className="rounded-3xl border-[4px] border-[var(--poly-ink)] bg-[var(--poly-coral)] p-5 text-white shadow-[6px_6px_0_var(--poly-ink)]"><p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/75">{challenge.payload.title}</p><h2 className="mt-2 font-display text-3xl font-bold">{challenge.payload.senderCharacter.name} is waiting.</h2><p className="mt-3 text-sm font-bold text-white/85">{challenge.payload.description || 'Pick your response fighter and see what happens.'}</p><div className="mt-5 grid grid-cols-2 gap-2 text-center"><div className="rounded-xl border-2 border-white/50 bg-black/10 px-2 py-2"><p className="text-[10px] font-black uppercase opacity-75">Their squad</p><p className="font-display text-2xl font-bold">{challenge.payload.senderCloneCount}</p></div><div className="rounded-xl border-2 border-white/50 bg-black/10 px-2 py-2"><p className="text-[10px] font-black uppercase opacity-75">Arena</p><p className="font-display text-lg font-bold capitalize">{challenge.payload.arenaId}</p></div></div></section>
        <section className="space-y-4 rounded-3xl border-[4px] border-[var(--poly-ink)] bg-white/90 p-5 shadow-[6px_6px_0_var(--poly-ink)]"><div><p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">Your response</p><h2 className="font-display text-2xl font-bold">Choose who answers</h2></div><CharacterChoice characters={cloudCharacters} selectedId={characterId} onSelect={setCharacterId} /><div className="space-y-2"><div className="flex items-end justify-between"><label htmlFor="response-clone-count" className="text-xs font-black uppercase tracking-wide">Your clone squad</label><span className="font-display text-2xl font-bold tabular-nums">{cloneCount}</span></div><input id="response-clone-count" type="range" min={1} max={challenge.payload.mode === 'duel' ? 40 : 80} value={cloneCount} onChange={(event) => setCloneCount(Number(event.target.value))} className="poly-slider w-full" /></div>{error ? <p role="alert" className="rounded-xl border-2 border-[var(--poly-coral-deep)] bg-[var(--poly-coral)]/10 px-3 py-2 text-xs font-bold text-[var(--poly-coral-deep)]">{error}</p> : null}<button type="button" className={`${primaryButton} w-full`} disabled={busy || !selected} onClick={() => void play()}>{busy ? 'Loading arena…' : `Play ${modeLabel(challenge.payload.mode)} →`}</button></section>
      </div>
    </section>
  )
}

function SocialWorkspace({
  userId,
  requestedChallengeId,
}: {
  userId: string
  requestedChallengeId?: string
}) {
  const savedCharacters = useSavedCharactersStore((state) => state.savedCharacters)
  const [dashboard, setDashboard] = useState<SocialDashboardDto | null>(null)
  const [view, setView] = useState<{ type: 'hub' } | { type: 'compose'; mode: SocialMode; challenge?: SocialChallengeDto } | { type: 'play'; challenge: SocialChallengeDto }>({ type: 'hub' })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [linkNotice, setLinkNotice] = useState<string | null>(null)

  const refresh = async () => {
    setLoading(true)
    setError(null)
    try {
      setDashboard(await loadSocialDashboard())
    } catch (nextError) {
      setError(apiMessage(nextError, 'Could not load the friends hub.'))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const nextDashboard = await loadSocialDashboard()
        if (!active) return
        let linkedChallenge = requestedChallengeId
          ? nextDashboard.challenges.find((challenge) => challenge.id === requestedChallengeId)
          : undefined

        // Dashboard cards are intentionally bounded. A private invite link
        // must still resolve an older challenge directly.
        if (requestedChallengeId && !linkedChallenge) {
          try {
            const direct = await loadSocialChallenge(requestedChallengeId)
            linkedChallenge = direct.challenge
          } catch {
            // Keep the normal deck visible when the link is stale or private.
          }
        }

        if (!active) return
        const linkView = socialChallengeLinkView(linkedChallenge, userId)
        const requested = linkView === 'play' ? linkedChallenge : undefined
        const senderChallenge =
          linkView === 'hub' && linkedChallenge?.sender.userId === userId
            ? linkedChallenge
            : undefined
        setDashboard(
          linkedChallenge &&
            !nextDashboard.challenges.some((challenge) => challenge.id === linkedChallenge?.id)
            ? { ...nextDashboard, challenges: [linkedChallenge, ...nextDashboard.challenges] }
            : nextDashboard,
        )
        setLinkNotice(
          senderChallenge
            ? `You sent this card to @${senderChallenge.recipient.handle}. Only they can play it.`
            : null,
        )
        setView(requested ? { type: 'play', challenge: requested } : { type: 'hub' })
      } catch (nextError) {
        if (active) setError(apiMessage(nextError, 'Could not load the friends hub.'))
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [requestedChallengeId, userId])

  if (loading && !dashboard) {
    return <div className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-center py-32"><p className="text-sm font-bold text-[var(--poly-ink-muted)]">Loading your challenge deck…</p></div>
  }
  if (!dashboard) {
    return <div className="relative z-10 mx-auto w-full max-w-xl py-24"><div className="rounded-2xl border-[3px] border-[var(--poly-coral-deep)] bg-white/90 p-5 text-center shadow-[4px_4px_0_var(--poly-ink)]"><p className="font-display text-2xl font-bold">The social deck is stuck</p><p className="mt-2 text-sm font-semibold text-[var(--poly-ink-muted)]">{error ?? 'Try refreshing the page.'}</p><button type="button" className={`${primaryButton} mt-4`} onClick={() => void refresh()}>Try again</button></div></div>
  }

  if (view.type === 'compose') {
    return <Composer mode={view.mode} friends={dashboard.friends} characters={savedCharacters} userId={userId} initialChallenge={view.challenge} onBack={() => setView({ type: 'hub' })} onSent={(challenge) => { setDashboard((current) => current ? { ...current, challenges: [challenge, ...current.challenges] } : current); setView({ type: 'hub' }) }} />
  }
  if (view.type === 'play') {
    return <PlaySheet challenge={view.challenge} characters={savedCharacters} onBack={() => setView({ type: 'hub' })} onStarted={() => setView({ type: 'hub' })} />
  }

  const incoming = dashboard.challenges.filter((challenge) => challenge.recipient.userId === userId)
  const outgoing = dashboard.challenges.filter((challenge) => challenge.sender.userId === userId)
  return (
    <>
      <header className="relative z-10 flex flex-wrap items-end justify-between gap-4"><div><Link href="/" className="text-xs font-black uppercase tracking-[0.18em] text-[var(--poly-coral-deep)] hover:underline">← PolyMe home</Link><p className="mt-4 text-[10px] font-black uppercase tracking-[0.2em] text-[var(--poly-ink-muted)]">The friend zone, but with gorillas</p><h1 className="font-display text-5xl font-bold tracking-tight sm:text-6xl">Play with friends.</h1><p className="mt-3 max-w-xl text-base font-bold leading-snug text-[var(--poly-ink-muted)]">Send a fighter, build a ridiculous team-up, and leave replayable challenge cards in each other&apos;s inbox.</p></div><button type="button" className={secondaryButton} onClick={() => void refresh()}>↻ Refresh deck</button></header>
      {linkNotice ? <p role="status" className="relative z-10 rounded-2xl border-[3px] border-[var(--poly-ink)] bg-[var(--poly-banana)]/70 px-4 py-3 text-sm font-bold shadow-[4px_4px_0_var(--poly-ink)]">{linkNotice}</p> : null}
      <ProfileStrip profile={dashboard.profile} onRefresh={(profile) => setDashboard({ ...dashboard, profile })} />
      <section className="grid gap-4 md:grid-cols-2"><ModeCard mode="duel" onClick={() => setView({ type: 'compose', mode: 'duel' })} /><ModeCard mode="squad" onClick={() => setView({ type: 'compose', mode: 'squad' })} /></section>
      <section className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]"><div className="space-y-3"><div className="flex items-end justify-between gap-2"><div><p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">Your circle · {dashboard.friends.length}</p><h2 className="font-display text-3xl font-bold">Friends</h2></div></div><FriendList friends={dashboard.friends} /><AddFriendCard onAdded={(friends) => setDashboard({ ...dashboard, friends })} /></div><div className="space-y-3"><div className="flex items-end justify-between gap-2"><div><p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">Incoming · {incoming.length}</p><h2 className="font-display text-3xl font-bold">Challenge deck</h2></div></div>{incoming.length === 0 ? <div className="rounded-2xl border-[3px] border-dashed border-[var(--poly-ink)] bg-white/60 px-4 py-6 text-center"><p className="font-display text-xl font-bold">Nothing incoming</p><p className="mt-1 text-sm font-semibold text-[var(--poly-ink-muted)]">Your next questionable matchup will land here.</p></div> : incoming.slice(0, 4).map((challenge) => <ChallengeCard key={challenge.id} challenge={challenge} userId={userId} onPlay={(next) => setView({ type: 'play', challenge: next })} onRemix={(next) => setView({ type: 'compose', mode: 'squad', challenge: next })} />)}</div></section>
      {outgoing.length > 0 ? <section className="space-y-3"><div><p className="text-[10px] font-black uppercase tracking-[0.18em] text-[var(--poly-ink-muted)]">Outbox · {outgoing.length}</p><h2 className="font-display text-3xl font-bold">Cards you sent</h2></div><div className="grid gap-4 lg:grid-cols-2">{outgoing.slice(0, 6).map((challenge) => <ChallengeCard key={challenge.id} challenge={challenge} userId={userId} onPlay={(next) => setView({ type: 'play', challenge: next })} onRemix={(next) => setView({ type: 'compose', mode: 'squad', challenge: next })} />)}</div></section> : null}
    </>
  )
}

export function SocialHub({ requestedChallengeId }: { requestedChallengeId?: string } = {}) {
  const { status, user } = useAuth()
  if (status === 'loading') {
    return <main className="min-h-screen bg-[var(--poly-paper)] p-6"><p className="mx-auto max-w-xl py-24 text-center text-sm font-bold text-[var(--poly-ink-muted)]">Checking your account…</p></main>
  }
  if (status !== 'signed-in' || !user) {
    return <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[var(--poly-paper)] px-4 py-12"><DashboardAtmosphere /><div className="relative z-10 w-full max-w-md"><Link href="/" className="mb-4 inline-block text-sm font-bold text-[var(--poly-coral-deep)] hover:underline">← Home</Link><SignInPrompt heading="Sign in to play with friends" body="Your solo roster stays guest-friendly. Sign in when you want private challenge cards, friend codes, and squad runs." callbackUrl={requestedChallengeId ? `/friends?challenge=${encodeURIComponent(requestedChallengeId)}` : '/friends'} /></div></main>
  }
  return <main className="relative min-h-screen overflow-hidden bg-[var(--poly-paper)] px-4 pb-12 pt-8 sm:px-6 sm:pt-10"><DashboardAtmosphere /><div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-7"><SocialWorkspace userId={user.id} requestedChallengeId={requestedChallengeId} /></div></main>
}
