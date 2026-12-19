import { forwardRef, useEffect, useState } from 'react'
import { Link, matchPath, useLocation } from 'react-router-dom'
import logo from '../assets/logo-88.webp'
import { CalendarIcon, MenuIcon, MoonIcon, SearchIcon, SunIcon } from './Icons'
import Tricolor from './Tricolor'
import UserMenu from './UserMenu'
import { useText } from '../context/ContentContext'
import { useTheme } from '../utils/theme'

// «الأحد، 26 أكتوبر»: Arabic names with Western digits, like the rest of the site
const TODAY_FORMAT = new Intl.DateTimeFormat('ar-u-nu-latn', { weekday: 'long', day: 'numeric', month: 'long' })

/** The section / page the visitor is on («الشكاوى والاستفسارات › الاستفسارات»), from the sidebar sections. */
function useCurrentPage(sections) {
  const { pathname } = useLocation()
  for (const section of sections) {
    const link = section.links.find((l) => matchPath({ path: l.to, end: l.to === '/' }, pathname))
    if (link) return { section, link }
  }
  return null
}

/** Has the page moved from its top? */
function useScrolled() {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return scrolled
}

/**
 * Slim sticky bar above the content: the menu button + brand on small screens, the current page on
 * desktop (the brand is in the sidebar there), «انتقال سريع», the theme and the account menu. Part of the
 * page at its top; frosted glass once the content passes under it.
 */
const Topbar = forwardRef(function Topbar({ sections, hasNav, drawerOpen, onOpenDrawer, onOpenPalette }, menuButtonRef) {
  const scrolled = useScrolled()
  const [dark, toggleTheme] = useTheme()
  const current = useCurrentPage(sections)
  const brandName = useText('brand.name')
  const brandOrg = useText('brand.org')

  return (
    <header
      className={`sticky top-0 z-30 border-b transition-[background-color,border-color] duration-300 print:hidden ${
        scrolled ? 'border-line/70 bg-surface/75 backdrop-blur-xl backdrop-saturate-150' : 'border-transparent bg-canvas'
      }`}
    >
      {/* the desktop sidebar carries the stripe; without it, the bar does */}
      <Tricolor className={`flex h-1 ${hasNav ? 'lg:hidden' : ''}`} />
      <div className="flex h-16 items-center gap-3 px-4 lg:px-6">
        {hasNav && (
          <button
            ref={menuButtonRef}
            type="button"
            className="btn btn-secondary h-11 w-11 shrink-0 p-0 lg:hidden"
            onClick={onOpenDrawer}
            aria-expanded={drawerOpen}
            aria-controls="app-drawer"
            aria-haspopup="dialog"
            aria-label="فتح القائمة"
          >
            <MenuIcon />
          </button>
        )}

        <Link
          to="/"
          className={`flex min-w-0 items-center gap-3 rounded-lg ${hasNav ? 'lg:hidden' : ''}`}
          aria-label="الصفحة الرئيسية"
        >
          <img src={logo} alt="شعار بلدية غزة" className="h-10 w-auto shrink-0" width="22" height="40" decoding="async" />
          <span className="min-w-0 leading-tight">
            <span className="block truncate text-[0.95rem] font-bold text-ink">{brandName}</span>
            <span className="block text-xs text-muted">{brandOrg}</span>
          </span>
        </Link>

        {hasNav && current && (
          <p className="hidden min-w-0 items-center gap-2 text-sm lg:flex">
            {/* «الرئيسية» stands alone (it isn't one of the services) */}
            {current.link.to !== '/' && (
              <>
                <span className="text-muted">{current.section.title}</span>
                <span className="text-line" aria-hidden="true">
                  /
                </span>
              </>
            )}
            <span className="truncate font-semibold text-ink" aria-current="page">
              {current.link.label}
            </span>
          </p>
        )}

        <div className="ms-auto flex shrink-0 items-center gap-1.5 sm:gap-3">
          <p className="hidden items-center gap-2 text-sm text-muted xl:flex">
            <CalendarIcon className="h-4 w-4 text-accent-600" />
            {TODAY_FORMAT.format(new Date())}
          </p>
          {hasNav && (
            <button
              type="button"
              onClick={onOpenPalette}
              aria-label="انتقال سريع"
              aria-keyshortcuts="Control+K"
              title="انتقال سريع (Ctrl + K)"
              className="tap inline-flex h-10 items-center justify-center gap-2 rounded-xl px-2.5 text-sm text-muted transition-colors hover:text-ink md:bg-surface md:ring-1 md:ring-line md:hover:ring-gray-300"
            >
              <SearchIcon className="h-[1.1rem] w-[1.1rem]" />
              <span className="hidden pe-6 md:block">انتقال سريع</span>
              <kbd dir="ltr" className="hidden rounded-md bg-canvas px-1.5 py-0.5 text-[0.7rem] ring-1 ring-line md:block">
                Ctrl K
              </kbd>
            </button>
          )}
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={dark}
            aria-label="الوضع الليلي"
            title={dark ? 'الوضع النهاري' : 'الوضع الليلي'}
            className="icon-btn hover:bg-gray-100"
          >
            {dark ? <SunIcon /> : <MoonIcon />}
          </button>
          <UserMenu />
        </div>
      </div>
    </header>
  )
})

export default Topbar
