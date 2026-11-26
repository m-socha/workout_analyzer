import type { LegendGroup } from '../view/legend'

export function Legend({ groups }: { groups: LegendGroup[] }) {
  return (
    <div className="legend">
      {groups.map((g) => (
        <div key={g.title} className="legend__group">
          <span className="legend__title">
            {g.title}
            {g.nested && <span className="legend__arrow"> ›</span>}
          </span>
          <ul className="legend__items">
            {g.items.map((item) => (
              <li key={item.id} className="legend__item">
                <span className="legend__swatch" style={{ background: item.color }} />
                {item.name}
                <span className="legend__count">{item.count}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}
