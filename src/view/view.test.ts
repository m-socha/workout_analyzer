import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildModel, type Session } from '../data/model'
import { formatDay } from '../data/dates'
import { parseWorkbook } from '../data/parse'
import { ACTIVITY_COLORS, CATEGORY_COLORS, NEUTRAL_COLOR } from '../theme'
import { buildCalendar, hasMovement, type Calendar, type DayCell } from './calendar'
import { buildDayDetail } from './day'
import { buildEquipmentMix } from './equipment'
import { buildTrend, movementByMonth } from './trend'
import { fill, locationColors } from './colors'
import { buildLegend, legendFocusKeys, matchesFocus, sessionsBetween } from './legend'
import { buildMovementDetail, buildMovementRows, filterRows } from './movements'
import { buildStats, longestBreak } from './stats'
import { parseViewState, rangeBounds, rangeLabels, serializeViewState, yearAnchor } from './state'

const fixture = readFileSync(new URL('../data/__fixtures__/workouts-2026-11-26.xlsx', import.meta.url))
const parsed = parseWorkbook(fixture)
const model = buildModel(parsed.rows, parsed.issues)
const locColors = locationColors(model)
const TODAY = '2026-11-26'

function calendar(overrides: Partial<Parameters<typeof buildCalendar>[0]> = {}) {
  return buildCalendar({ model, year: 2026, today: TODAY, colorBy: 'activity', rangeStart: '2026-01-01', rangeEnd: TODAY, highlight: null, locColors, ...overrides })
}

function cellsOf(cal: Calendar): DayCell[] {
  return cal.months.flatMap((m) => m.days.filter((d): d is DayCell => d !== null))
}

describe('buildCalendar', () => {
  const cal = calendar()
  const cell = (date: string) => cellsOf(cal).find((c) => c.date === date)!

  it('lays out twelve Monday-first month calendars', () => {
    expect(cal.months.map((m) => m.label)).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'])
    expect(cal.months.every((m) => m.days.length % 7 === 0)).toBe(true)
    // 2026-01-01 is a Thursday: Mon–Wed of the first week are padding.
    expect(cal.months[0].days.slice(0, 4).map((d) => d?.date ?? null)).toEqual([null, null, null, '2026-01-01'])
    // February 2026 starts on a Sunday and ends on a Saturday.
    expect(cal.months[1].days[6]!.date).toBe('2026-02-01')
    expect(cal.months[1].days.at(-1)).toBeNull()
    expect(cal.months[1].days.at(-2)!.date).toBe('2026-02-28')
    expect(cellsOf(cal)).toHaveLength(365)
  })

  it('marks weekends', () => {
    // 2026-01-03 is a Saturday.
    expect(cell('2026-01-03').weekend).toBe(true)
    expect(cell('2026-01-05').weekend).toBe(false)
  })

  it('marks active, rest and future days', () => {
    expect(cell('2026-01-01').state).toBe('active')
    expect(cell('2026-01-03').state).toBe('rest')
    expect(cell('2026-11-27').state).toBe('future')
  })

  it('splits a day with two sessions across both colors', () => {
    expect(cell('2026-03-03').background).toBe(fill([ACTIVITY_COLORS.pull, ACTIVITY_COLORS.biking]))
  })

  it('colors by category and merges same-category sessions', () => {
    const byCat = cellsOf(calendar({ colorBy: 'category' }))
    expect(byCat.find((c) => c.date === '2026-01-01')!.background).toBe(CATEGORY_COLORS.lifting)
  })

  it('highlights days with the selected movement and dims the rest', () => {
    const hl = cellsOf(calendar({ highlight: hasMovement('lat-pulldown') }))
    // 40 Lat pulldown rows in the sheet, never twice on one day.
    expect(hl.filter((c) => c.highlighted)).toHaveLength(40)
    expect(hl.find((c) => c.date === '2026-01-01')!.dimmed).toBe(true)
  })

  it('highlights days matching a legend entry', () => {
    const legs = cellsOf(calendar({ highlight: matchesFocus('activity:legs') }))
    // 16 leg days in the 2026-11-26 snapshot.
    expect(legs.filter((c) => c.highlighted)).toHaveLength(16)
    // The Mar 3 double day matches either of its sessions.
    const bike = cellsOf(calendar({ highlight: matchesFocus('activity:biking') }))
    expect(bike.find((c) => c.date === '2026-03-03')!.highlighted).toBe(true)
  })

  it('flags days before the range start', () => {
    const recent = cellsOf(calendar({ rangeStart: '2026-11-01' }))
    expect(recent.find((c) => c.date === '2026-10-31')!.outOfRange).toBe(true)
    expect(recent.find((c) => c.date === '2026-11-01')!.outOfRange).toBe(false)
  })

  it('flags days after a month range ends, but leaves future days alone', () => {
    const march = cellsOf(calendar({ rangeStart: '2026-03-01', rangeEnd: '2026-03-31' }))
    expect(march.find((c) => c.date === '2026-03-31')!.outOfRange).toBe(false)
    expect(march.find((c) => c.date === '2026-04-01')!.outOfRange).toBe(true)
    expect(march.find((c) => c.date === '2026-12-01')!.outOfRange).toBe(false)
  })

  it('keys months for range selection and marks ones not started yet', () => {
    expect(cal.months[2]).toMatchObject({ key: '2026-03', future: false })
    expect(cal.months[11]).toMatchObject({ key: '2026-12', future: true })
  })
})

