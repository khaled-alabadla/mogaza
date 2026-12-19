/** Title (+ optional subtitle) of an inner page, with its main actions on the other side. */
export default function PageHeader({ title, subtitle, children }) {
  return (
    <header className="mb-7">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight text-ink sm:text-4xl">{title}</h1>
          {subtitle && <p className="mt-2 max-w-2xl text-[0.95rem] leading-6 text-muted">{subtitle}</p>}
        </div>
        {children && <div className="flex flex-wrap gap-2 print:hidden">{children}</div>}
      </div>
    </header>
  )
}
