import { useCallback, useEffect, useRef, useState } from 'react'
import { homeApi } from '../services/api'
import useLiveRefresh from './useLiveRefresh'

const FRESH_FOR = 15 * 1000 // moving quickly between pages doesn't ask the server each time
const EVERY = 2 * 60 * 1000

/** What waits on the pages of the menu ({ '/urgent': 6, … }), from the home page's figures. */
export default function useNavCounts(enabled, pathname) {
  const [counts, setCounts] = useState({})
  const loadedAt = useRef(0)

  const load = useCallback(async () => {
    if (!enabled || Date.now() - loadedAt.current < FRESH_FOR) return
    loadedAt.current = Date.now()
    try {
      const data = await homeApi.get()
      const next = {}
      if (data?.urgent) next['/urgent'] = data.urgent.open || 0
      if (data?.complaints) next['/complaints'] = data.complaints.pending || 0
      if (data?.inquiries) next['/inquiries'] = data.inquiries.pending || 0
      setCounts(next)
    } catch {
      /* the menu works without its counts */
    }
  }, [enabled])

  useEffect(() => {
    load()
  }, [load, pathname])
  useLiveRefresh(load, { every: EVERY, enabled })

  return enabled ? counts : {}
}
