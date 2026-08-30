'use client'

import { forwardRef } from 'react'
import { QRCodeCanvas } from 'qrcode.react'

import type { BadgeRecord } from '@/types/badgePrinting'
import {
  NAME_FONT_MAX_PX,
  NAME_FONT_MIN_PX,
  NAME_FONT_WEIGHT,
  REG_NUM_FONT_MAX_PX,
  REG_NUM_FONT_MIN_PX,
  REG_NUM_FONT_WEIGHT,
} from '@/lib/badgeLayout'
import { useAutoFitFontSize } from '@/hooks/useAutoFitFontSize'
import type { BadgePrintLayoutValues } from '@/store/badgePrintStore'

/**
 * NOTE — breaking change from the previous version of this component.
 *
 * The badge is now a fully dynamic, user-sizable card (see
 * BadgePrintStore/BadgeEditor): badge dimensions are selectable, and
 * every element carries its own box size (set by corner-drag resize)
 * instead of a manual font-size/weight. If anything else in the app
 * still calls this component with the old flat prop shape
 * (qrSize/qrX/qrY/nameSize/nameWeight/nameWidth/nameX/nameY), it will
 * need to be updated to pass `settings` (the same shape saved by the
 * editor) instead.
 */
interface Props {
  attendee: BadgeRecord
  settings: BadgePrintLayoutValues
}

export const BadgePrintLayout = forwardRef<HTMLDivElement, Props>(
  ({ attendee, settings }, ref) => {
    const displayName = [attendee.prefix, attendee.name]
      .filter(Boolean)
      .join(' ')

    const nameFit = useAutoFitFontSize({
      text: displayName,
      maxFontSize: NAME_FONT_MAX_PX,
      minFontSize: NAME_FONT_MIN_PX,
      boxWidth: settings.nameWidth,
      boxHeight: settings.nameHeight,
    })

    const regNumFit = useAutoFitFontSize({
      text: attendee.regNum,
      maxFontSize: REG_NUM_FONT_MAX_PX,
      minFontSize: REG_NUM_FONT_MIN_PX,
      boxWidth: settings.regNumWidth,
      boxHeight: settings.regNumHeight,
    })

    return (
      <div
        ref={ref}
        style={{
          width: `${settings.badgeWidthIn}in`,
          height: `${settings.badgeHeightIn}in`,
          background: '#ffffff',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* QR */}
        <div
          style={{
            position: 'absolute',
            left: `calc(50% + ${settings.qrX}px)`,
            top: `calc(50% + ${settings.qrY}px)`,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <QRCodeCanvas value={attendee.regNum} size={settings.qrSize} />
        </div>

        {/* NAME */}
        <div
          ref={nameFit.ref}
          style={{
            position: 'absolute',
            left: `calc(50% + ${settings.nameX}px)`,
            top: `calc(50% + ${settings.nameY}px)`,
            transform: 'translate(-50%, -50%)',

            fontSize: nameFit.fontSize,
            fontWeight: NAME_FONT_WEIGHT,

            width: settings.nameWidth,
            maxHeight: settings.nameHeight,
            overflow: 'hidden',

            lineHeight: 1.15,

            whiteSpace: 'normal',
            overflowWrap: 'break-word',
            wordBreak: 'break-word',

            textAlign: 'center',
          }}
        >
          {displayName}
        </div>

        {/* REGISTRATION NUMBER */}
        <div
          ref={regNumFit.ref}
          style={{
            position: 'absolute',
            left: `calc(50% + ${settings.regNumX}px)`,
            top: `calc(50% + ${settings.regNumY}px)`,
            transform: 'translate(-50%, -50%)',

            fontSize: regNumFit.fontSize,
            fontWeight: REG_NUM_FONT_WEIGHT,

            width: settings.regNumWidth,
            maxHeight: settings.regNumHeight,
            overflow: 'hidden',

            lineHeight: 1.15,

            whiteSpace: 'normal',
            overflowWrap: 'break-word',
            wordBreak: 'break-word',

            textAlign: 'center',
            letterSpacing: '0.02em',
          }}
        >
          {attendee.regNum}
        </div>
      </div>
    )
  },
)

BadgePrintLayout.displayName = 'BadgePrintLayout'
