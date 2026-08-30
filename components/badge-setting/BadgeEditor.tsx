'use client'

import { type RefObject, useMemo, useState } from 'react'
import { QRCodeCanvas } from 'qrcode.react'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

import type { BadgeRecord } from '@/types/badgePrinting'
import type {
  BadgeDimension,
  BadgeElementId,
  BadgeElementPosition,
  BoxSize,
} from '@/types/badgeLayout'
import type { BadgePrintLayoutValues } from '@/store/badgePrintStore'
import {
  BADGE_DIMENSIONS,
  MIN_NAME_HEIGHT,
  MIN_NAME_WIDTH,
  MIN_QR_SIZE,
  MIN_REG_NUM_HEIGHT,
  MIN_REG_NUM_WIDTH,
  NAME_FONT_MAX_PX,
  NAME_FONT_MIN_PX,
  NAME_FONT_WEIGHT,
  REG_NUM_FONT_MAX_PX,
  REG_NUM_FONT_MIN_PX,
  REG_NUM_FONT_WEIGHT,
  dimensionKey,
  findDimension,
  inchesToPx,
} from '@/lib/badgeLayout'
import { useAutoFitFontSize } from '@/hooks/useAutoFitFontSize'
import { BadgeDraggableElement } from '@/components/badge-setting/BadgeDraggableElement'

interface BadgeEditorProps {
  attendee: BadgeRecord
  settings: BadgePrintLayoutValues
  onElementMove: (id: BadgeElementId, position: BadgeElementPosition) => void
  onElementResize: (id: BadgeElementId, size: BoxSize) => void
  onDimensionChange: (dimension: BadgeDimension) => void
  printRef: RefObject<HTMLDivElement | null>
}

export function BadgeEditor({
  attendee,
  settings,
  onElementMove,
  onElementResize,
  onDimensionChange,
  printRef,
}: BadgeEditorProps) {
  const [activeElement, setActiveElement] = useState<BadgeElementId | null>(
    null,
  )

  // ------------------------------------------------------------
  // PHYSICAL BADGE DIMENSION
  //
  // There is intentionally NO preview scale here.
  //
  // The badge is rendered at its real CSS-pixel dimensions:
  //
  // 1 inch = 96 CSS px
  //
  // Therefore:
  // 4 × 6   = 384 × 576 px
  // 6 × 4   = 576 × 384 px
  // 8.5 ×11 = 816 × 1056 px
  //
  // This preserves the actual selected badge aspect ratio and
  // physical layout dimensions instead of fitting every badge
  // into the same preview rectangle.
  // ------------------------------------------------------------

  const badgeWidthPx = inchesToPx(settings.badgeWidthIn)
  const badgeHeightPx = inchesToPx(settings.badgeHeightIn)

  const containerSize: BoxSize = {
    width: badgeWidthPx,
    height: badgeHeightPx,
  }

  const currentDimensionKey = useMemo(
    () =>
      dimensionKey({
        widthIn: settings.badgeWidthIn,
        heightIn: settings.badgeHeightIn,
      }),
    [settings.badgeWidthIn, settings.badgeHeightIn],
  )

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
    <div className="w-full space-y-4">
      {/* Badge dimension picker */}
      <div className="flex flex-wrap items-center justify-center gap-3">
        <span className="text-sm font-medium text-muted-foreground">
          Badge Size
        </span>

        <Select
          value={currentDimensionKey}
          onValueChange={(value) => onDimensionChange(findDimension(value))}
        >
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Select badge size" />
          </SelectTrigger>

          <SelectContent>
            {BADGE_DIMENSIONS.map((dimension) => (
              <SelectItem
                key={dimensionKey(dimension)}
                value={dimensionKey(dimension)}
              >
                {dimension.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* 
        Workspace.

        The badge itself keeps its original dimensions.
        If a large badge does not fit in the available viewport,
        the workspace scrolls instead of shrinking the badge.
      */}
      <div className="w-full overflow-auto rounded-lg bg-slate-100 p-4">
        <div
          className="flex min-w-max min-h-max items-start justify-center"
          style={{
            padding: 24,
          }}
        >
          <div
            ref={printRef}
            className="relative bg-white shadow-lg print:shadow-none"
            style={{
              width: `${settings.badgeWidthIn}in`,
              height: `${settings.badgeHeightIn}in`,
              border: '1px solid #d1d5db',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            {/* QR CODE */}
            <BadgeDraggableElement
              id="qr"
              ariaLabel="QR code — drag to move, drag corner to resize"
              position={{
                x: settings.qrX,
                y: settings.qrY,
              }}
              boxSize={{
                width: settings.qrSize,
                height: settings.qrSize,
              }}
              containerSize={containerSize}
              minSize={{
                width: MIN_QR_SIZE,
                height: MIN_QR_SIZE,
              }}
              lockAspect
              scale={1}
              isActive={activeElement === 'qr'}
              onMove={onElementMove}
              onResize={onElementResize}
              onDragStateChange={setActiveElement}
            >
              <QRCodeCanvas
                value={attendee.regNum}
                size={settings.qrSize}
                className="pointer-events-none"
              />
            </BadgeDraggableElement>

            {/* NAME */}
            <BadgeDraggableElement
              id="name"
              ariaLabel="Attendee name — drag to move, drag corner to resize"
              position={{
                x: settings.nameX,
                y: settings.nameY,
              }}
              boxSize={{
                width: settings.nameWidth,
                height: settings.nameHeight,
              }}
              containerSize={containerSize}
              minSize={{
                width: MIN_NAME_WIDTH,
                height: MIN_NAME_HEIGHT,
              }}
              scale={1}
              isActive={activeElement === 'name'}
              onMove={onElementMove}
              onResize={onElementResize}
              onDragStateChange={setActiveElement}
            >
              <div
                ref={nameFit.ref}
                style={{
                  fontSize: nameFit.fontSize,
                  fontWeight: NAME_FONT_WEIGHT,
                  lineHeight: 1.15,
                  width: '100%',
                  maxHeight: settings.nameHeight,
                  overflow: 'hidden',
                  whiteSpace: 'normal',
                  overflowWrap: 'break-word',
                  wordBreak: 'break-word',
                  textAlign: 'center',
                }}
              >
                {displayName}
              </div>
            </BadgeDraggableElement>

            {/* REGISTRATION NUMBER */}
            <BadgeDraggableElement
              id="regNum"
              ariaLabel="Registration number — drag to move, drag corner to resize"
              position={{
                x: settings.regNumX,
                y: settings.regNumY,
              }}
              boxSize={{
                width: settings.regNumWidth,
                height: settings.regNumHeight,
              }}
              containerSize={containerSize}
              minSize={{
                width: MIN_REG_NUM_WIDTH,
                height: MIN_REG_NUM_HEIGHT,
              }}
              scale={1}
              isActive={activeElement === 'regNum'}
              onMove={onElementMove}
              onResize={onElementResize}
              onDragStateChange={setActiveElement}
            >
              <div
                ref={regNumFit.ref}
                style={{
                  fontSize: regNumFit.fontSize,
                  fontWeight: REG_NUM_FONT_WEIGHT,
                  lineHeight: 1.15,
                  width: '100%',
                  maxHeight: settings.regNumHeight,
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
            </BadgeDraggableElement>
          </div>
        </div>
      </div>
    </div>
  )
}
