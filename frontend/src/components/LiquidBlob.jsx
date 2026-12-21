// Two shapes with the same commands: the SMIL animation morphs the light panel's edge between them (a slow liquid wave).
const BLOB_A = 'M 12 3 H 70 C 92 3 78 30 90 48 C 102 68 80 80 82 97 H 12 Q 3 97 3 88 V 12 Q 3 3 12 3 Z'
const BLOB_B = 'M 12 3 H 76 C 84 3 96 22 84 46 C 74 70 98 82 86 97 H 12 Q 3 97 3 88 V 12 Q 3 3 12 3 Z'

/**
 * The light, liquid panel of the login page (and of every page's banner): its edge keeps flowing slowly.
 * Fills its (relatively positioned) parent; stays still for those who asked for less motion.
 */
export default function LiquidBlob({ className = '' }) {
  const still = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  return (
    <svg className={`liquid-in absolute inset-0 h-full w-full ${className}`} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path d={BLOB_A} fill="var(--color-surface)">
        {!still && (
          <animate
            attributeName="d"
            dur="11s"
            repeatCount="indefinite"
            calcMode="spline"
            keyTimes="0;0.5;1"
            keySplines="0.45 0 0.55 1;0.45 0 0.55 1"
            values={`${BLOB_A};${BLOB_B};${BLOB_A}`}
          />
        )}
      </path>
    </svg>
  )
}
