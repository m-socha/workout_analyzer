import { dayOfMonth, daysBetween, formatDay, monthLabel, type ISODate } from '../data/dates'
import type { Model, Movement, Session } from '../data/model'
import { ACTIVITY_COLORS, NEUTRAL_COLOR } from '../theme'
import { daysAgo } from './stats'

export interface MovementRow {
  id: string
  name: string
  color: string
  /** Abs and unknown movements: drawn hollow, since their gray isn't distinct by color alone. */
  neutral: boolean
  /** Sessions in range that included it. */
  count: number
  /** Count as a percentage of the most frequent movement's. */
  share: number
  /** "3d ago" when the range runs to today; the date ("Mar 21") for a past month. */
  last: string
  /** 1-based position by count, before any search filter. */
  rank: number
}

export interface MovementDetail {
  id: string
  name: string
  color: string
  neutral: boolean
  inRange: number
  allTime: number
  first: string
  lastAgo: string
  avgGap: string
}

function isNeutral(m: Movement | undefined): boolean {
  return !m?.class || m.class === 'neutral'
}

export function movementColor(m: Movement | undefined): string {
  return m?.class && m.class !== 'neutral' ? ACTIVITY_COLORS[m.class] : NEUTRAL_COLOR
}

function sessionsWith(sessions: Session[], id: string): Session[] {
  return sessions.filter((s) => s.entries.some((e) => e.movementId === id))
}

export function buildMovementRows(model: Model, inRange: Session[], end: ISODate, today: ISODate): MovementRow[] {
  const last = (date: ISODate) => (end < today ? `${monthLabel(date)} ${dayOfMonth(date)}` : daysAgo(daysBetween(date, today)))
  const stats = new Map<string, { count: number; last: ISODate }>()
  for (const s of inRange) {
    for (const id of new Set(s.entries.map((e) => e.movementId))) {
      const st = stats.get(id) ?? { count: 0, last: s.date }
      st.count++
      if (s.date > st.last) st.last = s.date
      stats.set(id, st)
    }
  }
  const max = Math.max(1, ...[...stats.values()].map((s) => s.count))
  return [...stats]
    .map(([id, st]) => {
      const m = model.movements.get(id)
      return { id, name: m?.name ?? id, color: movementColor(m), neutral: isNeutral(m), count: st.count, share: (st.count / max) * 100, last: last(st.last), rank: 0 }
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .map((row, i) => ({ ...row, rank: i + 1 }))
}

/** Every word of the query must appear in the name, in any order. */
export function filterRows(rows: MovementRow[], query: string): MovementRow[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (words.length === 0) return rows
  return rows.filter((r) => {
    const name = r.name.toLowerCase()
    return words.every((w) => name.includes(w))
  })
}

/** `within` limits it to sessions matching the active filter, e.g. one gym. */
export function buildMovementDetail(
  model: Model,
  id: string,
  start: ISODate,
  end: ISODate,
  today: ISODate,
  within?: (s: Session) => boolean,
): MovementDetail | null {
  const movement = model.movements.get(id)
  if (!movement) return null
  const sessions = within ? model.sessions.filter(within) : model.sessions
  const dates = [...new Set(sessionsWith(sessions, id).map((s) => s.date))].filter((d) => d <= today)
  if (dates.length === 0) return null
  const gaps = dates.slice(1).map((d, i) => daysBetween(dates[i], d))
  return {
    id,
    name: movement.name,
    color: movementColor(movement),
    neutral: isNeutral(movement),
    inRange: dates.filter((d) => d >= start && d <= end).length,
    allTime: dates.length,
    first: formatDay(dates[0], Number(today.slice(0, 4))),
    lastAgo: daysAgo(daysBetween(dates.at(-1)!, today)),
    avgGap: gaps.length ? `${(gaps.reduce((a, b) => a + b, 0) / gaps.length).toFixed(1)} days` : '—',
  }
}
