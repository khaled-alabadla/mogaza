import { forwardRef, useEffect, useState } from 'react'
import { Link, matchPath, useLocation } from 'react-router-dom'
import logo from '../assets/logo-88.webp'
import { CalendarIcon, MenuIcon, MoonIcon, SearchIcon, SunIcon } from './Icons'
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

  const CurrentIcon = current?.link.icon
  return (
    <header className="sticky top-0 z-30 px-3 pt-3 lg:px-6 print:hidden">
      {/* a floating, rounded dock: where you are · one wide place to search or jump · today, the theme, you */}
      <div
        className={`flex h-14 items-center gap-2 rounded-full bg-surface/75 px-2 ring-1 ring-line/70 backdrop-blur-xl backdrop-saturate-150 transition-shadow duration-300 sm:gap-3 sm:px-3 ${
          scrolled ? 'shadow-[0_18px_40px_-22px_rgb(14_61_46/0.55)]' : 'shadow-[0_8px_24px_-20px_rgb(14_61_46/0.4)]'
        }`}
      >
        {hasNav && (
          <button
            ref={menuButtonRef}
            type="button"
            className="btn btn-secondary h-10 w-10 shrink-0 p-0 lg:hidden"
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
          className={`hit flex min-w-0 items-center gap-3 rounded-lg ${hasNav ? 'lg:hidden' : ''}`}
          aria-label="الصفحة الرئيسية"
        >
          <img src={logo} alt="شعار بلدية غزة" className="h-9 w-auto shrink-0" width="22" height="40" decoding="async" />
          <span className="hidden min-w-0 leading-tight min-[440px]:block">
            <span className="block truncate text-[0.95rem] font-bold text-ink">{brandName}</span>
            <span className="block text-xs text-muted">{brandOrg}</span>
          </span>
        </Link>

        {hasNav && current && (
          <p className="hidden min-w-0 shrink-0 items-center gap-2.5 text-sm lg:flex">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-accent-700">
              <CurrentIcon className="h-[1.15rem] w-[1.15rem]" />
            </span>
            <span className="leading-tight">
              {/* «الرئيسية» stands alone (it isn't one of the services) */}
              {current.link.to !== '/' && <span className="block text-xs text-muted">{current.section.title}</span>}
              <span className="block truncate font-semibold text-ink" aria-current="page">
                {current.link.label}
              </span>
            </span>
          </p>
        )}

        {hasNav ? (
          <button
            type="button"
            onClick={onOpenPalette}
            aria-label="انتقال سريع"
            aria-keyshortcuts="Control+K"
            title="انتقال سريع (Ctrl + K)"
            className="tap ms-auto flex h-10 w-10 shrink-0 items-center justify-center gap-3 rounded-full bg-canvas text-sm text-muted transition-colors hover:bg-brand-100/70 hover:text-ink md:mx-auto md:h-10 md:w-auto md:max-w-xl md:flex-1 md:justify-start md:px-4"
          >
            <SearchIcon className="h-[1.1rem] w-[1.1rem] shrink-0" />
            <span className="hidden min-w-0 flex-1 truncate text-start md:block">ابحث أو انتقل إلى أي صفحة…</span>
            <kbd dir="ltr" className="hidden rounded-full bg-surface px-2.5 py-0.5 text-xs ring-1 ring-line md:block">
              Ctrl K
            </kbd>
          </button>
        ) : (
          <span className="ms-auto" />
        )}

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <p className="hidden items-center gap-2 rounded-full bg-canvas px-3.5 py-2 text-sm text-muted xl:flex">
            <CalendarIcon className="h-4 w-4 text-accent-600" />
            {TODAY_FORMAT.format(new Date())}
          </p>
          <button
            type="button"
            onClick={toggleTheme}
            aria-pressed={dark}
            aria-label="الوضع الليلي"
            title={dark ? 'الوضع النهاري' : 'الوضع الليلي'}
            className="icon-btn h-10 w-10 bg-canvas hover:bg-brand-100/70"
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
