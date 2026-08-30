'use client'

import { useLayoutEffect, useRef, useState } from 'react'

interface UseAutoFitFontSizeOptions {
  /** The text content being measured. Re-runs the fit whenever it changes. */
  text: string
  /** The largest font size to try first (typically the user's configured size). */
  maxFontSize: number
  /** The smallest font size allowed — text will never shrink past this. */
  minFontSize: number
  /** Fixed box width (px) the text must fit within. */
  boxWidth: number
  /** Fixed box height (px) the text must fit within. */
  boxHeight: number
}

interface UseAutoFitFontSizeResult {
  /** Attach to the text element being measured/sized. */
  ref: React.RefObject<HTMLDivElement | null>
  /** The resolved font size (px) to render, guaranteed within [minFontSize, maxFontSize]. */
  fontSize: number
}

/**
 * Keeps a block of text inside a fixed-size box by shrinking its font size
 * (never below `minFontSize`) until it stops overflowing, or by stopping at
 * the minimum size if it still doesn't fit — in which case the box's own
 * `overflow: hidden` is the final guarantee that content never escapes the
 * badge boundary.
 *
 * This intentionally does NOT grow the box to fit the text — the box is a
 * fixed footprint used for drag-boundary clamping (see lib/badgeLayout.ts),
 * so it must stay constant regardless of attendee name length.
 */
export function useAutoFitFontSize({
  text,
  maxFontSize,
  minFontSize,
  boxWidth,
  boxHeight,
}: UseAutoFitFontSizeOptions): UseAutoFitFontSizeResult {
  const ref = useRef<HTMLDivElement | null>(null)
  const [fontSize, setFontSize] = useState(maxFontSize)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return

    let size = clampInitial(maxFontSize, minFontSize)
    el.style.fontSize = `${size}px`

    // Shrink one px at a time until the content fits the fixed box, or the
    // configured minimum is reached. `scrollHeight`/`scrollWidth` continue
    // to report the true content size even while `overflow: hidden` is
    // clipping it visually, which is what makes this measurement reliable.
    while (
      size > minFontSize &&
      (el.scrollHeight > boxHeight + 0.5 || el.scrollWidth > boxWidth + 0.5)
    ) {
      size -= 1
      el.style.fontSize = `${size}px`
    }

    setFontSize(size)
  }, [text, maxFontSize, minFontSize, boxWidth, boxHeight])

  return { ref, fontSize }
}

function clampInitial(maxFontSize: number, minFontSize: number): number {
  return Math.max(minFontSize, maxFontSize)
}
