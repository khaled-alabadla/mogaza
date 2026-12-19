import { useEffect, useState } from 'react'
import { copyText } from '../utils/clipboard'
import { RecordCardActions } from './ActionButtons'
import { CheckIcon, CopyIcon, MapIcon, PinIcon } from './Icons'
import NumberBadge from './NumberBadge'

/** «27 8713»: the building number, then the street number (only the ones there are). */
// eslint-disable-next-line react-refresh/only-export-components
export function numbersText({ building_number: building, street_number: street }) {
  return [building, street].filter(Boolean).join(' ')
}

/** Copies the building and street numbers together; a tick says it worked. */
function CopyNumbersButton({ location }) {
  const [state, setState] = useState('') // '' | 'copied' | 'failed'
  useEffect(() => {
    if (!state) return undefined
    const timer = setTimeout(() => setState(''), 1800)
    return () => clearTimeout(timer)
  }, [state])
  const text = numbersText(location)
  if (!text) return null
  const label = state === 'copied' ? 'تم النسخ' : state === 'failed' ? 'تعذر النسخ' : 'نسخ رقم المبنى والشارع'
  return (
    <button
      type="button"
      className={`icon-action ${state === 'copied' ? 'text-accent-600' : ''}`}
      aria-label={label}
      title={label}
      onClick={() => copyText(text).then(() => setState('copied'), () => setState('failed'))}
    >
      {state === 'copied' ? <CheckIcon className="h-[1.1rem] w-[1.1rem]" /> : <CopyIcon className="h-[1.1rem] w-[1.1rem]" />}
    </button>
  )
}

export default function LocationCard({ location, ...actions }) {
  return (
    <article
      className="card card-lift group relative flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
      aria-label={location.place_name}
    >
      {/* a brand edge that lights up on hover */}
      <span className="absolute inset-y-4 start-0 w-1 rounded-e-full bg-brand-600 opacity-0 transition-opacity group-hover:opacity-100" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <h3 className="text-lg leading-snug font-bold text-ink">{location.place_name}</h3>
          {location.neighborhood_name && (
            <span className="badge bg-brand-50 font-medium text-accent-700 ring-1 ring-brand-100">
              <MapIcon className="h-3.5 w-3.5" />
              <span className="sr-only">الحي: </span>
              {location.neighborhood_name}
            </span>
          )}
        </div>
        {location.description && (
          <p className="mt-1.5 flex items-start gap-1.5 text-[0.95rem] leading-7 text-muted">
            <PinIcon className="mt-1 h-4 w-4 shrink-0 text-accent-danger-600/80" />
            <span>{location.description}</span>
          </p>
        )}
      </div>
      {/* on a phone the actions go under the numbers when they don't fit beside them */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:flex-nowrap sm:gap-4">
        <div className="flex items-center gap-2">
          <NumberBadge label="رقم المبنى" value={location.building_number} />
          <NumberBadge label="رقم الشارع" value={location.street_number} />
          <CopyNumbersButton location={location} />
        </div>
        <div className="ms-auto sm:ms-0">
          <RecordCardActions record={location} {...actions} />
        </div>
      </div>
    </article>
  )
}