describe('buildLegend', () => {
  it('nests activities under their category with counts', () => {
    const groups = buildLegend(model.sessions, 'activity', locColors)
    expect(groups.map((g) => [g.title, g.nested, g.items.map((i) => `${i.name}:${i.count}`)])).toEqual([
      ['Lifting', true, ['Push:44', 'Pull:45', 'Legs:16']],
      ['Cardio', true, ['Biking:62', 'Hiking:8', 'Pickleball:1']],
    ])
  })

  it('counts only sessions in range', () => {
    const recent = sessionsBetween(model, '2026-11-01', TODAY)
    const [cats] = buildLegend(recent, 'category', locColors)
    expect(cats.items.reduce((n, i) => n + i.count, 0)).toBe(recent.length)
  })

  it('gives every entry a focus key that selects exactly its sessions', () => {
    for (const colorBy of ['activity', 'category', 'location'] as const) {
      const groups = buildLegend(model.sessions, colorBy, locColors)
      for (const item of groups.flatMap((g) => g.items)) {
        expect(model.sessions.filter(matchesFocus(item.id)!).length).toBe(item.count)
      }
    }
  })

  it('lets nested group titles select their whole category', () => {
    const keys = legendFocusKeys(buildLegend(model.sessions, 'activity', locColors))
    expect(keys.has('category:lifting')).toBe(true)
    expect(model.sessions.filter(matchesFocus('category:lifting')!).length).toBe(model.sessions.filter((s) => s.category === 'lifting').length)
    expect(legendFocusKeys(buildLegend(model.sessions, 'location', locColors)).has('category:lifting')).toBe(false)
  })

  it('rejects malformed focus keys', () => {
    expect(matchesFocus('legs')).toBeNull()
    expect(matchesFocus('color:red')).toBeNull()
  })

  it('gives a seventh location its own color', () => {
    const rows = [...model.sessions.slice(-1)].map((s) => ({ ...s, location: 'Olympia Muscle & Fitness', date: '2026-12-02', id: 'x' }))
    const colors = locationColors({ ...model, sessions: [...model.sessions, ...rows] })
    expect(colors.size).toBe(7)
    expect(new Set(colors.values()).size).toBe(7)
  })

  it('hides locations with no sessions in the range, but keeps zero activities', () => {
    const march = sessionsBetween(model, '2026-03-01', '2026-03-31')
    const [locs] = buildLegend(march, 'location', locColors)
    expect(locs.items.every((i) => i.count > 0)).toBe(true)
    expect(locs.items.map((i) => i.name)).not.toContain('Trails')
    const acts = buildLegend(march, 'activity', locColors).flatMap((g) => g.items)
    expect(acts.find((i) => i.name === 'Legs')!.count).toBe(0)
  })

  it('orders locations by use and folds trails together', () => {
    const [locs] = buildLegend(model.sessions, 'location', locColors)
    expect(locs.items[0].name).toBe('Big Iron')
    expect(locs.items.map((i) => i.name)).toContain('Trails')
    expect(locs.items.reduce((n, i) => n + i.count, 0)).toBe(176)
  })
})

