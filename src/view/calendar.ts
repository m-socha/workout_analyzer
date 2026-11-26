import { ACTIVITY_BY_ID } from '../data/catalog'
import { addDays, monthLabel, weekday, type ISODate } from '../data/dates'
import type { Model, Session } from '../data/model'
import { fill, sessionColors } from './colors'
import type { ColorBy } from './state'

export type DayState = 'future' | 'rest' | 'active'

export interface DayCell {
  date: ISODate
  state: DayState
  /** Saturday or Sunday. */
  weekend: boolean
  sessions: Session[]
  /** CSS background for an active day. */
  background: string
  /** Before the selected range starts. */
  outOfRange: boolean
  /** Contains the selected movement. */
  highlighted: boolean
  /** A movement is selected and this day doesn't contain it. */
  dimmed: boolean
}

export interface CalendarMonth {
  label: string
  /**
   * Whole Monday-first weeks, row by row: `null` pads before day 1 and after
   * the last day, so the length is always a multiple of 7.
   */
  days: (DayCell | null)[]
}

/** Twelve small month calendars. */
export interface Calendar {
  months: CalendarMonth[]
}

export interface CalendarInput {
  model: Model
  year: number
  today: ISODate
  colorBy: ColorBy
  rangeStart: ISODate
  movement: string | null
  locColors: Map<string, string>
}

export function sessionLabel(s: Session): string {
  const what = s.activity === 'mixed' ? s.activities.map((a) => ACTIVITY_BY_ID[a].name).join('/') : s.activity === 'unclassified' ? 'Unclassified' : ACTIVITY_BY_ID[s.activity].name
  return `${what} · ${s.gymRaw || s.location}`
}

export function buildCalendar({ model, year, today, colorBy, rangeStart, movement, locColors }: CalendarInput): Calendar {
  const months: CalendarMonth[] = []
  for (let m = 1; m <= 12; m++) {
    const first = `${year}-${String(m).padStart(2, '0')}-01`
    const days: (DayCell | null)[] = Array(weekday(first)).fill(null)
    for (let date = first; Number(date.slice(5, 7)) === m; date = addDays(date, 1)) {
      const sessions = model.byDate.get(date) ?? []
      const state: DayState = date > today ? 'future' : sessions.length ? 'active' : 'rest'
      const colors = [...new Set(sessions.flatMap((s) => sessionColors(s, colorBy, locColors)))]
      const highlighted = movement !== null && sessions.some((s) => s.entries.some((e) => e.movementId === movement))
      days.push({
        date,
        state,
        weekend: weekday(date) >= 5,
        sessions,
        background: fill(colors),
        outOfRange: date < rangeStart,
        highlighted,
        dimmed: movement !== null && !highlighted,
      })
    }
    while (days.length % 7) days.push(null)
    months.push({ label: monthLabel(first), days })
  }
  return { months }
}
