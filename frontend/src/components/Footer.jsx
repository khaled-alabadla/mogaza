import logo from '../assets/logo-88.webp'
import { useCredits } from './Credits'
import { useText } from '../context/ContentContext'

/** One quiet line at the end of the page: the department, the people behind the system, the rights. */
export default function Footer() {
  const credits = useCredits()
  const brandName = useText('brand.name')
  const brandOrg = useText('brand.org')
  const rights = useText('footer.rights')

  return (
    <footer className="mt-auto border-t border-line text-xs text-muted print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-8 gap-y-3 px-4 py-5 lg:px-8">
        <p className="flex items-center gap-2.5">
          <span className="rounded-md bg-white p-1 ring-1 ring-line">
            <img src={logo} alt="" className="h-6 w-auto" width="13" height="24" decoding="async" />
          </span>
          <span>
            <span className="font-bold text-ink">{brandName}</span> · {brandOrg}
          </span>
        </p>
        <ul aria-label="فريق العمل" className="flex flex-wrap gap-x-5 gap-y-1">
          {credits.map((c) => (
            <li key={c.name} title={c.role} className="font-semibold text-ink">
              <span className="sr-only">{c.role}: </span>
              {c.name}
            </li>
          ))}
        </ul>
        <p>
          © <span className="num">{new Date().getFullYear()}</span> {rights}
        </p>
      </div>
    </footer>
  )
}
