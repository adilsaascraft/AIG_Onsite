import type {
  BadgeDimension,
  BadgeElementPosition,
  BoxSize,
} from '@/types/badgeLayout'
import type { BadgePrintLayoutValues } from '@/store/badgePrintStore'

// ========================================================
// PHYSICAL UNITS
// ========================================================

/**
 * CSS px is fixed at 96 per inch by spec — true both on screen and when
 * printed via `@page` sizing — so working in raw px numbers is equivalent
 * to working in inches without fractional math.
 */
export const PX_PER_INCH = 96

export function inchesToPx(inches: number): number {
  return inches * PX_PER_INCH
}

// ========================================================
// BADGE SIZE PRESETS
// ========================================================

export const BADGE_DIMENSIONS: BadgeDimension[] = [
  { widthIn: 3, heightIn: 4, label: '3 × 4 in' },
  { widthIn: 3, heightIn: 4.5, label: '3 × 4.5 in' },
  { widthIn: 3.5, heightIn: 5, label: '3.5 × 5 in' },
  { widthIn: 3.5, heightIn: 5.5, label: '3.5 × 5.5 in' },
  { widthIn: 4, heightIn: 4, label: '4 × 4 in' },
  { widthIn: 4, heightIn: 5.5, label: '4 × 5.5 in' },
  { widthIn: 4, heightIn: 6, label: '4 × 6 in' },
  { widthIn: 4, heightIn: 6.5, label: '4 × 6.5 in' },
  { widthIn: 4, heightIn: 7, label: '4 × 7 in' },
  { widthIn: 5, heightIn: 7, label: '5 × 7 in' },
  { widthIn: 6, heightIn: 4, label: '6 × 4 in' },
  { widthIn: 6, heightIn: 8, label: '6 × 8 in' },
  { widthIn: 8.5, heightIn: 11, label: '8.5 × 11 in' },
]

export const DEFAULT_BADGE_DIMENSION: BadgeDimension =
  BADGE_DIMENSIONS.find((d) => d.widthIn === 4 && d.heightIn === 6) ??
  BADGE_DIMENSIONS[6]

export function dimensionKey(
  dimension: Pick<BadgeDimension, 'widthIn' | 'heightIn'>,
): string {
  return `${dimension.widthIn}x${dimension.heightIn}`
}

export function findDimension(key: string): BadgeDimension {
  return (
    BADGE_DIMENSIONS.find((d) => dimensionKey(d) === key) ??
    DEFAULT_BADGE_DIMENSION
  )
}

// ========================================================
// ELEMENT SIZE BOUNDS
// (no user-facing font-size/weight controls — box size drives the
// auto-fit font size; these are the drag-to-resize limits)
// ========================================================

export const MIN_QR_SIZE = 50
export const MAX_QR_SIZE_CAP = 500

export const MIN_NAME_WIDTH = 60
export const MIN_NAME_HEIGHT = 22
export const MAX_NAME_HEIGHT_CAP = 400

export const MIN_REG_NUM_WIDTH = 50
export const MIN_REG_NUM_HEIGHT = 18
export const MAX_REG_NUM_HEIGHT_CAP = 250

// Auto-fit font bounds (see hooks/useAutoFitFontSize.ts). Not user
// editable — the box size (resized by dragging its corner) is what
// controls how large the text can render, between these guardrails.
export const NAME_FONT_MIN_PX = 10
export const NAME_FONT_MAX_PX = 60
export const NAME_FONT_WEIGHT = 700

export const REG_NUM_FONT_MIN_PX = 9
export const REG_NUM_FONT_MAX_PX = 40
export const REG_NUM_FONT_WEIGHT = 600

// ========================================================
// DEFAULT ELEMENT LAYOUT (for the default 4x6 badge)
// ========================================================

