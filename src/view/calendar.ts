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
  /** Outside the selected range (future days are left alone). */
  outOfRange: boolean
  /** Has a session matching the highlight. */
  highlighted: boolean
  /** Something is highlighted and this day has no match. */
  dimmed: boolean
}

export interface CalendarMonth {
  /** `YYYY-MM`, usable as a range. */
  key: string
  label: string
  /** Starts after today, so there's nothing to select. */
  future: boolean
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
  rangeEnd: ISODate
  /** Sessions to highlight (a movement or a legend entry); `null` highlights nothing. */
  highlight: ((s: Session) => boolean) | null
  locColors: Map<string, string>
}

export function sessionLabel(s: Session): string {
  const what = s.activity === 'mixed' ? s.activities.map((a) => ACTIVITY_BY_ID[a].name).join('/') : s.activity === 'unclassified' ? 'Unclassified' : ACTIVITY_BY_ID[s.activity].name
  return `${what} · ${s.gymRaw || s.location}`
}

export function hasMovement(movement: string): (s: Session) => boolean {
  return (s) => s.entries.some((e) => e.movementId === movement)
}

export function buildCalendar({ model, year, today, colorBy, rangeStart, rangeEnd, highlight, locColors }: CalendarInput): Calendar {
  const months: CalendarMonth[] = []
  for (let m = 1; m <= 12; m++) {
    const first = `${year}-${String(m).padStart(2, '0')}-01`
    const days: (DayCell | null)[] = Array(weekday(first)).fill(null)
    for (let date = first; Number(date.slice(5, 7)) === m; date = addDays(date, 1)) {
      const sessions = model.byDate.get(date) ?? []
      const state: DayState = date > today ? 'future' : sessions.length ? 'active' : 'rest'
      const colors = [...new Set(sessions.flatMap((s) => sessionColors(s, colorBy, locColors)))]
      const highlighted = highlight !== null && sessions.some(highlight)
      days.push({
        date,
        state,
        weekend: weekday(date) >= 5,
        sessions,
        background: fill(colors),
        outOfRange: date < rangeStart || (date > rangeEnd && date <= today),
        highlighted,
        dimmed: highlight !== null && !highlighted,
      })
    }
    while (days.length % 7) days.push(null)
    months.push({ key: first.slice(0, 7), label: monthLabel(first), future: first > today, days })
  }
  return { months }
}
