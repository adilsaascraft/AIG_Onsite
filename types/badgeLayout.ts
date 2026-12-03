/**
 * Types for the badge layout editor / printer.
 *
 * The badge is a fixed 4 x 6 inch physical badge (standard for medical
 * conferences), so there is no "dimension" type any more.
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

/**
 * Persisted layout of the three printable elements.
 * Positions are the element CENTER, measured in CSS px from the badge center.
 */
export interface BadgePrintLayoutValues {
  // QR — square
  qrSize: number
  qrX: number
  qrY: number

  // Name — resizable box, font auto-fits inside it
  nameWidth: number
  nameHeight: number
  nameX: number
  nameY: number

  // Registration number — resizable box
  regNumWidth: number
  regNumHeight: number
  regNumX: number
  regNumY: number
}
