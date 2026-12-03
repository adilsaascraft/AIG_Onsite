'use client'

import { useAutoFitFontSize } from '@/hooks/useAutoFitFontSize'

interface Props {
  text: string
  boxWidth: number
  boxHeight: number
  minFontSize: number
  maxFontSize: number
  fontWeight: number
  letterSpacing?: string
}

/**
 * Auto-fit text. Used by the editor, the preview AND the print layout, so
 * the font size you see is exactly the font size that gets printed.
 *
 * The parent must be exactly `boxWidth` wide. Words are never broken in the
 * middle — a long single word shrinks the font instead.
 */
export function BadgeTextBlock({
  text,
  boxWidth,
  boxHeight,
  minFontSize,
  maxFontSize,
  fontWeight,
  letterSpacing,
}: Props) {
  const fit = useAutoFitFontSize({
    text,
    maxFontSize,
    minFontSize,
    boxWidth,
    boxHeight,
  })

  return (
    <div
      ref={fit.ref}
      style={{
        fontSize: fit.fontSize,
        fontWeight,
        lineHeight: 1.15,
        width: '100%',
        maxHeight: boxHeight,
        overflow: 'hidden',
        whiteSpace: 'normal',
        overflowWrap: 'normal',
        wordBreak: 'normal',
        textAlign: 'center',
        letterSpacing,
        color: '#000000',
      }}
    >
      {text}
    </div>
  )
}