describe('view state', () => {
  it('round-trips through the URL and drops defaults', () => {
    const view = { colorBy: 'location' as const, range: '90d' as const, filter: 'location:Big Iron', movement: 'lat-pulldown', equipment: null, day: '2026-03-03', year: 2025 }
    expect(serializeViewState(view)).toBe('?color=location&range=90d&filter=location%3ABig+Iron&movement=lat-pulldown&day=2026-03-03&year=2025')
    expect(parseViewState(serializeViewState(view))).toEqual(view)
    expect(serializeViewState(parseViewState(''))).toBe('')
  })

  it('reads old focus= links as a filter or an equipment highlight', () => {
    expect(parseViewState('?focus=activity%3Alegs')).toMatchObject({ filter: 'activity:legs', equipment: null })
    expect(parseViewState('?focus=equipment%3Abarbell')).toMatchObject({ filter: null, equipment: 'barbell' })
  })

  it('ignores junk values', () => {
    expect(parseViewState('?color=rainbow&range=forever&day=tuesday')).toMatchObject({ colorBy: 'activity', range: 'year', day: null })
  })

  it('computes range bounds', () => {
    expect(rangeBounds('30d', TODAY)).toEqual({ start: '2026-10-28', end: TODAY })
    expect(rangeBounds('90d', TODAY)).toEqual({ start: '2026-08-29', end: TODAY })
    expect(rangeBounds('year', TODAY)).toEqual({ start: '2026-01-01', end: TODAY })
  })

  it('bounds a month, stopping at today for the current one', () => {
    expect(rangeBounds('2026-02', TODAY)).toEqual({ start: '2026-02-01', end: '2026-02-28' })
    expect(rangeBounds('2026-11', TODAY)).toEqual({ start: '2026-11-01', end: TODAY })
    expect(rangeBounds('2025-12', TODAY)).toEqual({ start: '2025-12-01', end: '2025-12-31' })
  })

  it('labels months and accepts them from the URL', () => {
    expect(rangeLabels('2026-03')).toEqual({ long: 'MARCH 2026', short: 'MAR' })
    expect(parseViewState('?range=2026-03').range).toBe('2026-03')
    expect(parseViewState('?range=2026-13').range).toBe('year')
  })
})

describe('buildStats', () => {
  it('summarizes the year to date', () => {
    const inRange = sessionsBetween(model, '2026-01-01', TODAY)
    const stats = Object.fromEntries(buildStats(inRange, '2026-01-01', TODAY).map((s) => [s.label, s]))
    expect(stats['Sessions']).toMatchObject({ value: '176', sub: '175/330 days active · 53.0%' })
    expect(stats['Lifting'].value).toBe('105')
    expect(stats['Cardio'].value).toBe('71')
    expect(Object.keys(stats)).toEqual(['Sessions', 'Lifting', 'Cardio', 'Longest break'])
  })

  it('summarizes a single month: the March lifting gap', () => {
    const march = sessionsBetween(model, '2026-03-01', '2026-03-31')
    const stats = Object.fromEntries(buildStats(march, '2026-03-01', '2026-03-31').map((s) => [s.label, s]))
    expect(stats['Sessions'].sub).toMatch(/^13\/31 days active · 41\.9%$/)
    expect(Number(stats['Lifting'].value)).toBeLessThan(Number(stats['Cardio'].value))
  })

  it('counts rest days up to today, including leading and trailing gaps', () => {
    const s = (date: string) => ({ date }) as Session
    expect(longestBreak([s('2026-01-05')], '2026-01-01', '2026-01-06')).toBe(4)
    expect(longestBreak([s('2026-01-01')], '2026-01-01', '2026-01-10')).toBe(9)
    expect(longestBreak([], '2026-01-01', '2026-01-03')).toBe(3)
  })
})

