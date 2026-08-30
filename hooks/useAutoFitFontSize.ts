'use client'

import { useLayoutEffect, useRef, useState } from 'react'

interface UseAutoFitFontSizeOptions {
  /** The text content being measured. Re-runs the fit whenever it changes. */
  text: string
  /** The largest font size to try first. */
  maxFontSize: number
  /** The smallest font size allowed — text will never shrink past this. */
  minFontSize: number
  /** Box width (px) the text must fit within. Changes live as the box is resized. */
  boxWidth: number
  /** Box height (px) the text must fit within. Changes live as the box is resized. */
  boxHeight: number
}

interface UseAutoFitFontSizeResult {
  ref: React.RefObject<HTMLDivElement | null>
  fontSize: number
}

/**
 * Keeps a block of text inside a box by shrinking its font size (never
 * below `minFontSize`) until it stops overflowing, or growing it back up
 * (up to `maxFontSize`) as the box is resized larger — so dragging the
 * corner handle of the Name/RegNum box larger visibly increases the text
 * size, and smaller visibly shrinks it, always bounded and always
 * contained. `overflow: hidden` on the box is the final guarantee that
 * content never escapes it in a pathological case.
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

    let size = Math.max(minFontSize, maxFontSize)
    el.style.fontSize = `${size}px`

    // Shrink until the content fits the box, or the minimum is reached.
    // `scrollHeight`/`scrollWidth` continue to report the true content
    // size even while `overflow: hidden` is clipping it visually.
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