/**
 * Computes a guaranteed non-overlapping default layout for a given badge
 * dimension: QR, Name, and Registration Number are vertically stacked and
 * centered as a group, with an explicit minimum gap enforced between each
 * one. Because this is computed from the dimension's actual pixel size
 * (rather than hand-picked numbers for a single fixed 4x6 badge), it stays
 * correct for every preset in BADGE_DIMENSIONS, not just the default.
 */
export function computeDefaultElementLayout(
  dimension: BadgeDimension,
): Omit<BadgePrintLayoutValues, 'badgeWidthIn' | 'badgeHeightIn'> {
  const widthPx = inchesToPx(dimension.widthIn)
  const heightPx = inchesToPx(dimension.heightIn)

  const qrSize = clampNumber(
    Math.min(widthPx, heightPx) * 0.35,
    MIN_QR_SIZE,
    MAX_QR_SIZE_CAP,
  )
  const nameWidth = clampNumber(
    widthPx * 0.78,
    MIN_NAME_WIDTH,
    Math.max(MIN_NAME_WIDTH, widthPx - 24),
  )
  const nameHeight = clampNumber(
    heightPx * 0.14,
    MIN_NAME_HEIGHT,
    MAX_NAME_HEIGHT_CAP,
  )
  const regNumWidth = clampNumber(
    widthPx * 0.62,
    MIN_REG_NUM_WIDTH,
    Math.max(MIN_REG_NUM_WIDTH, widthPx - 24),
  )
  const regNumHeight = clampNumber(
    heightPx * 0.08,
    MIN_REG_NUM_HEIGHT,
    MAX_REG_NUM_HEIGHT_CAP,
  )

  // Explicit minimum breathing room between stacked elements.
  const gap = Math.max(18, heightPx * 0.02)

  const totalStackHeight = qrSize + gap + nameHeight + gap + regNumHeight
  const stackTop = -totalStackHeight / 2

  const qrY = stackTop + qrSize / 2
  const nameY = stackTop + qrSize + gap + nameHeight / 2
  const regNumY = stackTop + qrSize + gap + nameHeight + gap + regNumHeight / 2

  return {
    qrSize,
    qrX: 0,
    qrY,

    nameWidth,
    nameHeight,
    nameX: 0,
    nameY,

    regNumWidth,
    regNumHeight,
    regNumX: 0,
    regNumY,
  }
}

// ========================================================
// PREVIEW SCALE
// ========================================================

export const MIN_PREVIEW_SCALE = 0.22
export const MAX_PREVIEW_SCALE = 1

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

/**
 * Fits the badge (at its true px size) inside the available stage space,
 * preserving its exact aspect ratio, without ever exceeding 100%.
 */
export function computePreviewScale(
  availableWidth: number,
  availableHeight: number,
  badgeWidthPx: number,
  badgeHeightPx: number,
): number {
  if (
    !Number.isFinite(availableWidth) ||
    !Number.isFinite(availableHeight) ||
    availableWidth <= 0 ||
    availableHeight <= 0 ||
    badgeWidthPx <= 0 ||
    badgeHeightPx <= 0
  ) {
    return MAX_PREVIEW_SCALE
  }

  const rawScale = Math.min(
    availableWidth / badgeWidthPx,
    availableHeight / badgeHeightPx,
  )

  return clampNumber(rawScale, MIN_PREVIEW_SCALE, MAX_PREVIEW_SCALE)
}

// ========================================================
// MOVE CLAMPING
//
// The badge itself IS the printable area now (no reserved bands), so the
// "container" passed here is always the full badge in px.
// ========================================================

export function clampCenterPosition(
  position: BadgeElementPosition,
  box: BoxSize,
  container: BoxSize,
): BadgeElementPosition {
  const maxX = Math.max(0, (container.width - box.width) / 2)
  const maxY = Math.max(0, (container.height - box.height) / 2)

  return {
    x: clampNumber(position.x, -maxX, maxX),
    y: clampNumber(position.y, -maxY, maxY),
  }
}

// ========================================================
// RESIZE CLAMPING
//
// Resize grows/shrinks a box symmetrically around its (fixed) center, so
// the maximum size at a given position is exactly twice the distance from
// that center to the nearest badge edge. This guarantees the box can never
// be resized past the badge boundary regardless of where it currently sits.
// ========================================================

