import { ACTIVITIES, CATEGORIES, EQUIPMENT, type EquipmentId } from '../data/catalog'
import { monthLabel, type ISODate } from '../data/dates'
import type { Session } from '../data/model'
import { ACTIVITY_COLORS, CATEGORY_COLORS, EQUIPMENT_COLORS, NEUTRAL_COLOR } from '../theme'
import type { ColorBy } from './state'

/** What the stack is split by: the calendar's color mode, or equipment. */
export type TrendSplit = ColorBy | 'equipment'
export type TrendUnit = 'count' | 'share'

export interface TrendSeries {
  id: string
  name: string
  color: string
}

export interface TrendMonth {
  /** `YYYY-MM`, usable as a range. */
  key: string
  label: string
  /** Sessions behind this month (after the filter), shown so small months aren't over-read. */
  sessions: number
  /** Sessions or sets per series, in `series` order. */
  counts: number[]
  total: number
  /** Value plotted per series: the count, or its percentage of `total`. */
  values: number[]
  future: boolean
}

export interface Trend {
  series: TrendSeries[]
  months: TrendMonth[]
  /** Top of the y-axis: a rounded max for counts, 100 for shares. */
  max: number
  /** What a count is: sessions, or sets when split by equipment. */
  measure: 'sessions' | 'sets'
}

/** The series for a split. Locations are limited to ones used this year. */
function seriesFor(split: TrendSplit, sessions: Session[], locColors: Map<string, string>): TrendSeries[] {
  if (split === 'equipment') return EQUIPMENT.map((e) => ({ id: e.id, name: e.name, color: EQUIPMENT_COLORS[e.id] }))
  if (split === 'category') return CATEGORIES.map((c) => ({ id: c.id, name: c.name, color: CATEGORY_COLORS[c.id] }))
  if (split === 'activity') {
    const other = sessions.some((s) => s.activity === 'mixed' || s.activity === 'unclassified')
    return [
      ...ACTIVITIES.map((a) => ({ id: a.id, name: a.name, color: ACTIVITY_COLORS[a.id] })),
      ...(other ? [{ id: 'other', name: 'Other', color: NEUTRAL_COLOR }] : []),
    ]
  }
  const used = new Set(sessions.map((s) => s.location))
  return [...locColors].filter(([loc]) => used.has(loc)).map(([loc, color]) => ({ id: loc, name: loc, color }))
}

/** How much one session adds to each series. */
function contribution(s: Session, split: TrendSplit): Record<string, number> {
  if (split === 'equipment') return s.equipmentSets as Partial<Record<EquipmentId, number>>
  if (split === 'category') return s.category ? { [s.category]: 1 } : {}
  if (split === 'activity') return { [s.activity === 'mixed' || s.activity === 'unclassified' ? 'other' : s.activity]: 1 }
  return { [s.location]: 1 }
}

function niceMax(n: number): number {
  if (n <= 0) return 1
  const step = n <= 10 ? 2 : n <= 25 ? 5 : n <= 60 ? 10 : n <= 150 ? 25 : n <= 300 ? 50 : 100
  return Math.ceil(n / step) * step
}

/** Month by month for `year`, from sessions already narrowed by any filter. */
export function buildTrend(sessions: Session[], year: number, today: ISODate, split: TrendSplit, unit: TrendUnit, locColors: Map<string, string>): Trend {
  const inYear = sessions.filter((s) => s.date.startsWith(`${year}-`))
  const series = seriesFor(split, inYear, locColors)
  const index = new Map(series.map((s, i) => [s.id, i]))

  const months: TrendMonth[] = []
  for (let m = 1; m <= 12; m++) {
    const key = `${year}-${String(m).padStart(2, '0')}`
    const these = inYear.filter((s) => s.date.startsWith(key))
    const counts = series.map(() => 0)
    for (const s of these) {
      for (const [id, n] of Object.entries(contribution(s, split))) {
        const i = index.get(id)
        if (i !== undefined) counts[i] += n ?? 0
      }
    }
    const total = counts.reduce((a, b) => a + b, 0)
    months.push({
      key,
      label: monthLabel(`${key}-01`),
      sessions: these.length,
      counts,
      total,
      values: unit === 'share' ? counts.map((c) => (total ? (c / total) * 100 : 0)) : counts,
      future: `${key}-01` > today,
    })
  }

  return {
    series,
    months,
    max: unit === 'share' ? 100 : niceMax(Math.max(0, ...months.map((m) => m.total))),
    measure: split === 'equipment' ? 'sets' : 'sessions',
  }
}

/** Sessions per month that included one movement. */
export function movementByMonth(sessions: Session[], year: number, movementId: string): number[] {
  const counts = Array(12).fill(0) as number[]
  for (const s of sessions) {
    if (!s.date.startsWith(`${year}-`) || !s.entries.some((e) => e.movementId === movementId)) continue
    counts[Number(s.date.slice(5, 7)) - 1]++
  }
  return counts
}
