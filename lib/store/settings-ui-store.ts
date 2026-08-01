'use client'

import { create } from 'zustand'

type SettingsUiState = {
  open: boolean
  openSettings: () => void
  closeSettings: () => void
  toggleSettings: () => void
}

/** Ephemeral UI flag — not persisted. */
export const useSettingsUiStore = create<SettingsUiState>((set) => ({
  open: false,
  openSettings: () => set({ open: true }),
  closeSettings: () => set({ open: false }),
  toggleSettings: () => set((state) => ({ open: !state.open })),
}))
