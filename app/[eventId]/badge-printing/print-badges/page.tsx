'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { useReactToPrint } from 'react-to-print'
import { Info, Printer } from 'lucide-react'

import { apiClient } from '@/lib/apiClient'

import { SearchBar } from '@/components/SearchBar'
import { SearchResults } from '@/components/SearchResults'
import { BadgeEditor } from '@/components/badge-setting/BadgeEditor'

import type {
  BadgeDimension,
  BadgeElementId,
  BadgeElementPosition,
  BoxSize,
} from '@/types/badgeLayout'
import { BadgePreview } from '@/components/BadgePreview'

import { useBadgePrintStore } from '@/store/badgePrintStore'

import type { BadgeRecord } from '@/types/badgePrinting'
import type { BadgePrintLayoutValues } from '@/store/badgePrintStore'

import { getCategoryColor } from '@/lib/categoryColors'

export default function BadgePrintPage() {
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)

  const [recentPrints, setRecentPrints] = useState<
    (BadgeRecord & { printedAt: string })[]
  >([])

  const [printingId, setPrintingId] = useState<string | null>(null)

  const [attendees, setAttendees] = useState<BadgeRecord[]>([])

  const [selectedAttendee, setSelectedAttendee] = useState<BadgeRecord | null>(
    null,
  )

  /**
   * Attendee waiting for the print process.
   *
   * We deliberately do NOT call react-to-print immediately after
   * setSelectedAttendee().
   *
   * Flow:
   *
   * 1. Update attendee
   * 2. Render BadgePrintLayout
   * 3. Let useAutoFitFontSize measure the text
   * 4. Wait for browser fonts
   * 5. Force layout/reflow
   * 6. Open print dialog
   */
  const [pendingPrintAttendee, setPendingPrintAttendee] =
    useState<BadgeRecord | null>(null)

  // ======================================================
  // BADGE SETTINGS
  //
  // IMPORTANT:
  // Read individual Zustand properties instead of:
  //
  //   useBadgePrintStore((state) => ({ ... }))
  //
  // This avoids the getSnapshot caching problem.
  // ======================================================

  const badgeWidthIn = useBadgePrintStore((state) => state.badgeWidthIn)

  const badgeHeightIn = useBadgePrintStore((state) => state.badgeHeightIn)

  const qrSize = useBadgePrintStore((state) => state.qrSize)

  const qrX = useBadgePrintStore((state) => state.qrX)

  const qrY = useBadgePrintStore((state) => state.qrY)

  const nameWidth = useBadgePrintStore((state) => state.nameWidth)

  const nameHeight = useBadgePrintStore((state) => state.nameHeight)

  const nameX = useBadgePrintStore((state) => state.nameX)

  const nameY = useBadgePrintStore((state) => state.nameY)

  const regNumWidth = useBadgePrintStore((state) => state.regNumWidth)

  const regNumHeight = useBadgePrintStore((state) => state.regNumHeight)

  const regNumX = useBadgePrintStore((state) => state.regNumX)

  const regNumY = useBadgePrintStore((state) => state.regNumY)

  const handlePrintElementMove = useCallback(
    (_id: BadgeElementId, _position: BadgeElementPosition) => {
      // Intentionally empty.
      // The print-only BadgeEditor is not interactive.
    },
    [],
  )

  const handlePrintElementResize = useCallback(
    (_id: BadgeElementId, _size: BoxSize) => {
      // Intentionally empty.
      // The print-only BadgeEditor is not interactive.
    },
    [],
  )

  const handlePrintDimensionChange = useCallback(
    (_dimension: BadgeDimension) => {
      // Intentionally empty.
      // The print-only BadgeEditor uses the already-saved dimension.
    },
    [],
  )

  /**
   * Stable settings object.
   *
   * This is the exact shape consumed by BadgePreview and
   * BadgePrintLayout.
   */
  const badgeSettings = useMemo<BadgePrintLayoutValues>(
    () => ({
      badgeWidthIn,
      badgeHeightIn,

      qrSize,
      qrX,
      qrY,

      nameWidth,
      nameHeight,
      nameX,
      nameY,

      regNumWidth,
      regNumHeight,
      regNumX,
      regNumY,
    }),
    [
      badgeWidthIn,
      badgeHeightIn,

      qrSize,
      qrX,
      qrY,

      nameWidth,
      nameHeight,
      nameX,
      nameY,

      regNumWidth,
      regNumHeight,
      regNumX,
      regNumY,
    ],
  )

  // ======================================================
  // REFS
  // ======================================================

  const scannerRef = useRef<HTMLInputElement>(null)

  /**
   * This points directly to the actual badge element.
   *
   * It must remain in the DOM because BadgePrintLayout uses
   * useAutoFitFontSize(), which needs real layout measurements.
   */
  const printRef = useRef<HTMLDivElement>(null)

  // ======================================================
  // LOAD RECENT PRINTS
  // ======================================================

  useEffect(() => {
    try {
      const stored = localStorage.getItem('recentPrints')

      if (stored) {
        setRecentPrints(JSON.parse(stored))
      }
    } catch (error) {
      console.error('Failed to load recent prints', error)
    }
  }, [])

  // ======================================================
  // SAVE RECENT PRINTS
  // ======================================================

  useEffect(() => {
    try {
      localStorage.setItem('recentPrints', JSON.stringify(recentPrints))
    } catch (error) {
      console.error('Failed to save recent prints', error)
    }
  }, [recentPrints])

  // ======================================================
  // PRINT
  // ======================================================

  const handlePrintView = useReactToPrint({
    contentRef: printRef,

    documentTitle: 'Badge',

    /**
     * The physical printed page follows the saved badge
     * dimensions.
     */
    pageStyle: `
      @page {
        size: ${badgeWidthIn}in ${badgeHeightIn}in;
        margin: 0;
      }

      html,
      body {
        margin: 0 !important;
        padding: 0 !important;
        width: ${badgeWidthIn}in !important;
        height: ${badgeHeightIn}in !important;
        overflow: hidden !important;
      }

      body {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }

      * {
        -webkit-print-color-adjust: exact !important;
        print-color-adjust: exact !important;
      }
    `,
  })

  // ======================================================
  // PRINT AFTER THE BADGE IS FULLY READY
  // ======================================================

  useEffect(() => {
    if (!pendingPrintAttendee) {
      return
    }

    let cancelled = false

    const prepareAndPrint = async () => {
      /**
       * Wait until browser fonts are ready.
       *
       * This is particularly important because the font-fit
       * calculation depends on actual rendered text dimensions.
       */
      if (document.fonts?.ready) {
        try {
          await document.fonts.ready
        } catch {
          // Font readiness failure should not prevent printing.
        }
      }

      /**
       * Give React/browser enough time to:
       *
       * - commit the selected attendee
       * - run layout effects
       * - calculate auto-fit font sizes
       * - perform the resulting layout
       */
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            resolve()
          })
        })
      })

      if (cancelled) {
        return
      }

      const printElement = printRef.current

      if (!printElement) {
        toast.error('Badge print layout is not ready')
        setPendingPrintAttendee(null)
        return
      }

      /**
       * Force the browser to calculate the final layout before
       * react-to-print clones the print DOM.
       */
      void printElement.offsetWidth
      void printElement.offsetHeight
      void printElement.scrollWidth
      void printElement.scrollHeight

      /**
       * One final frame after forced layout.
       *
       * This prevents the print clone from capturing an earlier
       * font/layout state.
       */
      await new Promise<void>((resolve) => {
        requestAnimationFrame(() => {
          resolve()
        })
      })

      if (cancelled) {
        return
      }

      if (!printRef.current) {
        toast.error('Badge print layout is not ready')
        setPendingPrintAttendee(null)
        return
      }

      handlePrintView()

      setPendingPrintAttendee(null)
    }

    void prepareAndPrint()

    return () => {
      cancelled = true
    }
  }, [pendingPrintAttendee, handlePrintView])

  // ======================================================
  // SEARCH
  // ======================================================

  const handleSearch = useCallback(async () => {
    if (!search.trim()) {
      return
    }

    try {
      setLoading(true)

      const data = await apiClient(
        `${process.env.NEXT_PUBLIC_API_URL}/api/onsite/badges/search?search=${encodeURIComponent(
          search.trim(),
        )}`,
      )

      if (!data.success || !data.data?.length) {
        setAttendees([])
        setSelectedAttendee(null)

        toast.error('No attendee found')

        return
      }

      setAttendees(data.data)
    } catch (error: any) {
      toast.error(error?.message || 'Search failed')
    } finally {
      setLoading(false)
    }
  }, [search])

  // ======================================================
  // DEBOUNCED SEARCH
  // ======================================================

  useEffect(() => {
    if (search.trim().length < 3) {
      return
    }

    const timer = setTimeout(() => {
      void handleSearch()
    }, 500)

    return () => clearTimeout(timer)
  }, [search, handleSearch])

  // ======================================================
  // CLEAR RESULTS
  // ======================================================

  useEffect(() => {
    if (!search.trim()) {
      setAttendees([])
      setSelectedAttendee(null)
      setPendingPrintAttendee(null)
    }
  }, [search])

  // ======================================================
  // AUTO FOCUS
  // ======================================================

  useEffect(() => {
    scannerRef.current?.focus()
  }, [])

  // ======================================================
  // CTRL + P
  // ======================================================

  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.ctrlKey && event.key.toLowerCase() === 'p') {
        event.preventDefault()

        if (selectedAttendee) {
          void handlePrint(selectedAttendee)
        }
      }
    }

    window.addEventListener('keydown', listener)

    return () => {
      window.removeEventListener('keydown', listener)
    }
  }, [selectedAttendee])

  // ======================================================
  // PRINT BADGE
  // ======================================================

  const handlePrint = async (attendee: BadgeRecord) => {
    try {
      setPrintingId(attendee._id)

      /**
       * Tell backend that this badge is being printed.
       */
      const data = await apiClient(
        `${process.env.NEXT_PUBLIC_API_URL}/api/onsite/badges/print/${attendee._id}`,
        {
          method: 'PUT',
        },
      )

      if (!data.success) {
        toast.error(data.message || 'Print failed')

        return
      }

      // ==================================================
      // CREATE UPDATED ATTENDEE
      // ==================================================

      const printedAt = new Date().toISOString()

      const updatedAttendee: BadgeRecord = {
        ...attendee,
        badgePrinted: true,
        printCount: attendee.printCount + 1,
        lastPrintedAt: printedAt,
      }

      // ==================================================
      // UPDATE SEARCH RESULTS
      // ==================================================

      setAttendees((prev) =>
        prev.map((row) => (row._id === attendee._id ? updatedAttendee : row)),
      )

      // ==================================================
      // IMPORTANT
      //
      // Do NOT call handlePrintView() here.
      //
      // First render the attendee into BadgePrintLayout.
      // The effect above will print after the badge is ready.
      // ==================================================

      setSelectedAttendee(updatedAttendee)
      setPendingPrintAttendee(updatedAttendee)

      // ==================================================
      // RECENT PRINTS
      // ==================================================

      setRecentPrints((prev) =>
        [
          {
            ...updatedAttendee,
            printedAt,
          },
          ...prev,
        ].slice(0, 3),
      )

      toast.success('Badge ready to print')
    } catch (error: any) {
      toast.error(error?.message || 'Print failed')
    } finally {
      setPrintingId(null)
    }
  }

  return (
    <div className="container mx-auto max-w-7xl space-y-5 p-4 md:p-6">
      {/* ======================================================
          HEADER
      ====================================================== */}

      <div>
        <h1 className="text-2xl font-bold md:text-3xl">Badge Printing</h1>

        <p className="text-sm text-muted-foreground">
          Search by Reg No, Mobile, Email or Name
        </p>
      </div>

      {/* ======================================================
          SEARCH
      ====================================================== */}

      <SearchBar
        ref={scannerRef}
        search={search}
        loading={loading}
        onSearch={handleSearch}
        onChange={setSearch}
      />

      {/* ======================================================
          RESULTS
      ====================================================== */}

      <SearchResults
        rows={attendees}
        printingId={printingId}
        onSelect={setSelectedAttendee}
        onPrint={handlePrint}
      />

      {/* ======================================================
          OPERATOR GUIDE + RECENT PRINTS
      ====================================================== */}

      {!selectedAttendee && (
        <div className="grid gap-5 lg:grid-cols-2">
          {/* ==================================================
              OPERATOR GUIDE
          ================================================== */}

          <div className="overflow-hidden rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-sky-100 shadow-lg shadow-sky-100">
            <div className="border-b border-sky-200 bg-white/60 p-5 backdrop-blur-sm">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-100">
                  <Info className="h-5 w-5 text-sky-700" />
                </div>

                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    Badge Printing Guide
                  </h2>

                  <p className="text-sm text-slate-500">
                    Quick instructions for badge operators
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5">
              <div className="space-y-3">
                {[
                  'Search using Registration Number, Mobile, Email or Name.',
                  'Scan attendee QR code for the fastest workflow.',
                  'If QR scanning fails, check whether the attendee is using Dark Mode.',
                  'Dark Mode may invert QR colours and affect scanner readability.',
                  'Ask the attendee to temporarily switch to Light Mode.',
                  'A Light Mode screenshot of the QR code may also work.',
                  'If QR is unavailable, search manually using attendee details.',
                  'Verify attendee information before printing.',
                ].map((item) => (
                  <div
                    key={item}
                    className="flex items-start gap-3 rounded-xl border border-sky-100 bg-white/70 p-3"
                  >
                    <div className="mt-1 h-2 w-2 rounded-full bg-sky-500" />

                    <p className="text-sm leading-6 text-slate-700">{item}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex items-center gap-3 rounded-xl border border-sky-200 bg-sky-50 p-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-sky-100">
                  <Printer className="h-5 w-5 text-sky-700" />
                </div>

                <div>
                  <p className="font-semibold text-slate-900">Ready to Print</p>

                  <p className="text-sm text-slate-600">
                    Search or scan an attendee to begin badge printing.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* ==================================================
              RECENT PRINTS
          ================================================== */}

          <div className="overflow-hidden rounded-2xl border border-sky-200 bg-white shadow-lg shadow-sky-100">
            <div className="border-b border-sky-100 bg-gradient-to-r from-sky-50 to-white p-5">
              <h3 className="font-bold text-slate-900">
                Recent Printing History
              </h3>

              <p className="mt-1 text-sm text-slate-500">
                Last 3 printed badges
              </p>
            </div>

            <div>
              {recentPrints.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  No badges printed yet
                </div>
              ) : (
                <div className="space-y-3 p-4">
                  {recentPrints.map((item) => (
                    <div
                      key={`${item._id}-${item.printedAt}`}
                      className="group relative overflow-hidden rounded-xl border border-sky-200 bg-gradient-to-br from-white via-sky-50/30 to-sky-100/40 p-4 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-lg"
                    >
                      <div className="absolute left-0 top-0 h-full w-1 bg-gradient-to-b from-sky-500 to-sky-700" />

                      <div className="mb-3 flex items-start justify-between gap-3">
                        <div>
                          <h4 className="font-semibold text-slate-900">
                            {item.prefix} {item.name}
                          </h4>

                          <p className="text-xs text-slate-500">
                            Recently Printed Badge
                          </p>
                        </div>

                        <div className="rounded-full bg-sky-100 px-3 py-1 text-xs font-medium text-sky-700">
                          {new Date(item.printedAt).toLocaleTimeString(
                            'en-IN',
                            {
                              hour: '2-digit',
                              minute: '2-digit',
                            },
                          )}
                        </div>
                      </div>

                      <div className="space-y-2 text-sm">
                        <div className="flex gap-2">
                          <span className="min-w-[95px] font-medium text-slate-500">
                            Reg. Num:
                          </span>

                          <span className="font-semibold text-slate-900">
                            {item.regNum}
                          </span>
                        </div>

                        <div className="flex gap-2">
                          <span className="min-w-[95px] font-medium text-slate-500">
                            Name:
                          </span>

                          <span className="text-slate-800">
                            {item.prefix} {item.name}
                          </span>
                        </div>

                        <div className="flex gap-2">
                          <span className="min-w-[95px] font-medium text-slate-500">
                            Profile:
                          </span>

                          <span
                            className="inline-flex rounded-md px-2 py-0.5 text-xs font-semibold text-white"
                            style={{
                              backgroundColor: getCategoryColor(
                                item.badgeProfileName,
                              ),
                            }}
                          >
                            {item.badgeProfileName}
                          </span>
                        </div>

                        <div className="flex gap-2">
                          <span className="min-w-[95px] font-medium text-slate-500">
                            Email:
                          </span>

                          <span className="break-all text-slate-800">
                            {item.email}
                          </span>
                        </div>

                        <div className="flex gap-2">
                          <span className="min-w-[95px] font-medium text-slate-500">
                            Mobile:
                          </span>

                          <span className="text-slate-800">{item.mobile}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ======================================================
          LIVE PREVIEW
          
          This is your already-working preview.
          
          DO NOT change its rendering.
      ====================================================== */}

      {selectedAttendee && (
        <div className="flex justify-center">
          <BadgePreview attendee={selectedAttendee} settings={badgeSettings} />
        </div>
      )}

      {/* ======================================================
          ACTUAL PRINT TARGET
          
          IMPORTANT:
          
          The wrapper is NOT display:none.
          
          BadgePrintLayout remains measurable so
          useAutoFitFontSize() can calculate the exact font size.
          
          It is moved far outside the visible viewport instead.
      ====================================================== */}

      {selectedAttendee && (
        <div
          aria-hidden="true"
          style={{
            position: 'fixed',
            left: '-10000px',
            top: 0,
            width: `${badgeSettings.badgeWidthIn}in`,
            overflow: 'visible',
            pointerEvents: 'none',
          }}
        >
          <BadgeEditor
            attendee={selectedAttendee}
            settings={badgeSettings}
            onElementMove={handlePrintElementMove}
            onElementResize={handlePrintElementResize}
            onDimensionChange={handlePrintDimensionChange}
            printRef={printRef}
          />
        </div>
      )}
    </div>
  )
}
