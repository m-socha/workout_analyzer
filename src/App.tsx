import { Fragment, useEffect, useMemo, useState } from 'react'
import { DayPanel } from './components/DayPanel'
import { EquipmentPanel } from './components/EquipmentPanel'
import { Heatmap } from './components/Heatmap'
import { IssuesStrip } from './components/IssuesStrip'
import { Legend } from './components/Legend'
import { LookupPanel } from './components/LookupPanel'
import { MovementTable } from './components/MovementTable'
import { Segmented } from './components/Segmented'
import { StatsStrip } from './components/StatsStrip'
import { SyncStatus } from './components/SyncStatus'
import { TrendPanel } from './components/TrendPanel'
import { EQUIPMENT } from './data/catalog'
import { localToday } from './data/dates'
import type { Session } from './data/model'
import { buildModel } from './data/model'
import { SHEET_EDIT_URL } from './data/source'
import { useWorkouts } from './data/useWorkouts'
import { buildCalendar, hasMovement } from './view/calendar'
import { buildDayDetail } from './view/day'
import { buildEquipmentMix } from './view/equipment'
import { buildTrend, movementByMonth, type TrendUnit } from './view/trend'
import { locationColors } from './view/colors'
import { buildLegend, legendFocusKeys, matchesFocus, sessionsBetween } from './view/legend'
import { buildMovementDetail, buildMovementRows, filterRows } from './view/movements'
import { buildStats } from './view/stats'
import { isMonthRange, rangeBounds, rangeLabels, useViewState, yearAnchor, type ColorBy, type PresetRange } from './view/state'

const COLOR_OPTIONS: { value: ColorBy; label: string }[] = [
  { value: 'category', label: 'Category' },
  { value: 'activity', label: 'Activity' },
  { value: 'location', label: 'Location' },
]

function rangeOptions(pastYear: boolean): { value: PresetRange; label: string }[] {
  return [
    { value: '30d', label: '30D' },
    { value: '90d', label: '90D' },
    { value: 'year', label: pastYear ? 'Year' : 'YTD' },
  ]
}


/** Drawn as an empty grid while the first load is in flight. */
const EMPTY_MODEL = buildModel([])

