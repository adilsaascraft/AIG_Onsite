'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

interface UseAutoFitFontSizeOptions {
  text: string
  maxFontSize: number
  minFontSize: number
  /** Box width (px) the text must fit within. */
  boxWidth: number
  /** Box height (px) the text must fit within. */
  boxHeight: number
}

interface UseAutoFitFontSizeResult {
  ref: React.RefObject<HTMLDivElement | null>
  fontSize: number
}

/**
 * Keeps text inside a box by choosing the largest font size (between
 * `minFontSize` and `maxFontSize`) that does not overflow it. Re-fits when
 * the text or box changes AND once web fonts finish loading, so print and
 * preview always agree.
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
  const [fontsVersion, setFontsVersion] = useState(0)

  useEffect(() => {
    let active = true
    document.fonts?.ready
      ?.then(() => {
        if (active) setFontsVersion((v) => v + 1)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return

    let size = Math.max(minFontSize, maxFontSize)
    el.style.fontSize = `${size}px`

    while (
      size > minFontSize &&
      (el.scrollHeight > boxHeight + 0.5 || el.scrollWidth > boxWidth + 0.5)
    ) {
      size -= 1
      el.style.fontSize = `${size}px`
    }

    setFontSize(size)
  }, [text, maxFontSize, minFontSize, boxWidth, boxHeight, fontsVersion])

  return { ref, fontSize }
}