describe('movement rows and detail', () => {
  const rows = buildMovementRows(model, model.sessions, TODAY, TODAY)

  it('ranks by sessions, ties alphabetically', () => {
    expect(rows.slice(0, 3).map((r) => [r.rank, r.name, r.count])).toEqual([
      [1, 'Biking', 62],
      [2, 'Lat pulldown', 40],
      [3, 'Rope hammer curl', 31],
    ])
    expect(rows[0].share).toBe(100)
  })

  it('shows dates instead of "ago" for a past month', () => {
    const march = buildMovementRows(model, sessionsBetween(model, '2026-03-01', '2026-03-31'), '2026-03-31', TODAY)
    expect(march.find((r) => r.id === 'lat-pulldown')!.last).toMatch(/^Mar \d+$/)
    expect(rows[0].last).toMatch(/ago|today|yesterday/)
  })

  it('colors abs neutral and marks them hollow', () => {
    const abs = rows.find((r) => r.id === 'cable-crunch')!
    expect(abs).toMatchObject({ color: NEUTRAL_COLOR, neutral: true })
    expect(rows.find((r) => r.id === 'lat-pulldown')!.neutral).toBe(false)
  })

  it('filters by every word, any order, keeping ranks', () => {
    const hits = filterRows(rows, 'curl hammer')
    expect(hits.map((r) => r.name)).toContain('Rope hammer curl')
    expect(hits.every((r) => /hammer/i.test(r.name) && /curl/i.test(r.name))).toBe(true)
    expect(hits[0].rank).toBe(3)
  })

  it('describes a movement across all time and within range', () => {
    const d = buildMovementDetail(model, 'lat-pulldown', '2026-11-01', TODAY, TODAY)!
    expect(d).toMatchObject({ name: 'Lat pulldown', allTime: 40, first: 'Sun, Jan 4' })
    expect(d.inRange).toBeLessThan(d.allTime)
    expect(buildMovementDetail(model, 'nope', '2026-01-01', TODAY, TODAY)).toBeNull()
    const atVerdant = buildMovementDetail(model, 'lat-pulldown', '2026-01-01', TODAY, TODAY, matchesFocus('location:Verdant')!)
    expect(atVerdant === null || atVerdant.allTime < d.allTime).toBe(true)
    const pullOnly = buildMovementDetail(model, 'lat-pulldown', '2026-01-01', TODAY, TODAY, matchesFocus('activity:pull')!)!
    expect(pullOnly.allTime).toBeLessThanOrEqual(d.allTime)
    const march = buildMovementDetail(model, 'lat-pulldown', '2026-03-01', '2026-03-31', TODAY)!
    expect(march.inRange).toBeLessThan(5)
  })
})

describe('buildDayDetail', () => {
  it('lists every session and movement with sets and notes', () => {
    const d = buildDayDetail(model, '2026-03-03')
    expect(d.sessions.map((s) => [s.activity, s.gym])).toEqual([
      ['Pull', 'Big Iron'],
      ['Biking', 'Big Iron'],
    ])
    expect(d.sessions[0].entries[0]).toMatchObject({ name: 'Kneeling single-arm cable lat pulldown', sets: 3 })
    expect(d.sessions[1].entries[0].notes).toContain('First time trying cardio right after workout')
  })

  it('steps to the nearest workout days, skipping rest days', () => {
    const d = buildDayDetail(model, '2026-01-03')
    expect(d.sessions).toEqual([])
    expect([d.prev, d.next]).toEqual(['2026-01-02', '2026-01-04'])
    expect(buildDayDetail(model, '2026-01-01').prev).toBeNull()
    expect(buildDayDetail(model, '2026-11-24').next).toBeNull()
  })

  it('marks ab movements neutral and keeps the trail name for hikes', () => {
    expect(buildDayDetail(model, '2026-01-01').sessions[0].entries.at(-1)).toMatchObject({ name: 'Suspended leg raise', neutral: true })
    const hike = model.sessions.find((s) => s.activity === 'hiking')!
    expect(buildDayDetail(model, hike.date).sessions[0].gym).toBe(hike.gymRaw)
  })
})

