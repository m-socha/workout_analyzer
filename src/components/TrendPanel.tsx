import { useState } from 'react'
import type { Trend, TrendMonth, TrendUnit } from '../view/trend'
import { Segmented } from './Segmented'

interface Props {
  trend: Trend
  /** Split by the calendar's color mode, or by equipment. */
  split: 'color' | 'equipment'
  unit: TrendUnit
  /** Name of the calendar's color mode, shown as the first split option. */
  colorModeLabel: string
  onSplit: (split: 'color' | 'equipment') => void
  onUnit: (unit: TrendUnit) => void
  rangeLabel: string
  /** Months in the selected range stay bright; the rest dim. */
  inRange: (key: string) => boolean
  selectedMonth: string | null
  onMonth: (key: string) => void
  /** Series id to emphasize (an equipment highlight), dimming the others. */
  emphasis: string | null
  /** Monthly counts for the highlighted movement, if any. */
  movement: { name: string; counts: number[] } | null
}

function fmt(v: number, unit: TrendUnit): string {
  return unit === 'share' ? `${v.toFixed(1)}%` : String(v)
}

function monthSummary(m: TrendMonth, trend: Trend, unit: TrendUnit): string {
  const parts = trend.series.map((s, i) => (m.counts[i] ? `${s.name} ${fmt(m.values[i], unit)}` : null)).filter(Boolean)
  return `${m.label}: ${m.sessions} sessions${parts.length ? ', ' + parts.join(', ') : ''}`
}

export function TrendPanel(props: Props) {
  const { trend, split, unit, colorModeLabel, onSplit, onUnit, rangeLabel, inRange, selectedMonth, onMonth, emphasis, movement } = props
  const [view, setView] = useState<'chart' | 'table'>('chart')
  const [hover, setHover] = useState<number | null>(null)
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * trend.max)
  const used = trend.series.filter((_, i) => trend.months.some((m) => m.counts[i] > 0))
  const movementMax = movement ? Math.max(1, ...movement.counts) : 1
  const unitLabel = unit === 'share' ? `% OF ${trend.measure.toUpperCase()}` : trend.measure.toUpperCase()

  return (
    <section className="trend" aria-labelledby="trend-title">
      <div className="trend__head">
        <div className="trend__titles">
          <h2 id="trend-title" className="section-title">
            Trends
          </h2>
          <span className="eyebrow">
            {rangeLabel} · {unitLabel} PER MONTH
          </span>
        </div>
        <div className="trend__controls">
          <Segmented
            label="SPLIT"
            options={[
              { value: 'color' as const, label: colorModeLabel },
              { value: 'equipment' as const, label: 'Equipment' },
            ]}
            value={split}
            onChange={onSplit}
          />
          <Segmented
            label="UNIT"
            options={[
              { value: 'count' as const, label: 'Count' },
              { value: 'share' as const, label: 'Share' },
            ]}
            value={unit}
            onChange={onUnit}
          />
          <Segmented
            label="VIEW"
            options={[
              { value: 'chart' as const, label: 'Chart' },
              { value: 'table' as const, label: 'Table' },
            ]}
            value={view}
            onChange={setView}
          />
        </div>
      </div>

      {view === 'chart' ? (
        <>
          <div className="trend__chart" onMouseLeave={() => setHover(null)}>
            <div className="trend__axis" aria-hidden="true">
              {[...ticks].reverse().map((t) => (
                <span key={t}>{unit === 'share' ? `${t}%` : t}</span>
              ))}
            </div>
            <div className="trend__plot">
              <div className="trend__grid" aria-hidden="true">
                {ticks.map((t) => (
                  <span key={t} style={{ bottom: `${(t / trend.max) * 100}%` }} />
                ))}
              </div>
              {trend.months.map((m, mi) => (
                <button
                  key={m.key}
                  type="button"
                  className={`trend__month${inRange(m.key) ? '' : ' trend__month--out'}${m.key === selectedMonth ? ' trend__month--selected' : ''}`}
                  disabled={m.future}
                  aria-label={`${monthSummary(m, trend, unit)}. Select ${m.label} as the range.`}
                  onMouseEnter={() => setHover(mi)}
                  onFocus={() => setHover(mi)}
                  onBlur={() => setHover(null)}
                  onClick={() => onMonth(m.key)}
                >
                  <span className="trend__stack">
                    {trend.series.map((s, i) =>
                      m.values[i] > 0 ? (
                        <span
                          key={s.id}
                          className={`trend__seg${emphasis && emphasis !== s.id ? ' trend__seg--dim' : ''}`}
                          // Each segment gives up 2px for the gap above it, so a full column ends at the axis top.
                          style={{ height: `max(1px, calc(${(m.values[i] / trend.max) * 100}% - 2px))`, background: s.color }}
                        />
                      ) : null,
                    )}
                  </span>
                  {hover === mi && !m.future && (
                    <span className={`trend__tip${mi > 8 ? ' trend__tip--left' : ''}`} aria-hidden="true">
                      <span className="trend__tip-head">
                        {m.label} · {m.sessions} sessions
                      </span>
                      {trend.series.map((s, i) =>
                        m.counts[i] ? (
                          <span key={s.id} className="trend__tip-row">
                            <span className="trend__tip-key" style={{ background: s.color }} />
                            <strong>{fmt(m.values[i], unit)}</strong> {s.name}
                          </span>
                        ) : null,
                      )}
                      {unit === 'count' && m.total > 0 && <span className="trend__tip-total">{m.total} total</span>}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <span aria-hidden="true" />
            <div className="trend__labels" aria-hidden="true">
              {trend.months.map((m) => (
                <span key={m.key} className={m.key === selectedMonth ? 'trend__label--selected' : ''}>
                  {m.label}
                  <span className="trend__n">{m.future ? '' : `n ${m.sessions}`}</span>
                </span>
              ))}
            </div>
            {movement && (
              <>
                <span aria-hidden="true" />
                <span className="trend__mtitle">
                  <strong>{movement.name}</strong> · sessions per month
                </span>
                <span aria-hidden="true" />
                <div className="trend__movement" aria-label={`${movement.name}: sessions per month`}>
                  {movement.counts.map((c, i) => (
                    <span key={i} className="trend__mcell" title={`${trend.months[i].label}: ${c}`}>
                      <span className="trend__mbar" style={{ height: `${(c / movementMax) * 100}%` }} />
                      {c > 0 && c === movementMax && <span className="trend__mval">{c}</span>}
                    </span>
                  ))}
                </div>
              </>
            )}
          </div>
          <ul className="trend__legend">
            {used.map((s) => (
              <li key={s.id}>
                <span className="legend__swatch" style={{ background: s.color }} />
                {s.name}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="trend__table-wrap">
          <table className="trend__table">
            <thead>
              <tr>
                <th scope="col">Month</th>
                <th scope="col">Sessions</th>
                {used.map((s) => (
                  <th key={s.id} scope="col">
                    {s.name}
                  </th>
                ))}
                {movement && <th scope="col">{movement.name}</th>}
              </tr>
            </thead>
            <tbody>
              {trend.months
                .filter((m) => !m.future)
                .map((m) => (
                  <tr key={m.key}>
                    <th scope="row">{m.label}</th>
                    <td>{m.sessions}</td>
                    {used.map((s) => {
                      const i = trend.series.indexOf(s)
                      return <td key={s.id}>{fmt(m.values[i], unit)}</td>
                    })}
                    {movement && <td>{movement.counts[trend.months.indexOf(m)]}</td>}
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
