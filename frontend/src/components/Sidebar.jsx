import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import logo from '../assets/logo-88.webp'
import { ArrowLeftIcon, ChevronIcon, CloseIcon } from './Icons'
import { useText } from '../context/ContentContext'

const linkClass =
  (collapsed) =>
  ({ isActive }) =>
    `tap group relative flex items-center gap-3 rounded-full text-sm font-semibold transition-colors duration-200 ${
      collapsed ? 'mx-auto h-11 w-11 justify-center px-0' : 'px-3.5 py-1.5'
    } ${isActive ? 'text-white' : 'text-ink/80 hover:bg-brand-50 hover:text-ink'}`

/** Logo + «قسم المعلومات والشكاوي / بلدية غزة». */
function Brand({ collapsed = false }) {
  const brandName = useText('brand.name')
  const brandOrg = useText('brand.org')
  return (
    <Link
      to="/"
      className={`flex items-center gap-3 rounded-lg ${collapsed ? 'w-full justify-center' : ''}`}
      aria-label="الصفحة الرئيسية"
    >
      <span className="shrink-0">
        <img src={logo} alt="شعار بلدية غزة" className="h-10 w-auto" width="20" height="36" decoding="async" />
      </span>
      {!collapsed && (
        <span className="min-w-0 leading-tight">
          <span className="block text-[0.95rem] font-bold text-ink">{brandName}</span>
          <span className="block text-xs text-muted">{brandOrg}</span>
        </span>
      )}
    </Link>
  )
}

const WAITING_PAGES = ['/urgent', '/complaints', '/inquiries']

/** What waits for you, in one number: the dark card at the bottom of the menu (hidden when nothing is known). */
export function StatusCard({ counts = {}, className = '' }) {
  const known = WAITING_PAGES.filter((to) => to in counts)
  if (!known.length) return null
  const total = known.reduce((sum, to) => sum + counts[to], 0)
  const target = known.find((to) => counts[to] > 0)
  const body = (
    <>
      <span className="text-xs text-white/70">{total ? 'بانتظارك الآن' : 'كل شيء على ما يرام'}</span>
      <span className="num mt-1 block text-4xl leading-none font-semibold">{total || '✓'}</span>
      {total > 0 && (
        <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-brand-800">
          عرض
          <ArrowLeftIcon className="h-3.5 w-3.5" />
        </span>
      )}
    </>
  )
  const box = `block rounded-3xl bg-brand-800 p-4 text-white ${className}`
  return target ? (
    <Link to={target} className={`${box} transition-colors hover:bg-brand-700`} aria-label={`بانتظارك ${total}`}>
      {body}
    </Link>
  ) : (
    <div className={box}>{body}</div>
  )
}

/**
 * The sections and their links (shared by the desktop sidebar and the mobile drawer). A green shape sits behind the open page's link and slides to the next
 * one; `counts` ({ path: n }) says what waits where. Links marked `account` live in the account menu.
 */
