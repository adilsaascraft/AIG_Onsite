'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import { toast } from 'sonner'
import { useShallow } from 'zustand/react/shallow'

import { BadgeEditor } from '@/components/badge-setting/BadgeEditor'
import { BadgePrintLayout } from '@/components/badge-setting/BadgePrintLayout'

import {
  defaultBadgePrintSettings,
  isLayoutPersisted,
  selectLayout,
  useBadgePrintStore,
  useBadgeSettingsHydrated,
} from '@/store/badgePrintStore'
import { BADGE_PRINT_PAGE_STYLE, waitForBadgeReady } from '@/lib/badgePrint'
import { layoutsEqual } from '@/lib/badgeLayout'
import type {
  BadgeElementId,
  BadgeElementPosition,
  BadgePrintLayoutValues,
  BoxSize,
} from '@/types/badgeLayout'

export default function BadgeSettingPage() {
  const hydrated = useBadgeSettingsHydrated()

  // Last SAVED layout (persisted in localStorage by zustand).
  const savedLayout = useBadgePrintStore(useShallow(selectLayout))
  const saveSettings = useBadgePrintStore((state) => state.saveSettings)

  // Draft = what the operator is editing. Only Save writes it to storage.
  const [draft, setDraft] = useState<BadgePrintLayoutValues>(
    defaultBadgePrintSettings,
  )
  const [draftReady, setDraftReady] = useState(false)
  const [saving, setSaving] = useState(false)

  const [previewName, setPreviewName] = useState(
    'S Mohan AIG Hospital Demo Badge Name',
  )
  const [previewPrefix, setPreviewPrefix] = useState('Dr.')
  const [previewRegNum, setPreviewRegNum] = useState('AIGBDM-0001')

  const testPrintRef = useRef<HTMLDivElement>(null)

  // Load the saved layout into the draft once storage has hydrated.
  useEffect(() => {
    if (!hydrated || draftReady) return
    setDraft(selectLayout(useBadgePrintStore.getState()))
    setDraftReady(true)
  }, [hydrated, draftReady])

  const isDirty = useMemo(
    () => draftReady && !layoutsEqual(draft, savedLayout),
    [draft, savedLayout, draftReady],
  )

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!isDirty) return
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isDirty])

  // ---------------- MOVE / RESIZE (draft only) ----------------

  const handleElementMove = useCallback(
    (id: BadgeElementId, position: BadgeElementPosition) => {
      setDraft((prev) => {
        switch (id) {
          case 'qr':
            return { ...prev, qrX: position.x, qrY: position.y }
          case 'name':
            return { ...prev, nameX: position.x, nameY: position.y }
          case 'regNum':
            return { ...prev, regNumX: position.x, regNumY: position.y }
          default:
            return prev
        }
      })
    },
    [],
  )

  const handleElementResize = useCallback(
    (id: BadgeElementId, size: BoxSize) => {
      setDraft((prev) => {
        switch (id) {
          case 'qr':
            return {
              ...prev,
              qrSize: Math.round((size.width + size.height) / 2),
            }
          case 'name':
            return { ...prev, nameWidth: size.width, nameHeight: size.height }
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

  // ---------------- SAVE ----------------
  // draft -> zustand -> localStorage, then verified by reading storage back.

  const handleSave = () => {
    setSaving(true)
    try {
      const stored = saveSettings(draft)
      setDraft(stored)

      if (isLayoutPersisted(stored)) {
        toast.success(
          'Badge layout saved. It will be used for every badge printed in this browser.',
        )
      } else {
        toast.error(
          'Could not write to browser storage (private window or storage disabled?). Layout is NOT saved.',
        )
      }
    } finally {
      setSaving(false)
    }
  }

  // ---------------- RESET / DISCARD ----------------

  const handleReset = () => {
    setDraft({ ...defaultBadgePrintSettings })
    toast.info('Default layout loaded — click Save to keep it.')
  }

  const handleDiscard = () => {
    setDraft(savedLayout)
    toast.info('Changes discarded.')
  }

  // ---------------- TEST PRINT ----------------
  // Prints the draft using the SAME BadgePrintLayout the print page uses,
  // so a test print is exactly what attendees will get (no border).

  const printTestBadge = useReactToPrint({
    contentRef: testPrintRef,
    documentTitle: `Badge - ${previewRegNum || 'Test'}`,
    pageStyle: BADGE_PRINT_PAGE_STYLE,
  })

  const handleTestPrint = async () => {
    await waitForBadgeReady()
    void printTestBadge()
  }

  const previewAttendee = {
    regNum: previewRegNum,
    prefix: previewPrefix,
    name: previewName,
  }

  const controlsDisabled = !hydrated || !draftReady

  return (
    <div className="w-full p-4 md:p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold md:text-3xl">Badge Layout Settings</h1>
        <p className="text-sm text-muted-foreground">
          Fixed 4 × 6 inch badge. Drag the QR code, name and registration number
          anywhere on the badge; drag a corner to resize. Click Save once — the
          layout stays in this browser until its local storage is cleared.
        </p>
      </div>

      <div className="space-y-6">
        {/* PREVIEW DATA */}
        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="bg-sky-800 px-4 py-3">
            <h2 className="font-semibold text-white">Preview Data</h2>
          </div>

          <div className="grid gap-4 p-4 md:grid-cols-3">
            <div>
              <label className="text-sm font-medium">Prefix</label>
              <input
                value={previewPrefix}
                onChange={(e) => setPreviewPrefix(e.target.value)}
                className="mt-1 w-full rounded-md border px-3 py-2"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Name</label>
              <input
                value={previewName}
                onChange={(e) => setPreviewName(e.target.value)}
                className="mt-1 w-full rounded-md border px-3 py-2"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Registration Number</label>
              <input
                value={previewRegNum}
                onChange={(e) => setPreviewRegNum(e.target.value)}
                className="mt-1 w-full rounded-md border px-3 py-2"
              />
            </div>
          </div>
        </div>

        {/* VISUAL EDITOR */}
        <div className="overflow-hidden rounded-xl border bg-white shadow-sm">
          <div className="flex items-center justify-between bg-sky-800 px-4 py-3">
            <h2 className="font-semibold text-white">Visual Badge Editor</h2>

            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                isDirty
                  ? 'bg-amber-300 text-amber-950'
                  : 'bg-emerald-200 text-emerald-900'
              }`}
            >
              {isDirty ? 'Unsaved changes' : 'All changes saved'}
            </span>
          </div>

          <div className="flex flex-col items-center gap-3 p-4 sm:p-6">
            {!controlsDisabled ? (
              <BadgeEditor
                attendee={previewAttendee}
                settings={draft}
                onElementMove={handleElementMove}
                onElementResize={handleElementResize}
              />
            ) : (
              <div className="flex min-h-[300px] w-full items-center justify-center">
                <p className="text-sm text-muted-foreground">
                  Loading badge settings...
                </p>
              </div>
            )}

            <p className="text-xs font-medium text-muted-foreground">
              4 × 6 inch badge
            </p>
          </div>

          {/* ACTIONS */}
          <div className="flex flex-wrap items-center justify-center gap-3 border-t bg-slate-50 p-4">
            <button
              onClick={handleSave}
              disabled={saving || controlsDisabled || !isDirty}
              className="rounded-md bg-sky-800 px-6 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Badge Setting'}
            </button>

            <button
              onClick={handleDiscard}
              disabled={controlsDisabled || !isDirty}
              className="rounded-md border bg-white px-6 py-3 font-medium disabled:cursor-not-allowed disabled:opacity-60"
            >
              Discard Changes
            </button>

            <button
              onClick={handleReset}
              disabled={controlsDisabled}
              className="rounded-md border bg-white px-6 py-3 font-medium disabled:cursor-not-allowed disabled:opacity-60"
            >
              Reset to Default
            </button>

            <button
              onClick={() => void handleTestPrint()}
              disabled={controlsDisabled}
              className="rounded-md bg-green-600 px-6 py-3 font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              Print Test Badge
            </button>
          </div>
        </div>
      </div>

      {/* Hidden print target — identical to what the print page prints. */}
      {!controlsDisabled && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-10000px',
            top: 0,
            pointerEvents: 'none',
          }}
        >
          <BadgePrintLayout
            ref={testPrintRef}
            attendee={previewAttendee}
            settings={draft}
          />
        </div>
      )}
    </div>
  )
}