export default function App() {
  const { model, fetchedAt, loading, error, reload } = useWorkouts()
  const [view, setView] = useViewState()
  const today = localToday()
  const currentYear = Number(today.slice(0, 4))
  // Every year from the first logged session up to now.
  const firstYear = model?.sessions.length ? Math.min(currentYear, Number(model.sessions[0].date.slice(0, 4))) : currentYear
  const year = view.year !== null && view.year >= firstYear && view.year <= currentYear ? view.year : currentYear
  const pastYear = year !== currentYear
  // In a past year, ranges end on Dec 31 instead of today.
  const anchor = yearAnchor(year, today)
  // A month from another year, or one that hasn't started yet, falls back to the whole year.
  const range = isMonthRange(view.range) && (!view.range.startsWith(`${year}-`) || `${view.range}-01` > today) ? 'year' : view.range
  const { start, end } = rangeBounds(range, anchor)
  const labels = rangeLabels(range, pastYear ? year : undefined)
  const goToYear = (y: number) => setView({ year: y === currentYear ? null : y, range: isMonthRange(view.range) ? 'year' : view.range, day: null })
  const movement = view.movement && model?.movements.has(view.movement) ? view.movement : null

  const base = useMemo(() => {
    const m = model ?? EMPTY_MODEL
    const locColors = locationColors(m)
    const inRange = sessionsBetween(m, start, end)
    // The legend is never filtered, so another entry can always be picked.
    return { model: m, locColors, inRange, legend: buildLegend(inRange, view.colorBy, locColors) }
  }, [model, start, end, view.colorBy])

  // A filter only counts while the legend offers it; the equipment highlight while it's a real type.
  const filterKeys = legendFocusKeys(base.legend)
  const filter = view.filter && filterKeys.has(view.filter) ? view.filter : null
  const equipment = view.equipment && EQUIPMENT.some((e) => e.id === view.equipment) ? view.equipment : null
  const filterName = filter
    ? (base.legend.flatMap((g) => g.items).find((i) => i.id === filter)?.name ?? base.legend.find((g) => g.focus === filter)?.title ?? '')
    : null

  const derived = useMemo(() => {
    const within = filter ? matchesFocus(filter) : null
    const sessions = within ? base.inRange.filter(within) : base.inRange
    return {
      ...base,
      within,
      sessions,
      stats: buildStats(sessions, start, end, filterName ?? undefined),
      equipment: buildEquipmentMix(sessions),
      rows: buildMovementRows(base.model, sessions, end, today),
    }
  }, [base, filter, filterName, start, end, today])

  // Days are highlighted when they match everything selected: filter, movement, equipment.
  const calendar = useMemo(() => {
    const preds = [derived.within, movement ? hasMovement(movement) : null, equipment ? matchesFocus(`equipment:${equipment}`) : null].filter(
      (p): p is (s: Session) => boolean => p !== null,
    )
    const highlight = preds.length ? (s: Session) => preds.every((p) => p(s)) : null
    return buildCalendar({ model: derived.model, year, today, colorBy: view.colorBy, rangeStart: start, rangeEnd: end, highlight, locColors: derived.locColors })
  }, [derived, year, today, view.colorBy, start, end, movement, equipment])

  const [query, setQuery] = useState('')
  const rows = useMemo(() => filterRows(derived.rows, query), [derived, query])
  const detail = useMemo(
    () => (model && movement ? buildMovementDetail(model, movement, start, end, today, derived.within ?? undefined) : null),
    [model, movement, start, end, today, derived.within],
  )
  const sectionLabel = filterName ? `${labels.long} · ${filterName.toUpperCase()}` : labels.long

  // Trends cover the whole year (the range only dims months), within the filter.
  const [trendSplit, setTrendSplit] = useState<'color' | 'equipment'>('color')
  const [trendUnit, setTrendUnit] = useState<TrendUnit>('count')
  const trend = useMemo(() => {
    const yearSessions = derived.model.sessions.filter((s) => (derived.within ? derived.within(s) : true))
    return {
      chart: buildTrend(yearSessions, year, today, trendSplit === 'equipment' ? 'equipment' : view.colorBy, trendUnit, derived.locColors),
      movement: movement ? movementByMonth(yearSessions, year, movement) : null,
    }
  }, [derived, year, today, trendSplit, trendUnit, view.colorBy, movement])

  const dayDetail = useMemo(() => (model && view.day ? buildDayDetail(model, view.day) : null), [model, view.day])

  // Esc clears any highlight, unless it's clearing the search box or closing the day panel.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target instanceof Element && e.target.closest('dialog'))) return
      if (!(e.target instanceof HTMLInputElement && e.target.value)) setView({ movement: null, equipment: null, filter: null })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setView])

  const firstLoad = !model

  return (
    <main className={`page${firstLoad ? ' page--loading' : ''}`}>
      <header className="masthead">
        <div className="masthead__titles">
          <span className="eyebrow masthead__eyebrow">
            WKT /
            <span className="year-switch" role="group" aria-label="Year">
              <button type="button" className="year-switch__step" aria-label="Previous year" disabled={year <= firstYear} onClick={() => goToYear(year - 1)}>
                ‹
              </button>
              <span className="year-switch__year" aria-live="polite">
                {year}
              </span>
              <button type="button" className="year-switch__step" aria-label="Next year" disabled={year >= currentYear} onClick={() => goToYear(year + 1)}>
                ›
              </button>
            </span>
            / SEASON LOG
          </span>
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

      {/*
        Rebuilt from scratch when the year changes. Swapping a whole year's
        keyed lists in place crashed React (removeChild on a node it had
        mis-tracked) when the page had first drawn from the cached snapshot.
      */}
      <Fragment key={year}>
      <StatsStrip stats={model ? derived.stats : derived.stats.map((s) => ({ ...s, value: '—', sub: ' ' }))} />

      <div className="controls">
        <Segmented label="COLOR" options={COLOR_OPTIONS} value={view.colorBy} onChange={(colorBy) => setView({ colorBy, filter: null })} />
        <Segmented label="RANGE" options={rangeOptions(pastYear)} value={isMonthRange(range) ? null : range} onChange={(r) => setView({ range: r })} />
        {filterName && (
          <button type="button" className="filter-chip" onClick={() => setView({ filter: null })} aria-label={`Clear filter: ${filterName}`}>
            <span className="filter-chip__label">FILTER</span>
            {filterName}
            <span aria-hidden="true">×</span>
          </button>
        )}
      </div>

      <section className="calendar" aria-label="Calendar" aria-busy={firstLoad}>
        <Heatmap
          key={firstLoad ? 'empty' : 'loaded'}
          calendar={calendar}
          summary={`${derived.sessions.length} sessions${filterName ? ` (${filterName})` : ''} in range`}
          today={today}
          selectedMonth={isMonthRange(range) ? range : null}
          onMonth={(key) => setView({ range: key === range ? 'year' : key })}
          onOpen={(day) => setView({ day })}
        />
        {model && <Legend groups={derived.legend} focus={filter} onFocus={(f) => setView({ filter: f })} />}
      </section>

      {model && (
        <EquipmentPanel
          slices={derived.equipment.slices}
          total={derived.equipment.total}
          rangeLabel={sectionLabel}
          focus={equipment ? `equipment:${equipment}` : null}
          onFocus={(f) => setView({ equipment: f ? f.slice('equipment:'.length) : null, movement: null })}
        />
      )}

      {model && (
        <TrendPanel
          trend={trend.chart}
          split={trendSplit}
          unit={trendUnit}
          colorModeLabel={COLOR_OPTIONS.find((o) => o.value === view.colorBy)!.label}
          onSplit={setTrendSplit}
          onUnit={setTrendUnit}
          rangeLabel={filterName ? `${year} · ${filterName.toUpperCase()}` : String(year)}
          inRange={(key) => `${key}-31` >= start && `${key}-01` <= end}
          selectedMonth={isMonthRange(range) ? range : null}
          onMonth={(key) => setView({ range: key === range ? 'year' : key })}
          emphasis={trendSplit === 'equipment' ? equipment : null}
          movement={movement && trend.movement ? { name: model.movements.get(movement)!.name, counts: trend.movement } : null}
        />
      )}

      {model && (
        <div className="lower">
          <MovementTable
            rows={rows}
            selected={movement}
            rangeLabel={sectionLabel}
            emptyMessage={query ? `Nothing matches “${query}” in this range.` : 'No movements logged in this range.'}
            onSelect={(id) => setView({ movement: id, equipment: null })}
          />
          <LookupPanel
            query={query}
            onQuery={setQuery}
            onSubmit={() => rows[0] && setView({ movement: rows[0].id, equipment: null })}
            detail={detail}
            rangeLabel={filterName ? `${labels.short} · ${filterName.toUpperCase()}` : labels.short}
            onClear={() => setView({ movement: null })}
          />
        </div>
      )}

      </Fragment>

      {dayDetail && (
        <DayPanel
          detail={dayDetail}
          isFuture={dayDetail.date > today}
          onClose={() => setView({ day: null })}
          onGo={(day) => setView({ day })}
          onPickMovement={(id) => setView({ movement: id, equipment: null, day: null })}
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
