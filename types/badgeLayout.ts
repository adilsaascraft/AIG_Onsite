/**
 * Types for the interactive badge editor.
 *
 * Additive to (not a replacement for) `BadgePrintSettings` in
 * `store/badgePrintStore.ts`, which remains the source of truth for
 * persisted layout values.
 */

export type BadgeElementId = 'qr' | 'name' | 'regNum'

export interface BadgeElementPosition {
  x: number
  y: number
}

export interface BoxSize {
  width: number
  height: number
}

/** A selectable physical badge size, e.g. { widthIn: 4, heightIn: 6 }. */
export interface BadgeDimension {
  widthIn: number
  heightIn: number
  label: string
}
