import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import {
  computeDefaultElementLayout,
  layoutsEqual,
  pickLayout,
  sanitizeLayout,
} from '@/lib/badgeLayout'
import type { BadgePrintLayoutValues } from '@/types/badgeLayout'

export type { BadgePrintLayoutValues } from '@/types/badgeLayout'

// ========================================================
// PERSISTED BADGE LAYOUT
//
// Saved layout lives in localStorage (key below) and survives refreshes,
// restarts and browser sessions until the browser's local storage is
// cleared. Editor pages work on a draft copy and call `saveSettings`
// only when the operator clicks "Save".
// ========================================================

export const BADGE_SETTINGS_STORAGE_KEY = 'badge-print-settings'

export const defaultBadgePrintSettings: BadgePrintLayoutValues =
  computeDefaultElementLayout()

interface BadgePrintState extends BadgePrintLayoutValues {
  /** Sanitize + persist a layout. Returns what was actually stored. */
  saveSettings: (data: BadgePrintLayoutValues) => BadgePrintLayoutValues
  /** Back to the default layout (persisted immediately). */
  resetSettings: () => void
}

export const useBadgePrintStore = create<BadgePrintState>()(
  persist<BadgePrintState, [], [], BadgePrintLayoutValues>(
    (set) => ({
      ...defaultBadgePrintSettings,

      saveSettings: (data) => {
        const next = sanitizeLayout(data)
        set(next)
        return next
      },

      resetSettings: () => set({ ...defaultBadgePrintSettings }),
    }),
    {
      name: BADGE_SETTINGS_STORAGE_KEY,

      // v5: badge size selection was removed (fixed 4 x 6 in).
      // Older versions stored a width/height; if the saved badge was not
      // 4 x 6 its coordinates are meaningless here, so defaults are used.
      version: 5,
      migrate: (persisted) => {
        const old = (persisted ?? {}) as Record<string, unknown>
        const wasOtherSize =
          (typeof old.badgeWidthIn === 'number' && old.badgeWidthIn !== 4) ||
          (typeof old.badgeHeightIn === 'number' && old.badgeHeightIn !== 6)
        return wasOtherSize
          ? { ...defaultBadgePrintSettings }
          : sanitizeLayout(old)
      },

      // Only layout values are persisted (never functions).
      partialize: (state) => pickLayout(state),

      // Persisted data can never put the store in an invalid state.
      merge: (persisted, current) => ({
        ...current,
        ...sanitizeLayout(
          persisted as Partial<Record<keyof BadgePrintLayoutValues, unknown>>,
        ),
      }),
    },
  ),
)

export function selectLayout(state: BadgePrintState): BadgePrintLayoutValues {
  return pickLayout(state)
}

/** Reads what is REALLY in localStorage right now (used to verify Save). */
export function readPersistedLayout(): BadgePrintLayoutValues | null {
  try {
    const raw = window.localStorage.getItem(BADGE_SETTINGS_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { state?: Record<string, unknown> }
    return parsed?.state ? sanitizeLayout(parsed.state) : null
  } catch {
    return null
  }
}

export function isLayoutPersisted(expected: BadgePrintLayoutValues): boolean {
  const stored = readPersistedLayout()
  return !!stored && layoutsEqual(stored, expected)
}

/**
 * True once the persisted layout has been loaded from localStorage.
 * Also keeps multiple browser tabs in sync (e.g. settings saved in one tab
 * are immediately used by the print tab).
 */
export function useBadgeSettingsHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    if (useBadgePrintStore.persist.hasHydrated()) {
      setHydrated(true)
      return
    }
    return useBadgePrintStore.persist.onFinishHydration(() =>
      setHydrated(true),
    )
  }, [])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === BADGE_SETTINGS_STORAGE_KEY) {
        void useBadgePrintStore.persist.rehydrate()
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  return hydrated
}
