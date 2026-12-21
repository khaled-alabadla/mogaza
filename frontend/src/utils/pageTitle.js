import { useEffect } from 'react'

export const SITE_TITLE = 'قسم المعلومات والشكاوي - بلدية غزة'

/** The browser tab's title: «الشكاوى · قسم المعلومات والشكاوي - بلدية غزة» (the site's name alone without a page title). */
export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${SITE_TITLE}` : SITE_TITLE
  }, [title])
}