export function SidebarNav({ sections, collapsed = false, counts = {} }) {
  const navRef = useRef(null)
  const { pathname } = useLocation()
  const [pill, setPill] = useState(null) // { top, height } of the open page's link
  const groups = sections
    .map((s) => ({ ...s, links: s.links.filter((l) => !l.account) }))
    .filter((s) => s.links.length > 0)

  useLayoutEffect(() => {
    const link = navRef.current?.querySelector('a[data-nav-item][aria-current="page"]')
    setPill(link ? { top: link.offsetTop, height: link.offsetHeight } : null)
    // a long menu on a short screen: bring the open page's link into view (the menu scrolls, not the page)
    const box = navRef.current?.parentElement
    if (!link || !box) return
    const { top, bottom } = link.getBoundingClientRect()
    const view = box.getBoundingClientRect()
    if (bottom > view.bottom) box.scrollTop += bottom - view.bottom + 12
    else if (top < view.top) box.scrollTop -= view.top - top + 12
  }, [pathname, collapsed, sections])

  // While the menu folds or opens its width changes over 0.2s and titles wrap or unwrap: measure again
  // whenever the list changes size, so the shape never stays behind at an old position.
  useLayoutEffect(() => {
    const nav = navRef.current
    if (!nav || typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(() => {
      const link = nav.querySelector('a[data-nav-item][aria-current="page"]')
      if (!link) return
      setPill((old) =>
        old && old.top === link.offsetTop && old.height === link.offsetHeight ? old : { top: link.offsetTop, height: link.offsetHeight },
      )
    })
    observer.observe(nav)
    return () => observer.disconnect()
  }, [])

  return (
    <nav ref={navRef} aria-label="القائمة الرئيسية" className="relative space-y-3">
      {pill && (
        <span
          aria-hidden="true"
          className={`nav-pill absolute inset-x-0 top-0 rounded-full bg-brand-700 ${collapsed ? 'mx-auto w-11' : ''}`}
          style={{ height: pill.height, transform: `translateY(${pill.top}px)` }}
        />
      )}
      {groups.map((section) => (
        <div key={section.id} role="group" aria-labelledby={`nav-${section.id}`}>
          <h2
            id={`nav-${section.id}`}
            className={
              collapsed || section.hideTitle
                ? 'sr-only'
                : 'mb-1.5 px-3.5 text-xs font-semibold tracking-wide text-muted'
            }
          >
            {section.title}
          </h2>
          {collapsed && !section.hideTitle && <hr className="mx-3 mb-2 border-line" aria-hidden="true" />}
          <ul className="space-y-0.5">
            {section.links.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === '/' || to === '/complaints'}
                  className={linkClass(collapsed)}
                  data-nav-item
                  title={collapsed ? label : undefined}
                  aria-description={counts[to] ? `${counts[to]} بانتظارك` : undefined}
                >
                  {({ isActive }) => (
                    <>
                      <Icon
                        className={`h-5 w-5 shrink-0 ${isActive ? 'text-white' : 'text-gray-500 group-hover:text-accent-700'}`}
                      />
                      <span className={collapsed ? 'sr-only' : 'truncate'}>{label}</span>
                      {counts[to] > 0 &&
                        (collapsed ? (
                          <span className="num absolute -end-0.5 -top-0.5 min-w-4 rounded-full bg-gold-400 px-1 text-center text-[0.65rem] leading-4 font-bold text-on-gold" aria-hidden="true">{counts[to]}</span>
                        ) : (
                          <span
                            className={`num mr-auto min-w-6 shrink-0 rounded-full px-1.5 text-center text-xs leading-5 ${
                              isActive ? 'bg-white/20 text-white' : 'bg-brand-50 text-accent-700'
                            }`}
                            aria-hidden="true"
                          >
                            {counts[to]}
                          </span>
                        ))}
                    </>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

/** Desktop (lg+) sidebar on the right side (RTL start), full height, optionally collapsed to icons. */
export default function Sidebar({ sections, counts, collapsed, onToggleCollapsed }) {
  return (
    <aside
      className={`sticky top-3 my-3 ms-3 hidden h-[calc(100svh-1.5rem)] shrink-0 flex-col overflow-hidden rounded-[2rem] bg-surface text-ink shadow-[0_14px_34px_-24px_rgb(14_61_46/0.45)] transition-[width] duration-200 lg:flex print:hidden ${
        collapsed ? 'w-[4.75rem]' : 'w-[16.5rem]'
      }`}
      aria-label="الشريط الجانبي"
    >
      <div className={`relative flex h-16 shrink-0 items-center border-b border-line ${collapsed ? 'px-2' : 'px-5'}`}>
        <Brand collapsed={collapsed} />
      </div>
      <div className={`relative flex-1 overflow-y-auto py-4 ${collapsed ? 'px-2' : 'px-3.5'} [scrollbar-color:var(--color-gray-300)_transparent] [scrollbar-width:thin]`}>
        <SidebarNav sections={sections} counts={counts} collapsed={collapsed} />
      </div>
      {!collapsed && <StatusCard counts={counts} className="mx-3.5 mb-3 shrink-0 [@media(max-height:830px)]:hidden" />}
      <div className="relative shrink-0 border-t border-line p-2">
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-pressed={collapsed}
          aria-label={collapsed ? 'توسيع القائمة' : 'طي القائمة'}
          title={collapsed ? 'توسيع القائمة' : 'طي القائمة'}
          className={`tap flex w-full items-center gap-3 rounded-full px-3 py-2 text-xs font-semibold text-muted transition-colors hover:bg-brand-50 hover:text-ink ${
            collapsed ? 'justify-center px-0' : ''
          }`}
        >
          {/* points towards the content (left) to collapse, back to the right to expand */}
          <ChevronIcon className={`h-4 w-4 shrink-0 transition-transform ${collapsed ? 'rotate-180' : ''}`} />
          {!collapsed && <span>طي القائمة</span>}
        </button>
      </div>
    </aside>
  )
}

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Mobile / tablet off-canvas drawer sliding in from the right. The parent closes it on route change;
 * here: Escape and the backdrop close it, Tab stays inside, and the page behind does not scroll.
 */
export function MobileDrawer({ open, onClose, sections, counts, toggleRef }) {
  const panelRef = useRef(null)
  const closeRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    const toggle = toggleRef?.current
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
        return
      }
      if (e.key !== 'Tab' || !panelRef.current) return
      const items = [...panelRef.current.querySelectorAll(FOCUSABLE)]
      if (!items.length) return
      const first = items[0]
      const last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      } else if (!panelRef.current.contains(document.activeElement)) {
        e.preventDefault()
        first.focus()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      // hand the focus back to the menu button (when it is still on screen)
      if (toggle?.isConnected) toggle.focus()
    }
  }, [open, onClose, toggleRef])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 lg:hidden print:hidden">
      <div className="drawer-backdrop absolute inset-0 bg-black/50" onClick={onClose} aria-hidden="true" data-testid="drawer-backdrop" />
      <div
        ref={panelRef}
        id="app-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="القائمة الرئيسية"
        className="drawer-panel absolute inset-y-0 start-0 flex w-72 max-w-[85vw] flex-col rounded-e-[2rem] bg-surface text-ink shadow-2xl"
      >
        <div className="flex h-[4.5rem] shrink-0 items-center justify-between gap-2 border-b border-line px-4">
          <Brand />
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="إغلاق القائمة"
            className="tap inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-brand-50 hover:text-ink"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto overscroll-contain px-3 py-5">
          <SidebarNav sections={sections} counts={counts} />
        </div>
        <StatusCard counts={counts} className="mx-4 mb-4 shrink-0" />
      </div>
    </div>
  )
}
