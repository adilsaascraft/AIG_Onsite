'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import { toast } from 'sonner'

import { BadgeEditor } from '@/components/badge-setting/BadgeEditor'

import {
  defaultBadgePrintSettings,
  useBadgePrintStore,
  type BadgePrintLayoutValues,
} from '@/store/badgePrintStore'
import { rescaleLayoutForDimension } from '@/lib/badgeLayout'
import type {
  BadgeDimension,
  BadgeElementId,
  BadgeElementPosition,
  BoxSize,
} from '@/types/badgeLayout'

export default function QrSettingPage() {
  const settings = useBadgePrintStore()

  const [saving, setSaving] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [hydrated, setHydrated] = useState(
    useBadgePrintStore.persist.hasHydrated(),
  )

  const [editorInstanceKey, setEditorInstanceKey] = useState(0)

  const printRef = useRef<HTMLDivElement>(null)

  const [previewName, setPreviewName] = useState('S Mohan AIG Hospital Demo Badge Name')
  const [previewPrefix, setPreviewPrefix] = useState('Dr.')
  const [previewRegNum, setPreviewRegNum] = useState('AIGBDM-0001')

  // ======================================================
  // ZUSTAND PERSIST HYDRATION
  //
  // The editor should not be treated as authoritative until
  // the persisted localStorage state has been hydrated.
  // ======================================================

  useEffect(() => {
    if (useBadgePrintStore.persist.hasHydrated()) {
      setHydrated(true)
      return
    }

    const unsubscribe =
      useBadgePrintStore.persist.onFinishHydration(() => {
        setHydrated(true)
      })

    return unsubscribe
  }, [])

  // ======================================================
  // DRAFT SETTINGS
  //
  // The draft is independent from the persisted store.
  //
  // Drag / resize / dimension changes:
  //     draft only
  //
  // Save:
  //     draft -> Zustand -> localStorage
  //
  // Reset:
  //     default -> draft
  //     default -> Zustand -> localStorage
  // ======================================================

  const [draftSettings, setDraftSettings] =
    useState<BadgePrintLayoutValues>(defaultBadgePrintSettings)

  useEffect(() => {
    if (!hydrated) return

    const state = useBadgePrintStore.getState()

    setDraftSettings({
      badgeWidthIn: state.badgeWidthIn,
      badgeHeightIn: state.badgeHeightIn,

      qrSize: state.qrSize,
      qrX: state.qrX,
      qrY: state.qrY,

      nameWidth: state.nameWidth,
      nameHeight: state.nameHeight,
      nameX: state.nameX,
      nameY: state.nameY,

      regNumWidth: state.regNumWidth,
      regNumHeight: state.regNumHeight,
      regNumX: state.regNumX,
      regNumY: state.regNumY,
    })
  }, [hydrated])

  // ======================================================
  // MOVE
  // ======================================================

  const handleElementMove = useCallback(
    (id: BadgeElementId, position: BadgeElementPosition) => {
      setDraftSettings((prev) => {
        switch (id) {
          case 'qr':
            return {
              ...prev,
              qrX: position.x,
              qrY: position.y,
            }

          case 'name':
            return {
              ...prev,
              nameX: position.x,
              nameY: position.y,
            }

          case 'regNum':
            return {
              ...prev,
              regNumX: position.x,
              regNumY: position.y,
            }

          default:
            return prev
        }
      })
    },
    [],
  )

  // ======================================================
  // RESIZE
  // ======================================================

  const handleElementResize = useCallback(
    (id: BadgeElementId, size: BoxSize) => {
      setDraftSettings((prev) => {
        switch (id) {
          case 'qr':
            return {
              ...prev,
              qrSize: Math.round((size.width + size.height) / 2),
            }

          case 'name':
            return {
              ...prev,
              nameWidth: size.width,
              nameHeight: size.height,
            }

          case 'regNum':
            return {
              ...prev,
              regNumWidth: size.width,
              regNumHeight: size.height,
            }

          default:
            return prev
        }
      })
    },
    [],
  )

  // ======================================================
  // DIMENSION CHANGE
  //
  // Option A:
  // Preserve the existing arrangement and proportionally
  // rescale it for the newly selected physical badge size.
  // ======================================================

  const handleDimensionChange = useCallback(
    (dimension: BadgeDimension) => {
      setDraftSettings((prev) =>
        rescaleLayoutForDimension(prev, dimension),
      )
    },
    [],
  )

  // ======================================================
  // PRINT
  // ======================================================

  const handlePrintView = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Badge - ${previewRegNum || 'Test'}`,
    pageStyle: `
      @page {
        size: ${draftSettings.badgeWidthIn}in ${draftSettings.badgeHeightIn}in;
        margin: 0;
      }

      html,
      body {
        margin: 0;
        padding: 0;
      }

      * {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
      }
    `,
  })

  // ======================================================
  // SAVE
  //
  // Draft -> Zustand -> localStorage
  // ======================================================

  const handleSave = async () => {
    try {
      setSaving(true)

      settings.setSettings(draftSettings)

      await new Promise((resolve) => setTimeout(resolve, 400))

      toast.success('Badge layout settings saved successfully')
    } finally {
      setSaving(false)
    }
  }

  // ======================================================
  // RESET
  //
  // Reset is intentionally persisted.
  //
  // This guarantees:
  //
  // Reset
  //   ↓
  // Default layout
  //   ↓
  // localStorage = default
  //   ↓
  // Hard refresh
  //   ↓
  // Default layout
  // ======================================================

  const handleReset = () => {
    try {
      setResetting(true)

      // Reset the persisted Zustand store.
      settings.resetSettings()

      // Reset the editor draft as well.
      setDraftSettings({
        ...defaultBadgePrintSettings,
      })

      // Fully reset the editor interaction state.
      setEditorInstanceKey((key) => key + 1)

      toast.success('Badge layout reset to default')
    } finally {
      setResetting(false)
    }
  }

  // ======================================================
  // PREVIEW DATA
  // ======================================================

  const previewAttendee = {
    _id: 'preview',
    regNum: previewRegNum,
    prefix: previewPrefix,
    name: previewName,
    email: '',
    mobile: '',
    badgeProfileName: 'Organizer Committee',
    badgePrinted: false,
    printCount: 0,
  }

  return (
    <div className="w-full p-4 md:p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold md:text-3xl">
          Badge Layout Settings
        </h1>

        <p className="text-sm text-muted-foreground">
          Pick a badge size, then drag the QR code, name, and registration
          number anywhere on the badge. Drag a corner to resize.
        </p>
      </div>

      <div className="space-y-6">
        {/* ============================================
            1. PREVIEW DATA
        ============================================ */}

        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="bg-sky-800 px-4 py-3">
            <h2 className="font-semibold text-white">Preview Data</h2>
          </div>

          <div className="grid gap-4 p-4 md:grid-cols-3">
            <div>
              <label className="text-sm font-medium">Prefix</label>

              <input
                value={previewPrefix}
                onChange={(event) => setPreviewPrefix(event.target.value)}
                className="mt-1 w-full rounded-md border px-3 py-2"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Name</label>

              <input
                value={previewName}
                onChange={(event) => setPreviewName(event.target.value)}
                className="mt-1 w-full rounded-md border px-3 py-2"
              />
            </div>

            <div>
              <label className="text-sm font-medium">
                Registration Number
              </label>

              <input
                value={previewRegNum}
                onChange={(event) => setPreviewRegNum(event.target.value)}
                className="mt-1 w-full rounded-md border px-3 py-2"
              />
            </div>
          </div>
        </div>

        {/* ============================================
            2. VISUAL BADGE EDITOR
        ============================================ */}

        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="bg-sky-800 px-4 py-3">
            <h2 className="font-semibold text-white">
              Visual Badge Editor
            </h2>
          </div>

          <div className="flex flex-col items-center gap-3 p-4 sm:p-6">
            {hydrated ? (
              <BadgeEditor
                key={editorInstanceKey}
                attendee={previewAttendee}
                settings={draftSettings}
                onElementMove={handleElementMove}
                onElementResize={handleElementResize}
                onDimensionChange={handleDimensionChange}
                printRef={printRef}
              />
            ) : (
              <div className="flex min-h-[300px] w-full items-center justify-center">
                <p className="text-sm text-muted-foreground">
                  Loading badge settings...
                </p>
              </div>
            )}

            <p className="text-xs font-medium text-muted-foreground">
              {draftSettings.badgeWidthIn} × {draftSettings.badgeHeightIn}{' '}
              inch badge
            </p>
          </div>

          {/* ============================================
              3. ACTION BUTTONS
          ============================================ */}

          <div className="flex flex-wrap items-center justify-center gap-3 border-t bg-slate-50 p-4">
            <button
              onClick={handleSave}
              disabled={saving || !hydrated}
              className="rounded-md bg-sky-800 px-6 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Badge Setting'}
            </button>

            <button
              onClick={handleReset}
              disabled={resetting || !hydrated}
              className="rounded-md border bg-white px-6 py-3 font-medium disabled:cursor-not-allowed disabled:opacity-60"
            >
              {resetting ? 'Resetting...' : 'Reset to Default'}
            </button>

            <button
              onClick={() => handlePrintView()}
              disabled={!hydrated}
              className="rounded-md bg-green-600 px-6 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              Print Test Badge
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
