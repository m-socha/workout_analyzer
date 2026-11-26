import * as XLSX from 'xlsx'
import { fromSerial, isISODate, type ISODate } from './dates'
import type { Issue } from './model'

/** One spreadsheet row, as typed. Date and gym only appear on a session's first row. */
export interface SheetRow {
  tab: string
  /** 1-based row number in the tab, for pointing back at the sheet. */
  row: number
  date?: ISODate
  gym?: string
  movement: string
  sets?: number
  notes?: string
}

export interface ParseResult {
  rows: SheetRow[]
  issues: Issue[]
}

const COLUMNS = ['date', 'gym', 'movement', 'sets', 'notes'] as const
type Column = (typeof COLUMNS)[number]

function text(value: unknown): string | undefined {
  if (value === null || value === undefined) return undefined
  const s = String(value).replace(/\s+/g, ' ').trim()
  return s === '' ? undefined : s
}

function toDate(value: unknown): ISODate | null {
  if (typeof value === 'number') return fromSerial(value)
  if (value instanceof Date) return value.toISOString().slice(0, 10)
  if (typeof value === 'string') {
    const s = value.trim()
    if (isISODate(s)) return s
    const us = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/)
    if (us) return `${us[3]}-${us[1].padStart(2, '0')}-${us[2].padStart(2, '0')}`
  }
  return null
}

/** Reads every tab that has a Date / Movement header row. Tabs without one are skipped. */
export function parseWorkbook(data: ArrayBuffer | Uint8Array): ParseResult {
  const workbook = XLSX.read(data, { type: 'array' })
  const rows: SheetRow[] = []
  const issues: Issue[] = []

  for (const tab of workbook.SheetNames) {
    const sheet = workbook.Sheets[tab]
    if (!sheet['!ref']) continue
    const firstRow = XLSX.utils.decode_range(sheet['!ref']).s.r + 1
    const grid = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, raw: true, defval: null, blankrows: true })

    let columns: Partial<Record<Column, number>> | null = null
    grid.forEach((cells, i) => {
      const row = firstRow + i
      if (!columns) {
        const headers = cells.map((c) => text(c)?.toLowerCase())
        if (headers.includes('date') && headers.includes('movement')) {
          columns = Object.fromEntries(COLUMNS.map((c) => [c, headers.indexOf(c)]).filter(([, idx]) => idx !== -1))
        }
        return
      }
      const cell = (c: Column) => (columns![c] === undefined ? null : cells[columns![c]!])

      const movement = text(cell('movement'))
      const rawDate = cell('date')
      if (!movement) {
        if (text(rawDate) || text(cell('gym'))) {
          issues.push({ kind: 'missing-movement', tab, row, message: 'Row has a date or gym but no movement' })
        }
        return
      }

      const parsed: SheetRow = { tab, row, movement }
      if (text(rawDate)) {
        const date = toDate(rawDate)
        if (!date) {
          issues.push({ kind: 'bad-date', tab, row, message: `Couldn't read date "${String(rawDate)}"` })
          return
        }
        parsed.date = date
      }
      const gym = text(cell('gym'))
      if (gym) parsed.gym = gym
      const sets = Number(cell('sets'))
      if (text(cell('sets')) && Number.isFinite(sets)) parsed.sets = sets
      const notes = cell('notes') === null ? undefined : String(cell('notes')).trim()
      if (notes) parsed.notes = notes
      rows.push(parsed)
    })

    if (!columns) issues.push({ kind: 'no-header', tab, message: 'No Date / Movement header row; tab skipped' })
  }

  return { rows, issues }
}