describe('buildEquipmentMix', () => {
  const mix = buildEquipmentMix(model.sessions)

  it('counts every lifting set exactly once', () => {
    const liftingSets = model.sessions.filter((s) => s.category === 'lifting').reduce((n, s) => n + s.entries.reduce((m, e) => m + (e.sets ?? 0), 0), 0)
    expect(mix.total).toBe(liftingSets)
    expect(mix.slices.reduce((n, s) => n + s.share, 0)).toBeCloseTo(100)
  })

  it('shows cables and machines dominating, barbell barely there', () => {
    const share = Object.fromEntries(mix.slices.map((s) => [s.id, s.share]))
    expect(share.cable + share.machine).toBeGreaterThan(80)
    expect(share.barbell).toBeLessThan(3)
  })

  it('keeps a fixed order and follows the range', () => {
    expect(mix.slices.map((s) => s.id)).toEqual(['cable', 'machine', 'dumbbell', 'barbell', 'bodyweight'])
    const cardioOnly = model.sessions.filter((s) => s.category === 'cardio')
    expect(buildEquipmentMix(cardioOnly).total).toBe(0)
  })

  it('highlights days that used a kind of equipment', () => {
    const barbellDays = cellsOf(calendar({ highlight: matchesFocus('equipment:barbell') })).filter((c) => c.highlighted)
    expect(barbellDays.length).toBeGreaterThan(0)
    for (const day of barbellDays) expect(day.sessions.some((s) => (s.equipmentSets.barbell ?? 0) > 0)).toBe(true)
  })
})

describe('filtering by a legend entry', () => {
  const within = matchesFocus('activity:legs')!
  const legs = model.sessions.filter(within)

  it('narrows the equipment mix: leg days are nearly all machine', () => {
    const mix = Object.fromEntries(buildEquipmentMix(legs).slices.map((s) => [s.id, s.share]))
    expect(mix.machine).toBeGreaterThan(90)
    expect(mix.cable).toBe(0)
  })

  it('narrows the movement table to that activity', () => {
    const rows = buildMovementRows(model, legs, TODAY, TODAY)
    expect(rows.map((r) => r.name)).toContain('Leg press')
    expect(rows.map((r) => r.name)).not.toContain('Lat pulldown')
  })

  it('narrows the stats', () => {
    const stats = Object.fromEntries(buildStats(legs, '2026-01-01', TODAY).map((s) => [s.label, s]))
    expect(stats['Sessions'].value).toBe(String(legs.length))
    expect(stats['Cardio'].value).toBe('0')
    expect(stats['Longest break'].sub).toBe('consecutive rest days')
    const named = Object.fromEntries(buildStats(legs, '2026-01-01', TODAY, 'Legs').map((s) => [s.label, s]))
    expect(named['Longest break'].sub).toBe('days in a row without legs')
  })
})

