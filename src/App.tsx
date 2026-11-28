import { useEffect, useMemo, useState } from 'react'
import { DayPanel } from './components/DayPanel'
import { Heatmap } from './components/Heatmap'
import { IssuesStrip } from './components/IssuesStrip'
import { Legend } from './components/Legend'
import { LookupPanel } from './components/LookupPanel'
import { MovementTable } from './components/MovementTable'
import { Segmented } from './components/Segmented'
import { StatsStrip } from './components/StatsStrip'
import { SyncStatus } from './components/SyncStatus'
import { localToday } from './data/dates'
import { buildModel } from './data/model'
import { SHEET_EDIT_URL } from './data/source'
import { useWorkouts } from './data/useWorkouts'
import { buildCalendar, hasMovement } from './view/calendar'
import { buildDayDetail } from './view/day'
import { locationColors } from './view/colors'
import { buildLegend, legendFocusKeys, matchesFocus, sessionsBetween } from './view/legend'
import { buildMovementDetail, buildMovementRows, filterRows } from './view/movements'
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
const RANGE_SHORT: Record<RangeId, string> = { '30d': '30D', '90d': '90D', year: 'YTD' }

/** Drawn as an empty grid while the first load is in flight. */
const EMPTY_MODEL = buildModel([])

export default function App() {
  const { model, fetchedAt, loading, error, reload } = useWorkouts()
  const [view, setView] = useViewState()
  const today = localToday()
  const year = Number(today.slice(0, 4))
  const start = rangeStart(view.range, today)
  const movement = view.movement && model?.movements.has(view.movement) ? view.movement : null

  const derived = useMemo(() => {
    const m = model ?? EMPTY_MODEL
    const locColors = locationColors(m)
    const inRange = sessionsBetween(m, start, today)
    return {
      model: m,
      locColors,
      legend: buildLegend(inRange, view.colorBy, locColors),
      stats: buildStats(m, inRange, start, today),
      rows: buildMovementRows(m, inRange, today),
      inRange,
    }
  }, [model, today, start, view.colorBy])

  // A legend entry only counts while the current legend offers it.
  const focus = view.focus && legendFocusKeys(derived.legend).has(view.focus) ? view.focus : null
  const calendar = useMemo(() => {
    const highlight = movement ? hasMovement(movement) : focus ? matchesFocus(focus) : null
    return buildCalendar({ model: derived.model, year, today, colorBy: view.colorBy, rangeStart: start, highlight, locColors: derived.locColors })
  }, [derived, year, today, view.colorBy, start, movement, focus])

  const [query, setQuery] = useState('')
  const rows = useMemo(() => filterRows(derived.rows, query), [derived, query])
  const detail = useMemo(() => (model && movement ? buildMovementDetail(model, movement, start, today) : null), [model, movement, start, today])

  const dayDetail = useMemo(() => (model && view.day ? buildDayDetail(model, view.day) : null), [model, view.day])

  // Esc clears any highlight, unless it's clearing the search box or closing the day panel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target instanceof Element && e.target.closest('dialog'))) return
      if (!(e.target instanceof HTMLInputElement && e.target.value)) setView({ movement: null, focus: null })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setView])

  const firstLoad = !model

  return (
    <main className={`page${firstLoad ? ' page--loading' : ''}`}>
      <header className="masthead">
        <div className="masthead__titles">
          <span className="eyebrow">WKT / {year} / SEASON LOG</span>
          <h1 className="title">Training telemetry</h1>
        </div>
        <SyncStatus loading={loading} error={error} fetchedAt={fetchedAt} onReload={reload} />
      </header>

      {firstLoad && error && (
        <div className="notice notice--error" role="alert">
          <span>Couldn't load the sheet: {error}</span>
          <button type="button" className="ghost-button" onClick={reload}>
            TRY AGAIN
          </button>
        </div>
      )}
      {model && <IssuesStrip issues={model.issues} sheetUrl={SHEET_EDIT_URL} />}

      <StatsStrip stats={model ? derived.stats : derived.stats.map((s) => ({ ...s, value: '—', sub: ' ' }))} />

      <div className="controls">
        <Segmented label="COLOR" options={COLOR_OPTIONS} value={view.colorBy} onChange={(colorBy) => setView({ colorBy, focus: null })} />
        <Segmented label="RANGE" options={RANGE_OPTIONS} value={view.range} onChange={(range) => setView({ range })} />
      </div>

      <section className="calendar" aria-label="Calendar" aria-busy={firstLoad}>
        <Heatmap
          key={firstLoad ? 'empty' : 'loaded'}
          calendar={calendar}
          summary={`${derived.inRange.length} sessions in range`}
          today={today}
          onOpen={(day) => setView({ day })}
        />
        {model && <Legend groups={derived.legend} focus={focus} onFocus={(f) => setView({ focus: f, movement: null })} />}
      </section>

      {model && (
        <div className="lower">
          <MovementTable
            rows={rows}
            selected={movement}
            rangeLabel={RANGE_LABELS[view.range]}
            emptyMessage={query ? `Nothing matches “${query}” in this range.` : 'No movements logged in this range.'}
            onSelect={(id) => setView({ movement: id, focus: null })}
          />
          <LookupPanel
            query={query}
            onQuery={setQuery}
            onSubmit={() => rows[0] && setView({ movement: rows[0].id, focus: null })}
            detail={detail}
            rangeLabel={RANGE_SHORT[view.range]}
            onClear={() => setView({ movement: null })}
          />
        </div>
      )}

      {dayDetail && (
        <DayPanel
          detail={dayDetail}
          isFuture={dayDetail.date > today}
          onClose={() => setView({ day: null })}
          onGo={(day) => setView({ day })}
          onPickMovement={(id) => setView({ movement: id, focus: null, day: null })}
        />
      )}

      <footer className="footer">
        <span>
          {model ? `${model.sessions.length} SESSIONS · ${model.movements.size} MOVEMENTS LOGGED` : 'WAITING FOR DATA'}
        </span>
        <a href={SHEET_EDIT_URL}>OPEN THE SHEET ↗</a>
      </footer>
    </main>
  )
}
