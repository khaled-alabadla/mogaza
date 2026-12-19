/**
 * A record card's title. Clicking anywhere on the card opens its details (the button covers the card;
 * what can be clicked on its own sits above it with `relative z-10`).
 */
export default function RowTitle({ children, onOpen }) {
  return (
    <h3 className="min-w-0 text-[1.05rem] leading-snug font-bold text-ink">
      <button type="button" onClick={onOpen} title="عرض التفاصيل" className="cursor-pointer text-start after:absolute after:inset-0 after:rounded-3xl">
        {children}
      </button>
    </h3>
  )
}
