import { useMemo } from 'react'
import { Heatmap } from './components/Heatmap'
import { Legend } from './components/Legend'
import { MovementTable } from './components/MovementTable'
import { Segmented } from './components/Segmented'
import { StatsStrip } from './components/StatsStrip'
import { localToday } from './data/dates'
import { useWorkouts } from './data/useWorkouts'
import { buildCalendar } from './view/calendar'
import { locationColors } from './view/colors'
import { buildLegend, sessionsBetween } from './view/legend'
import { buildMovementRows } from './view/movements'
import { buildStats } from './view/stats'
import { rangeStart, useViewState, type ColorBy, type RangeId } from './view/state'

const COLOR_OPTIONS: { value: ColorBy; label: string }[] = [
  { value: 'category', label: 'Category' },
  { value: 'activity', label: 'Activity' },
  { value: 'location', label: 'Location' },
]

const RANGE_OPTIONS: { value: RangeId; label: string }[] = [
  { value: '30d', label: '30D' },
  { value: '90d', label: '90D' },
  { value: 'year', label: 'YTD' },
]

const RANGE_LABELS: Record<RangeId, string> = { '30d': 'LAST 30 DAYS', '90d': 'LAST 90 DAYS', year: 'YEAR TO DATE' }

export default function App() {
  const { model, loading, error } = useWorkouts()
  const [view, setView] = useViewState()
  const today = localToday()
  const year = Number(today.slice(0, 4))
  const start = rangeStart(view.range, today)
  const movement = view.movement && model?.movements.has(view.movement) ? view.movement : null

  const derived = useMemo(() => {
    if (!model) return null
    const locColors = locationColors(model)
    const inRange = sessionsBetween(model, start, today)
    return {
      calendar: buildCalendar({ model, year, today, colorBy: view.colorBy, rangeStart: start, movement, locColors }),
      legend: buildLegend(inRange, view.colorBy, locColors),
      stats: buildStats(model, inRange, start, today),
      rows: buildMovementRows(model, inRange, today),
      inRange,
    }
  }, [model, year, today, start, view.colorBy, movement])

  return (
    <main className="page">
      <header className="masthead">
        <div className="masthead__titles">
          <span className="eyebrow">WKT / {year} / SEASON LOG</span>
          <h1 className="title">Training telemetry</h1>
        </div>
      </header>

      {error && !model && <p className="notice">Couldn't load the sheet: {error}</p>}
      {loading && !model && <p className="notice">Loading…</p>}

      {derived && (
        <>
          <StatsStrip stats={derived.stats} />
          <div className="controls">
            <Segmented label="COLOR" options={COLOR_OPTIONS} value={view.colorBy} onChange={(colorBy) => setView({ colorBy })} />
            <Segmented label="RANGE" options={RANGE_OPTIONS} value={view.range} onChange={(range) => setView({ range })} />
          </div>
          <section className="calendar" aria-label="Calendar">
            <Heatmap calendar={derived.calendar} summary={`${derived.inRange.length} sessions in range`} />
            <Legend groups={derived.legend} />
          </section>
          <div className="lower">
            <MovementTable
              rows={derived.rows}
              selected={movement}
              rangeLabel={RANGE_LABELS[view.range]}
              emptyMessage="No movements logged in this range."
              onSelect={(id) => setView({ movement: id })}
            />
          </div>
        </>
      )}
    </main>
  )
}
