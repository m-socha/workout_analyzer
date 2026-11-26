import { ACTIVITY_BY_ID } from '../data/catalog'
import { addDays, dayOfMonth, formatDay, monthLabel, weekday, type ISODate } from '../data/dates'
import type { Model, Session } from '../data/model'
import { fill, sessionColors } from './colors'
import type { ColorBy } from './state'

export type DayState = 'future' | 'rest' | 'active'

export interface DayCell {
  date: ISODate
  state: DayState
  sessions: Session[]
  /** CSS background for an active day. */
  background: string
  /** Before the selected range starts. */
  outOfRange: boolean
  /** Contains the selected movement. */
  highlighted: boolean
  /** A movement is selected and this day doesn't contain it. */
  dimmed: boolean
  label: string
}

export interface Calendar {
  /** Week columns, Monday-first. */
  weeks: number
  /** Column-major: week 0 Mon…Sun, week 1 Mon…Sun. `null` pads days outside the year. */
  cells: (DayCell | null)[]
  months: { label: string; week: number }[]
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
  const jan1 = `${year}-01-01`
  const dec31 = `${year}-12-31`
  const gridStart = addDays(jan1, -weekday(jan1))
  const gridEnd = addDays(dec31, 6 - weekday(dec31))

  const cells: (DayCell | null)[] = []
  const months: Calendar['months'] = []
  for (let date = gridStart, i = 0; date <= gridEnd; date = addDays(date, 1), i++) {
    if (date < jan1 || date > dec31) {
      cells.push(null)
      continue
    }
    if (dayOfMonth(date) === 1) months.push({ label: monthLabel(date), week: Math.floor(i / 7) })

    const sessions = model.byDate.get(date) ?? []
    const state: DayState = date > today ? 'future' : sessions.length ? 'active' : 'rest'
    const colors = [...new Set(sessions.flatMap((s) => sessionColors(s, colorBy, locColors)))]
    const highlighted = movement !== null && sessions.some((s) => s.entries.some((e) => e.movementId === movement))
    cells.push({
      date,
      state,
      sessions,
      background: fill(colors),
      outOfRange: date < rangeStart,
      highlighted,
      dimmed: movement !== null && !highlighted,
      label: `${formatDay(date)} · ${sessions.length ? sessions.map(sessionLabel).join(' + ') : state === 'future' ? 'Upcoming' : 'Rest'}`,
    })
  }

  return { weeks: cells.length / 7, cells, months }
}