export function clampBoxSize(
  desired: BoxSize,
  position: BadgeElementPosition,
  container: BoxSize,
  minSize: BoxSize,
): BoxSize {
  const availableMaxWidth = Math.max(
    0,
    2 * (container.width / 2 - Math.abs(position.x)),
  )
  const availableMaxHeight = Math.max(
    0,
    2 * (container.height / 2 - Math.abs(position.y)),
  )

  const widthFloor = Math.min(minSize.width, availableMaxWidth)
  const heightFloor = Math.min(minSize.height, availableMaxHeight)

  return {
    width: clampNumber(desired.width, widthFloor, availableMaxWidth),
    height: clampNumber(desired.height, heightFloor, availableMaxHeight),
  }
}

// ========================================================
// DIMENSION CHANGE — proportional rescale
//
// When the user switches badge size, every element's position and box
// size is rescaled by the same ratio the badge itself changed by, then
// re-clamped. This preserves the visual layout (QR stays "top center",
// name stays "just below it", etc.) instead of leaving elements stranded
// in a corner or forcing the user to redo the layout from scratch.
// ========================================================

export function rescaleLayoutForDimension(
  values: BadgePrintLayoutValues,
  nextDimension: BadgeDimension,
): BadgePrintLayoutValues {
  const oldWidthPx = inchesToPx(values.badgeWidthIn)
  const oldHeightPx = inchesToPx(values.badgeHeightIn)
  const newWidthPx = inchesToPx(nextDimension.widthIn)
  const newHeightPx = inchesToPx(nextDimension.heightIn)

  const scaleX = oldWidthPx > 0 ? newWidthPx / oldWidthPx : 1
  const scaleY = oldHeightPx > 0 ? newHeightPx / oldHeightPx : 1
  const scaleAvg = (scaleX + scaleY) / 2

  const container: BoxSize = { width: newWidthPx, height: newHeightPx }

  // QR — square, scaled uniformly.
  const qrSize = clampNumber(
    values.qrSize * scaleAvg,
    MIN_QR_SIZE,
    Math.min(newWidthPx, newHeightPx, MAX_QR_SIZE_CAP),
  )
  const qrPos = clampCenterPosition(
    { x: values.qrX * scaleX, y: values.qrY * scaleY },
    { width: qrSize, height: qrSize },
    container,
  )

  // Name
  const nameDesiredPos = { x: values.nameX * scaleX, y: values.nameY * scaleY }
  const nameBox = clampBoxSize(
    { width: values.nameWidth * scaleX, height: values.nameHeight * scaleY },
    nameDesiredPos,
    container,
    { width: MIN_NAME_WIDTH, height: MIN_NAME_HEIGHT },
  )
  const namePos = clampCenterPosition(nameDesiredPos, nameBox, container)

  // Registration number
  const regNumDesiredPos = {
    x: values.regNumX * scaleX,
    y: values.regNumY * scaleY,
  }
  const regNumBox = clampBoxSize(
    {
      width: values.regNumWidth * scaleX,
      height: values.regNumHeight * scaleY,
    },
    regNumDesiredPos,
    container,
    { width: MIN_REG_NUM_WIDTH, height: MIN_REG_NUM_HEIGHT },
  )
  const regNumPos = clampCenterPosition(regNumDesiredPos, regNumBox, container)

  return {
    badgeWidthIn: nextDimension.widthIn,
    badgeHeightIn: nextDimension.heightIn,

    qrSize,
    qrX: qrPos.x,
    qrY: qrPos.y,

    nameWidth: nameBox.width,
    nameHeight: nameBox.height,
    nameX: namePos.x,
    nameY: namePos.y,

    regNumWidth: regNumBox.width,
    regNumHeight: regNumBox.height,
    regNumX: regNumPos.x,
    regNumY: regNumPos.y,
  }
}
