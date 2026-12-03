'use client'

import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'

import type { BadgeRecord } from '@/types/badgePrinting'
import type {
  BadgeElementId,
  BadgeElementPosition,
  BadgePrintLayoutValues,
  BoxSize,
} from '@/types/badgeLayout'
import {
  BADGE_CONTAINER,
  BADGE_HEIGHT_PX,
  BADGE_WIDTH_PX,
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
} from '@/lib/badgeLayout'
import { BadgeDraggableElement } from '@/components/badge-setting/BadgeDraggableElement'
import { BadgeTextBlock } from '@/components/badge-setting/BadgeTextBlock'

interface BadgeEditorProps {
  attendee: Pick<BadgeRecord, 'regNum' | 'name' | 'prefix'>
  settings: BadgePrintLayoutValues
  onElementMove: (id: BadgeElementId, position: BadgeElementPosition) => void
  onElementResize: (id: BadgeElementId, size: BoxSize) => void
}

/**
 * Interactive editor for the fixed 4 x 6 in badge. Rendered at real size
 * (1in = 96px). The frame/shadow is on this on-screen wrapper only —
 * printing goes through BadgePrintLayout, which has no border at all.
 */
export function BadgeEditor({
  attendee,
  settings,
  onElementMove,
  onElementResize,
}: BadgeEditorProps) {
  const [activeElement, setActiveElement] = useState<BadgeElementId | null>(
    null,
  )

  const displayName = [attendee.prefix, attendee.name]
    .filter(Boolean)
    .join(' ')

  return (
    <div className="w-full overflow-auto rounded-lg bg-slate-100 p-4">
      <div className="flex min-h-max min-w-max items-start justify-center p-6">
        <div
          className="relative shrink-0 bg-white"
          style={{
            width: BADGE_WIDTH_PX,
            height: BADGE_HEIGHT_PX,
            overflow: 'hidden',
            boxShadow: '0 0 0 1px #cbd5e1, 0 10px 25px -5px rgba(0,0,0,0.2)',
          }}
        >
          {/* QR CODE */}
          <BadgeDraggableElement
            id="qr"
            ariaLabel="QR code — drag to move, drag corner to resize"
            position={{ x: settings.qrX, y: settings.qrY }}
            boxSize={{ width: settings.qrSize, height: settings.qrSize }}
            containerSize={BADGE_CONTAINER}
            minSize={{ width: MIN_QR_SIZE, height: MIN_QR_SIZE }}
            lockAspect
            scale={1}
            isActive={activeElement === 'qr'}
            onMove={onElementMove}
            onResize={onElementResize}
            onDragStateChange={setActiveElement}
          >
            <QRCodeSVG
              value={attendee.regNum}
              size={settings.qrSize}
              level="M"
              className="pointer-events-none"
            />
          </BadgeDraggableElement>

          {/* NAME */}
          <BadgeDraggableElement
            id="name"
            ariaLabel="Attendee name — drag to move, drag corner to resize"
            position={{ x: settings.nameX, y: settings.nameY }}
            boxSize={{ width: settings.nameWidth, height: settings.nameHeight }}
            containerSize={BADGE_CONTAINER}
            minSize={{ width: MIN_NAME_WIDTH, height: MIN_NAME_HEIGHT }}
            scale={1}
            isActive={activeElement === 'name'}
            onMove={onElementMove}
            onResize={onElementResize}
            onDragStateChange={setActiveElement}
          >
            <BadgeTextBlock
              text={displayName}
              boxWidth={settings.nameWidth}
              boxHeight={settings.nameHeight}
              minFontSize={NAME_FONT_MIN_PX}
              maxFontSize={NAME_FONT_MAX_PX}
              fontWeight={NAME_FONT_WEIGHT}
            />
          </BadgeDraggableElement>

          {/* REGISTRATION NUMBER */}
          <BadgeDraggableElement
            id="regNum"
            ariaLabel="Registration number — drag to move, drag corner to resize"
            position={{ x: settings.regNumX, y: settings.regNumY }}
            boxSize={{
              width: settings.regNumWidth,
              height: settings.regNumHeight,
            }}
            containerSize={BADGE_CONTAINER}
            minSize={{ width: MIN_REG_NUM_WIDTH, height: MIN_REG_NUM_HEIGHT }}
            scale={1}
            isActive={activeElement === 'regNum'}
            onMove={onElementMove}
            onResize={onElementResize}
            onDragStateChange={setActiveElement}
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
          </BadgeDraggableElement>
        </div>
      </div>
    </div>
  )
}
