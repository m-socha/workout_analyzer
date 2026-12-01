import { addDays, daysBetween, type ISODate } from '../data/dates'
import type { Model, Session } from '../data/model'

export interface Stat {
  label: string
  value: string
  sub: string
}

export function daysAgo(days: number): string {
  if (days <= 0) return 'today'
  if (days === 1) return 'yesterday'
  return `${days}d ago`
}

/** Most rest days in a row between `start` and `end`, inclusive. */
export function longestBreak(sessions: Session[], start: ISODate, end: ISODate): number {
  const active = [...new Set(sessions.map((s) => s.date))].sort()
  let longest = 0
  let prev = addDays(start, -1)
  for (const date of [...active, addDays(end, 1)]) {
    longest = Math.max(longest, daysBetween(prev, date) - 1)
    prev = date
  }
  return longest
}

export function buildStats(model: Model, inRange: Session[], start: ISODate, end: ISODate, today: ISODate): Stat[] {
  const span = daysBetween(start, end) + 1
  const activeDays = new Set(inRange.map((s) => s.date)).size
  const lifting = inRange.filter((s) => s.category === 'lifting').length
  const cardio = inRange.filter((s) => s.category === 'cardio').length
  const legDays = model.sessions.filter((s) => s.activity === 'legs')
  const lastLegs = legDays.at(-1)
  const brk = longestBreak(inRange, start, end)

  return [
    { label: 'Sessions', value: String(inRange.length), sub: `${activeDays}/${span} days active` },
    { label: 'Lifting', value: String(lifting), sub: 'push · pull · legs' },
    { label: 'Cardio', value: String(cardio), sub: 'bike · hike · pickleball' },
    { label: 'Longest break', value: `${brk}d`, sub: 'consecutive rest days' },
    {
      label: 'Last leg day',
      value: lastLegs ? daysAgo(daysBetween(lastLegs.date, today)) : 'never',
      sub: `${inRange.filter((s) => s.activity === 'legs').length} leg days in range`,
    },
  ]
}
