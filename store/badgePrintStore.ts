import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import {
  DEFAULT_BADGE_DIMENSION,
  computeDefaultElementLayout,
} from '@/lib/badgeLayout'

// ========================================================
// LAYOUT VALUES (persisted)
//
// The persisted store contains only the last explicitly saved
// badge layout. The editor page works with a separate draft copy
// and writes that draft here only when Save is clicked.
//
// Reset writes the default layout back to the persisted store so
// a hard refresh after Reset always starts from the default layout.
// ========================================================

export interface BadgePrintLayoutValues {
  // Selected physical badge size
  badgeWidthIn: number
  badgeHeightIn: number

  // QR — square, position is its center
  qrSize: number
  qrX: number
  qrY: number

  // Name — resizable box, position is its center; font auto-fits inside it
  nameWidth: number
  nameHeight: number
  nameX: number
  nameY: number

  // Registration number — resizable box, position is its center
  regNumWidth: number
  regNumHeight: number
  regNumX: number
  regNumY: number
}

export interface BadgePrintSettings extends BadgePrintLayoutValues {
  setSettings: (data: Partial<BadgePrintLayoutValues>) => void
  resetSettings: () => void
}

export const defaultBadgePrintSettings: BadgePrintLayoutValues = {
  badgeWidthIn: DEFAULT_BADGE_DIMENSION.widthIn,
  badgeHeightIn: DEFAULT_BADGE_DIMENSION.heightIn,

  ...computeDefaultElementLayout(DEFAULT_BADGE_DIMENSION),
}

export const useBadgePrintStore = create<BadgePrintSettings>()(
  persist(
    (set) => ({
      ...defaultBadgePrintSettings,

      // Save the supplied layout into the Zustand store.
      // Because this store uses persist(), the resulting state is
      // automatically written to localStorage.
      setSettings: (data) =>
        set((state) => ({
          ...state,
          ...data,
        })),

      // Reset BOTH the in-memory store and the persisted value.
      //
      // This is important:
      //
      // Reset
      //   ↓
      // Zustand = default
      //   ↓
      // persist middleware
      //   ↓
      // localStorage = default
      //   ↓
      // Hard refresh
      //   ↓
      // default layout
      resetSettings: () =>
        set({
          ...defaultBadgePrintSettings,
        }),
    }),
    {
      name: 'badge-print-settings',

      // v4:
      // Reset now intentionally replaces the persisted layout with
      // the default layout. Existing persisted layouts are still
      // merged with the current defaults during migration so missing
      // fields cannot produce an invalid layout.
      version: 4,

      migrate: (persistedState) => ({
        ...defaultBadgePrintSettings,
        ...(persistedState as Partial<BadgePrintLayoutValues>),
      }),

      partialize: (state) => ({
        badgeWidthIn: state.badgeWidthIn,
        badgeHeightIn: state.badgeHeightIn,

        qrSize: state.qrSize,
        qrX: state.qrX,
        qrY: state.qrY,

        nameWidth: state.nameWidth,
        nameHeight: state.nameHeight,
        nameX: state.nameX,
        nameY: state.nameY,

        regNumWidth: state.regNumWidth,
        regNumHeight: state.regNumHeight,
        regNumX: state.regNumX,
        regNumY: state.regNumY,
      }),
    },
  ),
)
