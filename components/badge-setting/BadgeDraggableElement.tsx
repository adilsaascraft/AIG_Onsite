'use client'

import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useCallback,
  useRef,
  useState,
} from 'react'

import { clampBoxSize, clampCenterPosition } from '@/lib/badgeLayout'
import type {
  BadgeElementId,
  BadgeElementPosition,
  BoxSize,
} from '@/types/badgeLayout'

interface MoveDragState {
  pointerId: number
  startClientX: number
  startClientY: number
  startPos: BadgeElementPosition
}

interface ResizeDragState {
  pointerId: number
  startClientX: number
  startClientY: number
  startSize: BoxSize
}

interface BadgeDraggableElementProps {
  id: BadgeElementId
  ariaLabel: string
  position: BadgeElementPosition
  boxSize: BoxSize
  containerSize: BoxSize
  scale: number
  minSize: BoxSize
  lockAspect?: boolean
  isActive: boolean
  onMove: (id: BadgeElementId, position: BadgeElementPosition) => void
  onResize: (id: BadgeElementId, size: BoxSize) => void
  onDragStateChange: (id: BadgeElementId | null) => void
  children: ReactNode
}

export function BadgeDraggableElement({
  id,
  ariaLabel,
  position,
  boxSize,
  containerSize,
  scale,
  minSize,
  lockAspect = false,
  isActive,
  onMove,
  onResize,
  onDragStateChange,
  children,
}: BadgeDraggableElementProps) {
  const moveState = useRef<MoveDragState | null>(null)
  const resizeState = useRef<ResizeDragState | null>(null)

  const [isMoving, setIsMoving] = useState(false)
  const [isResizing, setIsResizing] = useState(false)
  const [isHovered, setIsHovered] = useState(false)

  // ------------------------------------------------------------
  // MOVE
  // ------------------------------------------------------------

  const handleMoveDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault()
      event.currentTarget.setPointerCapture(event.pointerId)

      moveState.current = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startPos: position,
      }

      setIsMoving(true)
      onDragStateChange(id)
    },
    [id, position, onDragStateChange],
  )

  const handleMoveMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = moveState.current

      if (!drag || drag.pointerId !== event.pointerId) {
        return
      }

      const safeScale = scale > 0 ? scale : 1

      const deltaX =
        (event.clientX - drag.startClientX) / safeScale

      const deltaY =
        (event.clientY - drag.startClientY) / safeScale

      const next = clampCenterPosition(
        {
          x: drag.startPos.x + deltaX,
          y: drag.startPos.y + deltaY,
        },
        boxSize,
        containerSize,
      )

      onMove(id, next)
    },
    [scale, boxSize, containerSize, id, onMove],
  )

  const endMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = moveState.current

      if (!drag || drag.pointerId !== event.pointerId) {
        return
      }

      moveState.current = null
      setIsMoving(false)
      onDragStateChange(null)
    },
    [onDragStateChange],
  )

  // ------------------------------------------------------------
  // KEYBOARD MOVE
  // ------------------------------------------------------------

  const handleKeyDown = useCallback(
    (event: ReactKeyboardEvent<HTMLDivElement>) => {
      const step = event.shiftKey ? 10 : 2

      let deltaX = 0
      let deltaY = 0

      if (event.key === 'ArrowLeft') {
        deltaX = -step
      } else if (event.key === 'ArrowRight') {
        deltaX = step
      } else if (event.key === 'ArrowUp') {
        deltaY = -step
      } else if (event.key === 'ArrowDown') {
        deltaY = step
      } else {
        return
      }

      event.preventDefault()

      const next = clampCenterPosition(
        {
          x: position.x + deltaX,
          y: position.y + deltaY,
        },
        boxSize,
        containerSize,
      )

      onMove(id, next)
    },
    [position, boxSize, containerSize, id, onMove],
  )

  // ------------------------------------------------------------
  // RESIZE
  // ------------------------------------------------------------

  const handleResizeDown = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      event.preventDefault()
      event.stopPropagation()

      event.currentTarget.setPointerCapture(event.pointerId)

      resizeState.current = {
        pointerId: event.pointerId,
        startClientX: event.clientX,
        startClientY: event.clientY,
        startSize: boxSize,
      }

      setIsResizing(true)
      onDragStateChange(id)
    },
    [id, boxSize, onDragStateChange],
  )

  const handleResizeMove = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = resizeState.current

      if (!drag || drag.pointerId !== event.pointerId) {
        return
      }

      event.stopPropagation()

      const safeScale = scale > 0 ? scale : 1

      const deltaX =
        (event.clientX - drag.startClientX) / safeScale

      const deltaY =
        (event.clientY - drag.startClientY) / safeScale

      const desired: BoxSize = lockAspect
        ? (() => {
            const uniformDelta = (deltaX + deltaY) / 2
            const size =
              drag.startSize.width + 2 * uniformDelta

            return {
              width: size,
              height: size,
            }
          })()
        : {
            width: drag.startSize.width + 2 * deltaX,
            height: drag.startSize.height + 2 * deltaY,
          }

      const clamped = clampBoxSize(
        desired,
        position,
        containerSize,
        minSize,
      )

      onResize(id, clamped)
    },
    [
      scale,
      lockAspect,
      position,
      containerSize,
      minSize,
      id,
      onResize,
    ],
  )

  const endResize = useCallback(
    (event: ReactPointerEvent<HTMLDivElement>) => {
      const drag = resizeState.current

      if (!drag || drag.pointerId !== event.pointerId) {
        return
      }

      resizeState.current = null
      setIsResizing(false)
      onDragStateChange(null)
    },
    [onDragStateChange],
  )

  // Active chrome is intentionally stronger than hover chrome.
  const showActiveChrome =
    isMoving || isResizing || isActive

  // Chrome is drawn with `outline` (not `border`) so it never takes space
  // from the content box: the text box is exactly the saved size, which is
  // what makes the editor, preview and printed badge identical.
  const outline = showActiveChrome
    ? '2px dashed #0284c7'
    : isHovered
      ? '2px dotted #7dd3fc'
      : 'none'

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={ariaLabel}
      onPointerDown={handleMoveDown}
      onPointerMove={handleMoveMove}
      onPointerUp={endMove}
      onPointerCancel={endMove}
      onPointerEnter={() => setIsHovered(true)}
      onPointerLeave={() => setIsHovered(false)}
      onKeyDown={handleKeyDown}
      style={{
        position: 'absolute',
        left: `calc(50% + ${position.x}px)`,
        top: `calc(50% + ${position.y}px)`,
        transform: 'translate(-50%, -50%)',
        width: boxSize.width,
        height: boxSize.height,
        boxSizing: 'border-box',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        cursor: isMoving ? 'grabbing' : 'grab',
        touchAction: 'none',
        userSelect: 'none',

        outline,
        outlineOffset: 0,
        borderRadius: 4,
        zIndex: isMoving || isResizing ? 30 : 20,
      }}
      className="print:!border-0 print:!outline-none print:!shadow-none"
    >
      {children}

      {/* Resize handle */}
      <div
        role="separator"
        aria-label={`Resize ${ariaLabel}`}
        onPointerDown={handleResizeDown}
        onPointerMove={handleResizeMove}
        onPointerUp={endResize}
        onPointerCancel={endResize}
        className="print:hidden"
        style={{
          position: 'absolute',
          right: -7,
          bottom: -7,
          width: 14,
          height: 14,
          borderRadius: 9999,
          background: '#0284c7',
          border: '2px solid #ffffff',
          boxShadow: '0 1px 2px rgba(0,0,0,0.35)',
          cursor: lockAspect ? 'nwse-resize' : 'se-resize',
          touchAction: 'none',
          opacity: showActiveChrome ? 1 : 0.35,
          zIndex: 40,
        }}
      />
    </div>
  )
}
