import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, matchPath, useLocation } from 'react-router-dom'
import CommandPalette from '../components/CommandPalette'
import ErrorBoundary from '../components/ErrorBoundary'
import Footer from '../components/Footer'
import LoadingState from '../components/LoadingState'
import { useNavSections } from '../components/navLinks'
import Sidebar, { MobileDrawer } from '../components/Sidebar'
import Topbar from '../components/Topbar'
import { useAuth } from '../context/AuthContext'
import useNavCounts from '../hooks/useNavCounts'
import usePageTitle from '../utils/pageTitle'

// pages that are not in the sidebar
const EXTRA_TITLES = [['/profile', 'الملف الشخصي']]

/** The title of the open page: the longest matching link of the sidebar, or one of the extra pages. */
function titleOf(sections, pathname) {
  const links = [...sections.flatMap((s) => s.links), ...EXTRA_TITLES.map(([to, label]) => ({ to, label }))]
  const hit = links
    .filter((l) => matchPath({ path: l.to, end: l.to === '/' }, pathname))
    .sort((a, b) => b.to.length - a.to.length)[0]
  return hit && hit.to !== '/' ? hit.label : ''
}

const COLLAPSED_KEY = 'sidebar-collapsed'

function readCollapsed() {
  try {
    return window.localStorage.getItem(COLLAPSED_KEY) === '1' // the full menu, until someone folds it to icons
  } catch {
    return false
  }
}

/**
 * App shell: the sidebar on the right (RTL start) on desktop, an off-canvas drawer on smaller
 * screens, a slim sticky top bar (account menu) and the footer at the end of the content column.
 */
export default function MainLayout() {
  const sections = useNavSections()
  const hasNav = sections.length > 0
  const { pathname } = useLocation()
  usePageTitle(titleOf(sections, pathname))
  const [collapsed, setCollapsed] = useState(readCollapsed)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const closePalette = useCallback(() => setPaletteOpen(false), [])
  const { isAuthenticated } = useAuth()
  const counts = useNavCounts(isAuthenticated, pathname)
  const menuButtonRef = useRef(null)
  const closeDrawer = useCallback(() => setDrawerOpen(false), [])

  const toggleCollapsed = useCallback(() => {
    setCollapsed((c) => {
      try {
        window.localStorage.setItem(COLLAPSED_KEY, c ? '0' : '1')
      } catch {
        /* private mode / blocked storage: the choice just isn't remembered */
      }
      return !c
    })
  }, [])

  // a new page opens at its top (the browser would keep the previous page's scroll position);
  // changes within a page (filters, tabs, page number in the URL) don't move it
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
  }, [pathname])

  // Ctrl + K: «انتقال سريع» (by the key's place: the same key on an Arabic keyboard)
  useEffect(() => {
    if (!hasNav) return undefined
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.code !== 'KeyK') return
      e.preventDefault()
      // not over another window (a form being filled in)
      setPaletteOpen((open) => !open && !document.querySelector('[role="dialog"]'))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [hasNav])

  // close the drawer after navigating, and when the screen grows to the desktop layout
  useEffect(closeDrawer, [pathname, closeDrawer])
  useEffect(() => {
    if (!drawerOpen || typeof window.matchMedia !== 'function') return undefined
    const mq = window.matchMedia('(min-width: 1024px)')
    const onChange = (e) => e.matches && closeDrawer()
    mq.addEventListener?.('change', onChange)
    return () => mq.removeEventListener?.('change', onChange)
  }, [drawerOpen, closeDrawer])

  return (
    <div className="flex min-h-screen">
      <a
        href="#main"
        className="sr-only z-[60] rounded-full bg-brand-700 px-5 py-2.5 text-sm font-semibold text-white focus:not-sr-only focus:fixed focus:start-3 focus:top-3 print:hidden"
      >
        تخطّي إلى المحتوى
      </a>
      {hasNav && <Sidebar sections={sections} counts={counts} collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />}

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar
          ref={menuButtonRef}
          sections={sections}
          hasNav={hasNav}
          drawerOpen={drawerOpen}
          onOpenDrawer={() => setDrawerOpen(true)}
          onOpenPalette={() => setPaletteOpen(true)}
        />
        {/* At least one screen tall (minus the ~69px top bar): while a page or its data loads, the
            content is momentarily short, and the footer would otherwise flash into view and jump away. */}
        <main id="main" tabIndex={-1} className="mx-auto min-h-[calc(100svh-4.5rem)] outline-none w-full max-w-[84rem] flex-1 px-4 py-6 sm:py-8 lg:px-8 print:min-h-0 print:max-w-none print:p-0">
          {/* pages are lazy-loaded: keep the shell while a page's code downloads */}
          {/* an error in a page keeps the sidebar and offers to reload; another page tries again */}
          <ErrorBoundary resetKey={pathname}>
            <Suspense fallback={<LoadingState />}>
              {/* a soft fade-in each time the page changes */}
              <div key={pathname} className="page-enter">
                <Outlet />
              </div>
            </Suspense>
          </ErrorBoundary>
        </main>
        <Footer />
      </div>

      {hasNav && <MobileDrawer open={drawerOpen} onClose={closeDrawer} sections={sections} counts={counts} toggleRef={menuButtonRef} />}
      {paletteOpen && <CommandPalette sections={sections} signedIn={isAuthenticated} onClose={closePalette} />}
    </div>
  )
}
