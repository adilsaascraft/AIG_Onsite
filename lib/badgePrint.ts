import { BADGE_HEIGHT_IN, BADGE_WIDTH_IN } from '@/lib/badgeLayout'

/**
 * Single source of truth for the physical print page.
 *
 *  - @page is exactly 4in x 6in with ZERO margin, which also removes the
 *    browser's header/footer text and the grey page border.
 *  - The badge element itself has no border, outline or shadow.
 *  - html/body are locked to the badge size so a sub-pixel overflow can
 *    never spill onto a second (blank) page.
 */
export const BADGE_PRINT_PAGE_STYLE = `
  @page {
    size: ${BADGE_WIDTH_IN}in ${BADGE_HEIGHT_IN}in;
    margin: 0;
  }

  html,
  body {
    margin: 0 !important;
    padding: 0 !important;
    width: ${BADGE_WIDTH_IN}in !important;
    height: ${BADGE_HEIGHT_IN}in !important;
    overflow: hidden !important;
    background: #ffffff !important;
    border: 0 !important;
    box-shadow: none !important;
  }

  * {
    -webkit-print-color-adjust: exact !important;
    print-color-adjust: exact !important;
  }

  .badge-print-root {
    border: 0 !important;
    outline: 0 !important;
    box-shadow: none !important;
    break-after: avoid !important;
    page-break-after: avoid !important;
    break-inside: avoid !important;
  }
`

/**
 * Waits until fonts are loaded and React has committed + auto-fit text
 * has been measured, so the printed badge matches the preview exactly.
 */
export async function waitForBadgeReady(): Promise<void> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready
    } catch {
      // never block printing on a font readiness failure
    }
  }

  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
  )
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() => resolve()),
  )
}
