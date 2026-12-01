import type { EquipmentSlice } from '../view/equipment'

interface Props {
  slices: EquipmentSlice[]
  total: number
  rangeLabel: string
  focus: string | null
  onFocus: (focus: string | null) => void
}

/** Light segments get dark text and vice versa; the first two colors are the light ones. */
const DARK_TEXT = new Set(['cable', 'machine'])

export function EquipmentPanel({ slices, total, rangeLabel, focus, onFocus }: Props) {
  const toggle = (key: string) => onFocus(key === focus ? null : key)
  const shown = slices.filter((s) => s.sets > 0)

  return (
    <section className="equipment" aria-labelledby="equipment-title">
      <div className="equipment__head">
        <h2 id="equipment-title" className="section-title">
          Equipment
        </h2>
        <span className="eyebrow">
          {rangeLabel} · {total} SETS
        </span>
      </div>

      {total === 0 ? (
        <p className="equipment__empty">No lifting in this range.</p>
      ) : (
        <>
          <div className="equipment__bar" role="group" aria-label="Highlight days by equipment">
            {shown.map((s) => (
              <button
                key={s.id}
                type="button"
                className={`equipment__segment${DARK_TEXT.has(s.id) ? ' equipment__segment--light' : ''}`}
                style={{ flexGrow: s.sets, background: s.color }}
                aria-pressed={s.key === focus}
                aria-label={`${s.name}: ${s.sets} sets, ${s.share.toFixed(1)}%`}
                title={`${s.name} · ${s.sets} sets · ${s.share.toFixed(1)}%`}
                onClick={() => toggle(s.key)}
              >
                {s.share >= 7 && (
                  <span className="equipment__label">
                    {s.name} <span className="equipment__pct">{s.share.toFixed(1)}%</span>
                  </span>
                )}
              </button>
            ))}
          </div>
          <ul className="equipment__legend">
            {slices.map((s) => (
              <li key={s.id}>
                <button type="button" className="legend__item legend__button" aria-pressed={s.key === focus} disabled={s.sets === 0} onClick={() => toggle(s.key)}>
                  <span className="legend__swatch" style={{ background: s.color }} />
                  {s.name}
                  <span className="legend__count">
                    {s.sets} · {s.share.toFixed(1)}%
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
