/** A calendar day as `YYYY-MM-DD`. All date math is done in UTC on these strings. */
export type ISODate = string

const DAY_MS = 86_400_000
const SHEETS_EPOCH = Date.UTC(1899, 11, 30)

function toMs(date: ISODate): number {
  return Date.parse(`${date}T00:00:00Z`)
}

function fromMs(ms: number): ISODate {
  return new Date(ms).toISOString().slice(0, 10)
}

/** Spreadsheet date serial (days since 1899-12-30) to an ISO day. */
export function fromSerial(serial: number): ISODate {
  return fromMs(SHEETS_EPOCH + Math.floor(serial) * DAY_MS)
}

export function isISODate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(toMs(value))
}

export function addDays(date: ISODate, days: number): ISODate {
  return fromMs(toMs(date) + days * DAY_MS)
}

/** Whole days from `a` to `b` (positive when `b` is later). */
export function daysBetween(a: ISODate, b: ISODate): number {
  return Math.round((toMs(b) - toMs(a)) / DAY_MS)
}

/** 0 = Monday … 6 = Sunday. */
export function weekday(date: ISODate): number {
  return (new Date(toMs(date)).getUTCDay() + 6) % 7
}

/** The viewer's local calendar day. */
export function localToday(now: Date = new Date()): ISODate {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export function monthLabel(date: ISODate): string {
  return MONTHS[Number(date.slice(5, 7)) - 1]
}

export function dayOfMonth(date: ISODate): number {
  return Number(date.slice(8, 10))
}

/** e.g. "Tue, Mar 3", or "Tue, Mar 3 2026" when the date isn't in `currentYear`. */
export function formatDay(date: ISODate, currentYear?: number): string {
  const base = `${WEEKDAYS[weekday(date)]}, ${monthLabel(date)} ${dayOfMonth(date)}`
  return currentYear !== undefined && Number(date.slice(0, 4)) !== currentYear ? `${base} ${date.slice(0, 4)}` : base
}
