'use client'

import { useEffect, useRef, useState } from 'react'

import type { BadgeRecord } from '@/types/badgePrinting'
import type { BadgePrintLayoutValues } from '@/types/badgeLayout'
import {
  BADGE_HEIGHT_PX,
  BADGE_WIDTH_PX,
  clampNumber,
} from '@/lib/badgeLayout'
import { BadgePrintLayout } from '@/components/badge-setting/BadgePrintLayout'

interface Props {
  attendee: BadgeRecord | null
  settings: BadgePrintLayoutValues
}

const STAGE_PADDING = 48

export function BadgePreview({ attendee, settings }: Props) {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const [scale, setScale] = useState(1)

  useEffect(() => {
    const element = stageRef.current
    if (!element) return

    const update = () => {
      const available = element.clientWidth - STAGE_PADDING
      setScale(clampNumber(available / BADGE_WIDTH_PX, 0.3, 1))
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => observer.disconnect()
  }, [attendee])

  if (!attendee) return null

  return (
    <div className="w-full rounded-lg border bg-card p-3 sm:p-4">
      <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">Live Badge Preview</h2>
          <p className="text-sm text-muted-foreground">
            This preview uses your saved badge layout (4 × 6 inch).
          </p>
        </div>
      </div>

      <div
        ref={stageRef}
        className="flex w-full justify-center overflow-hidden rounded-lg bg-slate-100 p-6"
      >
        <div
          className="relative shrink-0"
          style={{
            width: BADGE_WIDTH_PX * scale,
            height: BADGE_HEIGHT_PX * scale,
          }}
        >
          {/* Frame is drawn here, OUTSIDE the printable badge element. */}
          <div
            className="absolute left-0 top-0"
            style={{
              width: BADGE_WIDTH_PX,
              height: BADGE_HEIGHT_PX,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
              boxShadow: '0 0 0 1px #cbd5e1, 0 10px 25px -5px rgba(0,0,0,0.2)',
            }}
          >
            <BadgePrintLayout attendee={attendee} settings={settings} />
          </div>
        </div>
      </div>
    </div>
  )
}
