import { ACTIVITY_BY_ID } from '../data/catalog'
import type { ISODate } from '../data/dates'
import type { Model, Session } from '../data/model'
import { ACTIVITY_COLORS, NEUTRAL_COLOR, UNCLASSIFIED_FILL } from '../theme'
import { fill } from './colors'
import { movementColor } from './movements'

export interface DayEntry {
  movementId: string
  name: string
  color: string
  neutral: boolean
  sets?: number
  notes?: string
}

export interface DaySession {
  id: string
  activity: string
  color: string
  gym: string
  entries: DayEntry[]
}

export interface DayDetail {
  date: ISODate
  sessions: DaySession[]
  /** Nearest dates with a session before and after, for stepping through workouts. */
  prev: ISODate | null
  next: ISODate | null
}

function activityLabel(s: Session): { name: string; color: string } {
  if (s.activity === 'unclassified') return { name: 'Unclassified', color: UNCLASSIFIED_FILL }
  if (s.activity === 'mixed') return { name: s.activities.map((a) => ACTIVITY_BY_ID[a].name).join(' / '), color: fill(s.activities.map((a) => ACTIVITY_COLORS[a])) }
  return { name: ACTIVITY_BY_ID[s.activity].name, color: ACTIVITY_COLORS[s.activity] }
}

export function buildDayDetail(model: Model, date: ISODate): DayDetail {
  const sessions = (model.byDate.get(date) ?? []).map((s) => {
    const { name, color } = activityLabel(s)
    return {
      id: s.id,
      activity: name,
      color,
      gym: s.gymRaw || s.location,
      entries: s.entries.map((e) => {
        const m = model.movements.get(e.movementId)
        const neutral = !m?.class || m.class === 'neutral'
        return { movementId: e.movementId, name: m?.name ?? e.movementId, color: neutral ? NEUTRAL_COLOR : movementColor(m), neutral, sets: e.sets, notes: e.notes }
      }),
    }
  })
  const dates = [...model.byDate.keys()]
  const before = dates.filter((d) => d < date)
  const after = dates.filter((d) => d > date)
  return { date, sessions, prev: before.at(-1) ?? null, next: after[0] ?? null }
}
