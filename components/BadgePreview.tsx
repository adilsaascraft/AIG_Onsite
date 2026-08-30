'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'

import type { BadgeRecord } from '@/types/badgePrinting'
import type { BadgePrintLayoutValues } from '@/store/badgePrintStore'

import {
  NAME_FONT_MAX_PX,
  NAME_FONT_MIN_PX,
  NAME_FONT_WEIGHT,
  REG_NUM_FONT_MAX_PX,
  REG_NUM_FONT_MIN_PX,
  REG_NUM_FONT_WEIGHT,
  inchesToPx,
  computePreviewScale,
} from '@/lib/badgeLayout'

import { useAutoFitFontSize } from '@/hooks/useAutoFitFontSize'

interface Props {
  attendee: BadgeRecord | null
  settings: BadgePrintLayoutValues
}

export function BadgePreview({ attendee, settings }: Props) {
  const stageRef = useRef<HTMLDivElement | null>(null)

  const [scale, setScale] = useState(1)

  const badgeWidthPx = inchesToPx(settings.badgeWidthIn)
  const badgeHeightPx = inchesToPx(settings.badgeHeightIn)

  const displayName = useMemo(
    () => [attendee?.prefix, attendee?.name].filter(Boolean).join(' '),
    [attendee?.prefix, attendee?.name],
  )

  const nameFit = useAutoFitFontSize({
    text: displayName,
    maxFontSize: NAME_FONT_MAX_PX,
    minFontSize: NAME_FONT_MIN_PX,
    boxWidth: settings.nameWidth,
    boxHeight: settings.nameHeight,
  })

  const regNumFit = useAutoFitFontSize({
    text: attendee?.regNum ?? '',
    maxFontSize: REG_NUM_FONT_MAX_PX,
    minFontSize: REG_NUM_FONT_MIN_PX,
    boxWidth: settings.regNumWidth,
    boxHeight: settings.regNumHeight,
  })

  useEffect(() => {
    const element = stageRef.current

    if (!element) return

    const updateScale = () => {
      const rect = element.getBoundingClientRect()

      const nextScale = computePreviewScale(
        rect.width,
        rect.height,
        badgeWidthPx,
        badgeHeightPx,
      )

      setScale(nextScale)
    }

    updateScale()

    const observer = new ResizeObserver(updateScale)

    observer.observe(element)

    return () => observer.disconnect()
  }, [badgeWidthPx, badgeHeightPx])

  if (!attendee) return null

  const scaledWidth = badgeWidthPx * scale
  const scaledHeight = badgeHeightPx * scale

  return (
    <div className="w-full rounded-lg border bg-card p-3 sm:p-4">
      {/* ======================================================
          HEADER
      ====================================================== */}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-bold">Live Badge Preview</h2>

          <p className="text-sm text-muted-foreground">
            This preview uses the saved badge layout settings.
          </p>
        </div>

        <div className="w-fit rounded-md border px-3 py-1 text-xs font-medium">
          {settings.badgeWidthIn} × {settings.badgeHeightIn} inch
        </div>
      </div>

      {/* ======================================================
          PREVIEW STAGE
      ====================================================== */}

      <div
        ref={stageRef}
        className="flex w-full items-center justify-center overflow-auto rounded-lg bg-slate-100 p-4 sm:p-6"
        style={{
          minHeight: Math.min(badgeHeightPx + 48, 720),
        }}
      >
        {/* ====================================================
            OUTER SIZING BOX

            Reserves the scaled visual space so the badge does
            not collapse after transform scaling.
        ==================================================== */}

        <div
          className="relative shrink-0"
          style={{
            width: scaledWidth,
            height: scaledHeight,
          }}
        >
          {/* ==================================================
              VISUAL SCALE WRAPPER

              The badge itself remains at its real CSS size.

              Only this wrapper is scaled for screen preview.
          ================================================== */}

          <div
            className="absolute left-0 top-0"
            style={{
              width: badgeWidthPx,
              height: badgeHeightPx,
              transform: `scale(${scale})`,
              transformOrigin: 'top left',
            }}
          >
            {/* ==================================================
                ACTUAL BADGE

                Same dimensions and positioning model as
                BadgePrintLayout.tsx.
            ================================================== */}

            <div
              className="relative bg-white shadow-lg"
              style={{
                width: `${settings.badgeWidthIn}in`,
                height: `${settings.badgeHeightIn}in`,
                overflow: 'hidden',
                border: '1px solid #d1d5db',
              }}
            >
              {/* =================================================
                  QR CODE
              ================================================= */}

              <div
                style={{
                  position: 'absolute',
                  left: `calc(50% + ${settings.qrX}px)`,
                  top: `calc(50% + ${settings.qrY}px)`,
                  width: settings.qrSize,
                  height: settings.qrSize,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <QRCodeCanvas value={attendee.regNum} size={settings.qrSize} />
              </div>

              {/* =================================================
                  NAME
              ================================================= */}

              <div
                ref={nameFit.ref}
                style={{
                  position: 'absolute',

                  left: `calc(50% + ${settings.nameX}px)`,
                  top: `calc(50% + ${settings.nameY}px)`,

                  transform: 'translate(-50%, -50%)',

                  width: settings.nameWidth,
                  maxWidth: settings.nameWidth,

                  height: settings.nameHeight,
                  maxHeight: settings.nameHeight,

                  fontSize: nameFit.fontSize,
                  fontWeight: NAME_FONT_WEIGHT,

                  lineHeight: 1.15,

                  overflow: 'hidden',

                  whiteSpace: 'normal',
                  overflowWrap: 'break-word',
                  wordBreak: 'break-word',

                  textAlign: 'center',
                }}
              >
                {displayName}
              </div>

              {/* =================================================
                  REGISTRATION NUMBER
              ================================================= */}

              <div
                ref={regNumFit.ref}
                style={{
                  position: 'absolute',

                  left: `calc(50% + ${settings.regNumX}px)`,
                  top: `calc(50% + ${settings.regNumY}px)`,

                  transform: 'translate(-50%, -50%)',

                  width: settings.regNumWidth,
                  maxWidth: settings.regNumWidth,

                  height: settings.regNumHeight,
                  maxHeight: settings.regNumHeight,

                  fontSize: regNumFit.fontSize,
                  fontWeight: REG_NUM_FONT_WEIGHT,

                  lineHeight: 1.15,

                  overflow: 'hidden',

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
          </div>
        </div>
      </div>
    </div>
  )
}
