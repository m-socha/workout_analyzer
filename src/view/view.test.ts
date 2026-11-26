import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { buildModel } from '../data/model'
import { parseWorkbook } from '../data/parse'
import { ACTIVITY_COLORS, CATEGORY_COLORS } from '../theme'
import { buildCalendar } from './calendar'
import { fill, locationColors } from './colors'
import { buildLegend, sessionsBetween } from './legend'
import { parseViewState, rangeStart, serializeViewState } from './state'

const fixture = readFileSync(new URL('../data/__fixtures__/workouts-2026-11-26.xlsx', import.meta.url))
const parsed = parseWorkbook(fixture)
const model = buildModel(parsed.rows, parsed.issues)
const locColors = locationColors(model)
const TODAY = '2026-11-26'

function calendar(overrides: Partial<Parameters<typeof buildCalendar>[0]> = {}) {
  return buildCalendar({ model, year: 2026, today: TODAY, colorBy: 'activity', rangeStart: '2026-01-01', movement: null, locColors, ...overrides })
}

describe('buildCalendar', () => {
  const cal = calendar()
  const cell = (date: string) => cal.cells.find((c) => c?.date === date)!

  it('lays the year out in Monday-first week columns', () => {
    expect(cal.cells.length % 7).toBe(0)
    expect(cal.weeks).toBe(53)
    // 2026-01-01 is a Thursday: Mon–Wed of week 0 are padding.
    expect(cal.cells.slice(0, 4).map((c) => c?.date ?? null)).toEqual([null, null, null, '2026-01-01'])
    expect(cal.months[0]).toEqual({ label: 'Jan', week: 0 })
    expect(cal.months).toHaveLength(12)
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
    const byCat = calendar({ colorBy: 'category' })
    expect(byCat.cells.find((c) => c?.date === '2026-01-01')!.background).toBe(CATEGORY_COLORS.lifting)
  })

  it('highlights days with the selected movement and dims the rest', () => {
    const hl = calendar({ movement: 'lat-pulldown' })
    const days = hl.cells.filter((c) => c?.highlighted)
    // 40 Lat pulldown rows in the sheet, never twice on one day.
    expect(days).toHaveLength(40)
    expect(hl.cells.find((c) => c?.date === '2026-01-01')!.dimmed).toBe(true)
  })

  it('flags days before the range start', () => {
    const recent = calendar({ rangeStart: '2026-11-01' })
    expect(recent.cells.find((c) => c?.date === '2026-10-31')!.outOfRange).toBe(true)
    expect(recent.cells.find((c) => c?.date === '2026-11-01')!.outOfRange).toBe(false)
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

  it('orders locations by use and folds trails together', () => {
    const [locs] = buildLegend(model.sessions, 'location', locColors)
    expect(locs.items[0].name).toBe('Big Iron')
    expect(locs.items.map((i) => i.name)).toContain('Trails')
    expect(locs.items.reduce((n, i) => n + i.count, 0)).toBe(176)
  })
})

describe('view state', () => {
  it('round-trips through the URL and drops defaults', () => {
    const view = { colorBy: 'location' as const, range: '90d' as const, movement: 'lat-pulldown' }
    expect(serializeViewState(view)).toBe('?color=location&range=90d&movement=lat-pulldown')
    expect(parseViewState(serializeViewState(view))).toEqual(view)
    expect(serializeViewState(parseViewState(''))).toBe('')
  })

  it('ignores junk values', () => {
    expect(parseViewState('?color=rainbow&range=forever')).toMatchObject({ colorBy: 'activity', range: 'year' })
  })

  it('computes range starts', () => {
    expect(rangeStart('30d', TODAY)).toBe('2026-10-28')
    expect(rangeStart('90d', TODAY)).toBe('2026-08-29')
    expect(rangeStart('year', TODAY)).toBe('2026-01-01')
  })
})
