import type { MovementRow } from '../view/movements'

interface Props {
  rows: MovementRow[]
  selected: string | null
  rangeLabel: string
  emptyMessage: string
  onSelect: (id: string | null) => void
}

export function MovementTable({ rows, selected, rangeLabel, emptyMessage, onSelect }: Props) {
  return (
    <section className="movements" aria-labelledby="movements-title">
      <div className="movements__head">
        <h2 id="movements-title" className="section-title">
          Movement frequency
        </h2>
        <span className="eyebrow">{rangeLabel}</span>
      </div>
      <div className="movements__columns" aria-hidden="true">
        <span />
        <span>MOVEMENT</span>
        <span>SHARE</span>
        <span className="num">COUNT</span>
        <span className="num">LAST</span>
      </div>
      <div className="movements__list">
        {rows.length === 0 && <p className="movements__empty">{emptyMessage}</p>}
        {rows.map((r) => (
          <button
            key={r.id}
            type="button"
            className="movements__row"
            aria-pressed={r.id === selected}
            onClick={() => onSelect(r.id === selected ? null : r.id)}
          >
            <span className="movements__rank">{String(r.rank).padStart(2, '0')}</span>
            <span className="movements__name">
              <span className={r.neutral ? 'dot dot--hollow' : 'dot'} style={{ background: r.color }} />
              <span className="movements__label">{r.name}</span>
            </span>
            <span className="movements__bar">
              <span style={{ width: `${r.share}%`, background: r.color }} />
            </span>
            <span className="num movements__count">{r.count}</span>
            <span className="num movements__last">{r.lastAgo}</span>
          </button>
        ))}
      </div>
    </section>
  )
}
