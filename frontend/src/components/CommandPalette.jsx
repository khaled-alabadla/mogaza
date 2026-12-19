import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { matchesTerms, normalizeArabic } from '../utils/arabic'
import { useTheme } from '../utils/theme'
import { ArrowLeftIcon, MoonIcon, SearchIcon, SunIcon, UserIcon } from './Icons'

// other words people use for a page
const ALSO = {
  '/': 'البداية ملخص اليوم home',
  '/search': 'مكان موقع مبنى شارع شوارع تقاطع',
  '/water': 'مياه مواعيد ماكروت آبار توزيع',
  '/map': 'خارطة مناطق',
  '/guide': 'شرح تعليمات فيديو',
  '/committees': 'حي ممثل أرقام',
  '/circulars': 'تعميم توجيهات',
  '/urgent': 'عاجل طارئ',
  '/pressing': 'مستعجل استعجال لصق',
  '/complaints/new': 'جديدة تسجيل',
  '/inquiries': 'استفسار سؤال',
  '/daily-report': 'إحصائيات أرقام',
  '/users': 'حسابات موظفين صلاحيات',
  '/audit-logs': 'سجلات تغييرات',
}

/**
 * «انتقال سريع» (Ctrl + K): type part of a page's name, Enter opens it. Only the pages the user may open;
 * whatever is typed can also be looked for in «البحث عن المواقع».
 */
export default function CommandPalette({ sections, signedIn, onClose }) {
  const navigate = useNavigate()
  const [dark, toggleTheme] = useTheme()
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)

  useEffect(() => {
    const previous = document.activeElement
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    inputRef.current?.focus()
    return () => {
      document.body.style.overflow = overflow
      if (previous?.isConnected) previous.focus?.()
    }
  }, [])

  const items = useMemo(() => {
    const links = sections.flatMap((s) => s.links)
    const all = links.map((l) => ({ id: l.to, label: l.label, icon: l.icon, hint: 'صفحة', words: ALSO[l.to], run: () => navigate(l.to) }))
    if (signedIn) all.push({ id: 'profile', label: 'الملف الشخصي', icon: UserIcon, hint: 'صفحة', words: 'كلمة المرور حسابي', run: () => navigate('/profile') })
    all.push({
      id: 'theme',
      label: dark ? 'الوضع النهاري' : 'الوضع الليلي',
      icon: dark ? SunIcon : MoonIcon,
      hint: 'إعداد',
      words: 'مظهر غامق فاتح ليلي نهاري',
      run: toggleTheme,
    })
    const terms = normalizeArabic(query).split(' ').filter(Boolean)
    const found = terms.length ? all.filter((i) => matchesTerms(normalizeArabic(`${i.label} ${i.words || ''}`), terms)) : all
    if (terms.length && links.some((l) => l.to === '/search')) {
      found.push({
        id: 'find',
        label: `ابحث عن «${query.trim()}» في المواقع`,
        icon: SearchIcon,
        hint: 'بحث',
        run: () => navigate(`/search?${new URLSearchParams({ q: query.trim() })}`),
      })
    }
    return found
  }, [sections, signedIn, dark, toggleTheme, query, navigate])
  const current = Math.min(active, items.length - 1)

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' })
  }, [current])

  function choose(item) {
    if (!item) return
    onClose()
    item.run()
  }

  function onKeyDown(e) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      if (items.length) setActive((current + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      choose(items[current])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      onClose()
    } else if (e.key === 'Tab') {
      e.preventDefault() // the arrows move in the list; the focus stays in the box
    }
  }

  return createPortal(
    <div className="modal-backdrop fixed inset-0 z-50 flex items-start justify-center bg-black/40 px-4 pt-[12vh] backdrop-blur-sm print:hidden">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="انتقال سريع"
        className="modal-panel relative flex max-h-[70vh] w-full max-w-xl flex-col overflow-hidden rounded-3xl bg-surface shadow-2xl ring-1 ring-black/5"
      >
        <div className="flex items-center gap-3 border-b border-line px-5">
          <SearchIcon className="h-5 w-5 shrink-0 text-muted" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={items.length ? `palette-${current}` : undefined}
            aria-label="إلى أين تريد الانتقال؟"
            placeholder="إلى أين تريد الانتقال؟"
            autoComplete="off"
            className="h-14 min-w-0 flex-1 bg-transparent text-lg text-ink placeholder:text-gray-500 focus:outline-none"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActive(0)
            }}
            onKeyDown={onKeyDown}
          />
          <kbd className="hidden rounded-md bg-canvas px-1.5 py-0.5 text-xs text-muted ring-1 ring-line sm:block">Esc</kbd>
        </div>
        <ul ref={listRef} id="palette-list" role="listbox" aria-label="النتائج" className="flex-1 overflow-y-auto p-2">
          {items.map((item, i) => {
            const on = i === current
            const Icon = item.icon
            return (
              <li
                key={item.id}
                id={`palette-${i}`}
                role="option"
                aria-selected={on}
                onMouseMove={() => !on && setActive(i)}
                onClick={() => choose(item)}
                className={`flex cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 ${on ? 'bg-brand-50 text-accent-800' : 'text-ink'}`}
              >
                <Icon className={`h-5 w-5 shrink-0 ${on ? 'text-accent-600' : 'text-muted'}`} />
                <span className="min-w-0 flex-1 truncate font-semibold">{item.label}</span>
                {on ? <ArrowLeftIcon className="h-4 w-4 shrink-0 text-accent-600" /> : <span className="shrink-0 text-xs text-muted">{item.hint}</span>}
              </li>
            )
          })}
          {!items.length && <li className="px-3 py-8 text-center text-sm text-muted">لا توجد نتائج مطابقة</li>}
        </ul>
      </div>
    </div>,
    document.body,
  )
}