describe('buildTrend', () => {
  const byActivity = buildTrend(model.sessions, 2026, TODAY, 'activity', 'count', locColors)

  it('has one column per month, each summing to its sessions', () => {
    expect(byActivity.months.map((m) => m.key)).toEqual(Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}`))
    for (const m of byActivity.months) expect(m.total).toBe(m.sessions)
    expect(byActivity.months[11].future).toBe(true)
    expect(byActivity.measure).toBe('sessions')
  })

  it('shows the biking drop after the first half', () => {
    const bike = byActivity.series.findIndex((s) => s.id === 'biking')
    const h1 = byActivity.months.slice(0, 5).reduce((n, m) => n + m.counts[bike], 0) / 5
    const h2 = byActivity.months.slice(6, 10).reduce((n, m) => n + m.counts[bike], 0) / 4
    expect(h2).toBeLessThan(h1 * 0.7)
  })

  it('splits by equipment in sets, and shares add up to 100', () => {
    const eq = buildTrend(model.sessions, 2026, TODAY, 'equipment', 'share', locColors)
    expect(eq.measure).toBe('sets')
    expect(eq.max).toBe(100)
    for (const m of eq.months.filter((m) => m.total)) expect(m.values.reduce((a, b) => a + b, 0)).toBeCloseTo(100)
  })

  it('follows a filter: push days moved from machines to cables', () => {
    const push = model.sessions.filter(matchesFocus('activity:push')!)
    const eq = buildTrend(push, 2026, TODAY, 'equipment', 'share', locColors)
    const machine = eq.series.findIndex((s) => s.id === 'machine')
    expect(eq.months[0].values[machine]).toBeGreaterThan(eq.months[9].values[machine] + 15)
  })

  it('only lists locations used that year, and rounds the axis up', () => {
    const loc = buildTrend(model.sessions, 2026, TODAY, 'location', 'count', locColors)
    expect(loc.series.every((s) => model.sessions.some((x) => x.location === s.id))).toBe(true)
    expect(byActivity.max).toBeGreaterThanOrEqual(Math.max(...byActivity.months.map((m) => m.total)))
  })

  it('counts a movement per month', () => {
    const lat = movementByMonth(model.sessions, 2026, 'standing-machine-lateral-raise')
    expect(lat.reduce((a, b) => a + b, 0)).toBe(12)
    expect(lat.slice(6).every((c) => c === 0)).toBe(true)
  })
})

describe('past years', () => {
  const lastYear = buildModel([
    { tab: 'Dec 2025', row: 2, date: '2025-12-30', gym: 'Big Iron', movement: 'Lat pulldown', sets: 4 },
    { tab: 'Dec 2025', row: 3, movement: 'Bayesian cable curl', sets: 3 },
    { tab: 'Nov 2025', row: 2, date: '2025-11-03', gym: 'Leeward', movement: 'Cardio' },
  ])

  it('anchors ranges to Dec 31 instead of today', () => {
    expect(yearAnchor(2026, TODAY)).toBe(TODAY)
    expect(yearAnchor(2025, TODAY)).toBe('2025-12-31')
    expect(rangeBounds('year', '2025-12-31')).toEqual({ start: '2025-01-01', end: '2025-12-31' })
    expect(rangeBounds('30d', '2025-12-31')).toEqual({ start: '2025-12-02', end: '2025-12-31' })
    expect(rangeBounds('2025-12', '2025-12-31')).toEqual({ start: '2025-12-01', end: '2025-12-31' })
  })

  it('labels a past year by name', () => {
    expect(rangeLabels('year', 2025)).toEqual({ long: 'ALL OF 2025', short: '2025' })
    expect(rangeLabels('year')).toEqual({ long: 'YEAR TO DATE', short: 'YTD' })
  })

  it('draws a past year with no future days', () => {
    const cal = buildCalendar({ model: lastYear, year: 2025, today: TODAY, colorBy: 'activity', rangeStart: '2025-01-01', rangeEnd: '2025-12-31', highlight: null, locColors })
    const days = cellsOf(cal)
    expect(days).toHaveLength(365)
    expect(days.some((d) => d.state === 'future')).toBe(false)
    expect(days.find((d) => d.date === '2025-12-30')!.state).toBe('active')
  })

  it('trends a past year', () => {
    const t = buildTrend(lastYear.sessions, 2025, TODAY, 'activity', 'count', locColors)
    expect(t.months[10].total).toBe(1)
    expect(t.months[11].total).toBe(1)
    expect(t.months.some((m) => m.future)).toBe(false)
  })

  it('shows the year in dates outside the current year', () => {
    expect(formatDay('2025-12-30', 2026)).toBe('Tue, Dec 30 2025')
    expect(formatDay('2026-03-03', 2026)).toBe('Tue, Mar 3')
    expect(formatDay('2026-03-03')).toBe('Tue, Mar 3')
  })
})
