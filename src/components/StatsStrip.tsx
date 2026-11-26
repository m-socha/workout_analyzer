import type { Stat } from '../view/stats'

export function StatsStrip({ stats }: { stats: Stat[] }) {
  return (
    <dl className="stats" aria-label="Summary">
      {stats.map((s) => (
        <div key={s.label} className="stats__item">
          <dt className="stats__label">{s.label}</dt>
          <dd className="stats__value">{s.value}</dd>
          <dd className="stats__sub">{s.sub}</dd>
        </div>
      ))}
    </dl>
  )
}
