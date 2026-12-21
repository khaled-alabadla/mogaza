import { matchPath, useInRouterContext, useLocation } from 'react-router-dom'
import LiquidBlob from './LiquidBlob'
import { NAV_LINKS } from './navLinks'

/** The page's own icon (the sidebar link of the open page, the longest match) in a floating round badge. */
function PageBadge() {
  const { pathname } = useLocation()
  const hit = NAV_LINKS.filter((l) => matchPath({ path: l.to, end: l.to === '/' }, pathname)).sort((a, b) => b.to.length - a.to.length)[0]
  const Icon = hit?.icon
  if (!Icon) return null
  return (
    <div className="login-float rounded-full bg-brand-50 p-6 text-accent-700 ring-8 ring-brand-50/60">
      <Icon className="h-12 w-12" />
    </div>
  )
}

/**
 * The banner every page opens with, in the look of the login page: the dark green card, soft drifting
 * bubbles, and the light liquid panel (with `aside` on it) on the far side. Content goes in `children`.
 */
export function Banner({ children, aside, compact = false, className = '', label }) {
  return (
    <header
      role={label ? 'region' : undefined}
      aria-label={label}
      className={`page-banner relative mb-6 overflow-hidden bg-brand-700 text-white shadow-[0_30px_70px_-45px_rgb(14_61_46/0.85)] print:mb-4 print:rounded-none print:bg-transparent print:text-ink print:shadow-none ${
        compact ? 'mb-4 rounded-[2rem] px-6 py-4 sm:px-9' : 'rounded-[2.5rem] px-6 py-7 sm:px-10 sm:py-9'
      } ${className}`}
    >
      <span className="login-bubble -top-20 -right-12 h-56 w-56 !bg-white/5 print:hidden" aria-hidden="true" />
      {!compact && <span className="login-bubble -bottom-24 left-[44%] h-48 w-48 !bg-white/[0.04] [animation-delay:-5s] print:hidden" aria-hidden="true" />}
      {aside && !compact && (
        <div className="absolute inset-y-0 left-0 hidden w-[34%] items-center justify-center lg:flex print:hidden" aria-hidden={undefined}>
          <LiquidBlob />
          <div className="relative">{aside}</div>
        </div>
      )}
      <div className={`relative ${aside && !compact ? 'lg:pl-[36%]' : ''}`}>{children}</div>
    </header>
  )
}

/**
 * Title (+ optional subtitle) of an inner page, then its main actions, in the shared banner. `footer` is a
 * row under them (the search page's search field).
 */
export default function PageHeader({ title, subtitle, children, footer, compact = false }) {
  const inRouter = useInRouterContext()
  return (
    <Banner compact={compact} aside={inRouter ? <PageBadge /> : null}>
      <h1 className={`leading-tight font-semibold tracking-tight ${compact ? 'text-[1.5rem] sm:text-[1.8rem]' : 'text-[1.75rem] sm:text-[2.4rem]'}`}>{title}</h1>
      {subtitle && (
        <p className={`max-w-2xl text-[0.95rem] leading-6 text-white/75 print:text-muted ${compact ? 'mt-0.5 hidden sm:block' : 'mt-2'}`}>{subtitle}</p>
      )}
      {children && <div className="mt-5 flex flex-wrap gap-2.5 print:hidden">{children}</div>}
      {footer && <div className="mt-6">{footer}</div>}
    </Banner>
  )
}
