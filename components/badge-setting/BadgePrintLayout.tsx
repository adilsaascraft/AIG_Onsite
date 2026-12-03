'use client'

import { forwardRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'

import type { BadgeRecord } from '@/types/badgePrinting'
import type { BadgePrintLayoutValues } from '@/types/badgeLayout'
import {
  BADGE_HEIGHT_PX,
  BADGE_WIDTH_PX,
  NAME_FONT_MAX_PX,
  NAME_FONT_MIN_PX,
  NAME_FONT_WEIGHT,
  REG_NUM_FONT_MAX_PX,
  REG_NUM_FONT_MIN_PX,
  REG_NUM_FONT_WEIGHT,
} from '@/lib/badgeLayout'
import { BadgeTextBlock } from '@/components/badge-setting/BadgeTextBlock'

interface Props {
  attendee: Pick<BadgeRecord, 'regNum' | 'name' | 'prefix'>
  settings: BadgePrintLayoutValues
}

/**
 * The one and only rendering of a finished badge (4 x 6 in).
 *
 * Used for: the print target, the print-page preview and the test print.
 * It deliberately has NO border, outline, shadow or margin — what you
 * print is only the content. Any on-screen frame is drawn by the parent.
 */
export const BadgePrintLayout = forwardRef<HTMLDivElement, Props>(
  ({ attendee, settings }, ref) => {
    const displayName = [attendee.prefix, attendee.name]
      .filter(Boolean)
      .join(' ')

    const place = (x: number, y: number, w: number, h: number) =>
      ({
        position: 'absolute',
        left: `calc(50% + ${x}px)`,
        top: `calc(50% + ${y}px)`,
        width: w,
        height: h,
        transform: 'translate(-50%, -50%)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
      }) as const

    return (
      <div
        ref={ref}
        className="badge-print-root"
        style={{
          width: BADGE_WIDTH_PX,
          height: BADGE_HEIGHT_PX,
          background: '#ffffff',
          position: 'relative',
          overflow: 'hidden',
          border: 0,
          outline: 0,
          boxShadow: 'none',
          margin: 0,
          padding: 0,
        }}
      >
        {/* QR */}
        <div
          style={place(
            settings.qrX,
            settings.qrY,
            settings.qrSize,
            settings.qrSize,
          )}
        >
          <QRCodeSVG
            value={attendee.regNum}
            size={settings.qrSize}
            level="M"
            bgColor="#ffffff"
            fgColor="#000000"
          />
        </div>

        {/* NAME */}
        <div
          style={place(
            settings.nameX,
            settings.nameY,
            settings.nameWidth,
            settings.nameHeight,
          )}
        >
          <BadgeTextBlock
            text={displayName}
            boxWidth={settings.nameWidth}
            boxHeight={settings.nameHeight}
            minFontSize={NAME_FONT_MIN_PX}
            maxFontSize={NAME_FONT_MAX_PX}
            fontWeight={NAME_FONT_WEIGHT}
          />
        </div>

        {/* REGISTRATION NUMBER */}
        <div
          style={place(
            settings.regNumX,
            settings.regNumY,
            settings.regNumWidth,
            settings.regNumHeight,
          )}
        >
          <BadgeTextBlock
            text={attendee.regNum}
            boxWidth={settings.regNumWidth}
            boxHeight={settings.regNumHeight}
            minFontSize={REG_NUM_FONT_MIN_PX}
            maxFontSize={REG_NUM_FONT_MAX_PX}
            fontWeight={REG_NUM_FONT_WEIGHT}
            letterSpacing="0.02em"
          />
        </div>
      </div>
    )
  },
)

BadgePrintLayout.displayName = 'BadgePrintLayout'
