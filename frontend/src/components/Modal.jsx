import { useEffect, useId, useRef } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from './Icons'
import Tricolor from './Tricolor'

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
const WIDTHS = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-4xl' }
/** Every add / edit form opens in a window of the same width; its height follows the form, up to a limit
    past which the fields scroll and the save / cancel buttons stay at the bottom. */
const FORM_PANEL = 'flex max-h-[min(88dvh,46rem)] max-w-3xl flex-col overflow-hidden'

/**
 * `size="side"`: a panel along the left edge, full height (a record's details beside its list), with an
 * optional `footer` that stays at its bottom.
 * `container`: where the dialog is placed (default <body>) — e.g. the map while it fills the screen,
 * since only what is inside a full-screen element can be seen.
 */
export default function Modal({ open, title, onClose, children, size = 'md', container, footer }) {
  const panelRef = useRef(null)
  const titleId = useId()
  // Read the latest onClose from a ref: parents pass inline functions, and re-running the effect
  // on every parent render would move the focus back to the first field.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return undefined
    const previous = document.activeElement
    // With stacked dialogs (e.g. a confirm inside a modal) only the topmost one reacts to keys.
    const isTopmost = () => {
      const dialogs = document.querySelectorAll('[role="dialog"]')
      return dialogs[dialogs.length - 1] === panelRef.current
    }
    const onKey = (e) => {
      if (!isTopmost()) return
      if (e.key === 'Escape') {
        onCloseRef.current?.()
        return
      }
      if (e.key !== 'Tab') return
      // keep Tab / Shift+Tab inside the dialog
      const items = panelRef.current.querySelectorAll(FOCUSABLE)
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    const first = panelRef.current?.querySelector('input, textarea, select, button[data-autofocus]')
    first?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
      previous?.focus?.()
    }
  }, [open])

  if (!open) return null
  const side = size === 'side'

  // Portal to <body> so an ancestor (e.g. the blurred sticky header) can't trap the fixed overlay.
  return createPortal(
    <div className={`modal-backdrop fixed inset-0 ${container ? 'z-[2000]' : 'z-40'} flex ${
        side ? 'justify-end' : 'items-end justify-center sm:items-center sm:p-4'
      } bg-brand-800/30 backdrop-blur-[2px] dark:bg-black/60`}>
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`relative w-full ${
          side ? 'side-panel flex h-full max-w-lg flex-col overflow-hidden sm:rounded-s-3xl' : 'modal-panel rounded-t-3xl sm:rounded-3xl'
        } ${
          side ? '' : size === 'form' ? FORM_PANEL : `max-h-[92dvh] ${WIDTHS[size]} overflow-y-auto overscroll-contain`
        } bg-surface shadow-2xl ring-1 ring-black/5`}
      >
        <Tricolor className="sticky top-0 z-10 flex h-1 shrink-0" />
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-line py-3 ps-5 pe-3">
          <h2 id={titleId} className="text-lg font-bold text-ink">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="icon-btn" aria-label="إغلاق" disabled={!onClose} data-autofocus={side || undefined}>
            <CloseIcon />
          </button>
        </div>
        <div
          className={
            size === 'form' ? 'modal-form-body flex-1 overflow-y-auto overscroll-contain px-5 pt-5' : side ? 'flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6' : 'p-5'
          }
        >
          {children}
        </div>
        {footer && <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-line px-5 py-4 sm:px-6">{footer}</div>}
      </div>
    </div>,
    container || document.body,
  )
}
