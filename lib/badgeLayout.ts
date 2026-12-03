import type {
  BadgeElementPosition,
  BadgePrintLayoutValues,
  BoxSize,
} from '@/types/badgeLayout'

// ========================================================
// FIXED PHYSICAL BADGE — 4 x 6 inch (medical conference standard)
//
// CSS px is fixed at 96 per inch, both on screen and in print, so
// 4in = 384px and 6in = 576px exactly.
// ========================================================

export const PX_PER_INCH = 96

export const BADGE_WIDTH_IN = 4
export const BADGE_HEIGHT_IN = 6

export const BADGE_WIDTH_PX = BADGE_WIDTH_IN * PX_PER_INCH // 384
export const BADGE_HEIGHT_PX = BADGE_HEIGHT_IN * PX_PER_INCH // 576

export const BADGE_CONTAINER: BoxSize = {
  width: BADGE_WIDTH_PX,
  height: BADGE_HEIGHT_PX,
}

// ========================================================
// ELEMENT SIZE BOUNDS
// ========================================================

export const MIN_QR_SIZE = 50
export const MAX_QR_SIZE_CAP = 500

export const MIN_NAME_WIDTH = 60
export const MIN_NAME_HEIGHT = 22

export const MIN_REG_NUM_WIDTH = 50
export const MIN_REG_NUM_HEIGHT = 18

// Auto-fit font bounds. The box size (resized by dragging its corner)
// controls how large the text can render between these guardrails.
export const NAME_FONT_MIN_PX = 10
export const NAME_FONT_MAX_PX = 60
export const NAME_FONT_WEIGHT = 700

export const REG_NUM_FONT_MIN_PX = 9
export const REG_NUM_FONT_MAX_PX = 40
export const REG_NUM_FONT_WEIGHT = 600

export function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

// ========================================================
// MOVE / RESIZE CLAMPING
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

/**
 * Resize grows/shrinks a box symmetrically around its fixed center, so the
 * maximum size at a position is twice the distance to the nearest edge.
 */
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
// DEFAULT LAYOUT (QR on top, name, reg number — stacked, centered)
// ========================================================

export function computeDefaultElementLayout(): BadgePrintLayoutValues {
  const widthPx = BADGE_WIDTH_PX
  const heightPx = BADGE_HEIGHT_PX

  const qrSize = clampNumber(
    Math.min(widthPx, heightPx) * 0.55,
    MIN_QR_SIZE,
    MAX_QR_SIZE_CAP,
  )
  const nameWidth = widthPx - 32
  const nameHeight = 90
  const regNumWidth = widthPx - 64
  const regNumHeight = 40

  const gap = 24
  const totalStackHeight = qrSize + gap + nameHeight + gap + regNumHeight
  const stackTop = -totalStackHeight / 2

  return {
    qrSize,
    qrX: 0,
    qrY: stackTop + qrSize / 2,

    nameWidth,
    nameHeight,
    nameX: 0,
    nameY: stackTop + qrSize + gap + nameHeight / 2,

    regNumWidth,
    regNumHeight,
    regNumX: 0,
    regNumY: stackTop + qrSize + gap + nameHeight + gap + regNumHeight / 2,
  }
}

// ========================================================
// SANITIZE
//
// Guarantees that anything read from localStorage (possibly old,
// partial or hand-edited) becomes a valid layout fully inside the
// 4 x 6 badge. Missing / non-numeric values fall back to defaults.
// ========================================================

function num(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

export function sanitizeLayout(
  input: Partial<Record<keyof BadgePrintLayoutValues, unknown>> | null | undefined,
): BadgePrintLayoutValues {
  const d = computeDefaultElementLayout()
  const v = input ?? {}

  const qrSize = clampNumber(
    num(v.qrSize, d.qrSize),
    MIN_QR_SIZE,
    Math.min(BADGE_WIDTH_PX, BADGE_HEIGHT_PX, MAX_QR_SIZE_CAP),
  )
  const qrPos = clampCenterPosition(
    { x: num(v.qrX, d.qrX), y: num(v.qrY, d.qrY) },
    { width: qrSize, height: qrSize },
    BADGE_CONTAINER,
  )

  const namePosDesired = { x: num(v.nameX, d.nameX), y: num(v.nameY, d.nameY) }
  const nameBox = clampBoxSize(
    {
      width: num(v.nameWidth, d.nameWidth),
      height: num(v.nameHeight, d.nameHeight),
    },
    namePosDesired,
    BADGE_CONTAINER,
    { width: MIN_NAME_WIDTH, height: MIN_NAME_HEIGHT },
  )
  const namePos = clampCenterPosition(namePosDesired, nameBox, BADGE_CONTAINER)

  const regPosDesired = {
    x: num(v.regNumX, d.regNumX),
    y: num(v.regNumY, d.regNumY),
  }
  const regBox = clampBoxSize(
    {
      width: num(v.regNumWidth, d.regNumWidth),
      height: num(v.regNumHeight, d.regNumHeight),
    },
    regPosDesired,
    BADGE_CONTAINER,
    { width: MIN_REG_NUM_WIDTH, height: MIN_REG_NUM_HEIGHT },
  )
  const regPos = clampCenterPosition(regPosDesired, regBox, BADGE_CONTAINER)

  return {
    qrSize,
    qrX: qrPos.x,
    qrY: qrPos.y,

    nameWidth: nameBox.width,
    nameHeight: nameBox.height,
    nameX: namePos.x,
    nameY: namePos.y,

    regNumWidth: regBox.width,
    regNumHeight: regBox.height,
    regNumX: regPos.x,
    regNumY: regPos.y,
  }
}

const LAYOUT_KEYS: (keyof BadgePrintLayoutValues)[] = [
  'qrSize',
  'qrX',
  'qrY',
  'nameWidth',
  'nameHeight',
  'nameX',
  'nameY',
  'regNumWidth',
  'regNumHeight',
  'regNumX',
  'regNumY',
]

export function layoutsEqual(
  a: BadgePrintLayoutValues,
  b: BadgePrintLayoutValues,
): boolean {
  return LAYOUT_KEYS.every((key) => Math.abs(a[key] - b[key]) < 0.01)
}

export function pickLayout(
  source: BadgePrintLayoutValues,
): BadgePrintLayoutValues {
  const out = {} as BadgePrintLayoutValues
  for (const key of LAYOUT_KEYS) out[key] = source[key]
  return out
}
