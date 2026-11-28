import type { CSSProperties } from 'react'
import type { LegendGroup } from '../view/legend'

interface Props {
  groups: LegendGroup[]
  focus: string | null
  /** Called with the clicked key, or `null` when the selected one is clicked again. */
  onFocus: (focus: string | null) => void
}

export function Legend({ groups, focus, onFocus }: Props) {
  const toggle = (key: string) => onFocus(key === focus ? null : key)
  return (
    <div className="legend" role="group" aria-label="Highlight on calendar">
      {groups.map((g) => (
        <div key={g.title} className="legend__group">
          {g.focus ? (
            <button type="button" className="legend__title legend__button" aria-pressed={g.focus === focus} onClick={() => toggle(g.focus!)}>
              {g.title}
              {g.nested && <span className="legend__arrow"> ›</span>}
            </button>
          ) : (
            <span className="legend__title">{g.title}</span>
          )}
          <ul className="legend__items">
            {g.items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="legend__item legend__button"
                  aria-pressed={item.id === focus}
                  onClick={() => toggle(item.id)}
                  style={{ '--swatch': item.color } as CSSProperties}
                >
                  <span className="legend__swatch" />
                  {item.name}
                  <span className="legend__count">{item.count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
