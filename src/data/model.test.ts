import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import * as XLSX from 'xlsx'
import { MOVEMENT_EQUIPMENT, MOVEMENTS } from './catalog'
import { buildModel, lookupMovement, slugify } from './model'
import { parseWorkbook, type SheetRow } from './parse'

const fixture = readFileSync(new URL('./__fixtures__/workouts-2026-11-26.xlsx', import.meta.url))

function workbookOf(tabs: Record<string, unknown[][]>): Uint8Array {
  const wb = XLSX.utils.book_new()
  for (const [name, aoa] of Object.entries(tabs)) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), name)
  return XLSX.write(wb, { type: 'array', bookType: 'xlsx' }) as Uint8Array
}

const HEADER = ['Date', 'Gym', 'Movement', 'Sets', 'Notes']

describe('real sheet (2026-11-26 snapshot)', () => {
  const parsed = parseWorkbook(fixture)
  const model = buildModel(parsed.rows, parsed.issues)

  it('parses without issues', () => {
    expect(model.issues).toEqual([])
  })

  it('finds every session', () => {
    expect(model.sessions).toHaveLength(176)
    expect(model.sessions[0].date).toBe('2026-01-01')
    expect(model.sessions.at(-1)!.date).toBe('2026-11-24')
  })

  it('derives activities with no mixed or unclassified sessions', () => {
    const tally: Record<string, number> = {}
    for (const s of model.sessions) tally[s.activity] = (tally[s.activity] ?? 0) + 1
    expect(tally).toEqual({ push: 44, pull: 45, legs: 16, biking: 62, hiking: 8, pickleball: 1 })
  })

  it('keeps two sessions on the same day apart', () => {
    const day = model.byDate.get('2026-03-03')!
    expect(day.map((s) => s.id)).toEqual(['2026-03-03#1', '2026-03-03#2'])
    expect(day.map((s) => s.activity)).toEqual(['pull', 'biking'])
  })

  it('buckets hikes into Trails but keeps the trail name', () => {
    const hikes = model.sessions.filter((s) => s.activity === 'hiking')
    expect(new Set(hikes.map((s) => s.location))).toEqual(new Set(['Trails']))
    expect(hikes.map((s) => s.gymRaw)).toContain('Colchuk Lake')
  })

  it('reads "Cardio" as Biking', () => {
    const first = model.byDate.get('2026-01-02')![0]
    expect(first.entries[0].movementId).toBe('biking')
    expect(model.movements.has('cardio')).toBe(false)
  })

  it('fills date and gym down onto the rows of a session', () => {
    const first = model.sessions[0]
    expect(first.gymRaw).toBe('Big Iron')
    expect(first.entries.map((e) => e.movementId)).toEqual([
      'inclined-machine-chest-press',
      'vertical-butterfly',
      'bent-over-cable-fly',
      'overhead-tricep-cable-extension',
      'standing-machine-lateral-raise',
      'suspended-leg-raise',
    ])
    expect(first.entries[3]).toMatchObject({ sets: 4, notes: 'Rope cable grip with handles', source: { tab: 'Jan 2026', row: 5 } })
  })
})

describe('buildModel', () => {
  const row = (r: Partial<SheetRow> & { movement: string }): SheetRow => ({ tab: 'T', row: 1, ...r })

  it('marks a tie between activities as mixed', () => {
    const { sessions } = buildModel([
      row({ date: '2026-01-01', gym: 'G', movement: 'Bench press' }),
      row({ movement: 'Lat pulldown' }),
      row({ movement: 'Cable crunch' }),
    ])
    expect(sessions[0]).toMatchObject({ activity: 'mixed', activities: ['push', 'pull'], category: 'lifting' })
  })

  it('ignores abs when deciding the activity', () => {
    const { sessions } = buildModel([
      row({ date: '2026-01-01', gym: 'G', movement: 'Cable crunch' }),
      row({ movement: 'Suspended leg raise' }),
      row({ movement: 'Leg press' }),
    ])
    expect(sessions[0].activity).toBe('legs')
  })

  it('flags unknown movements once and leaves an all-unknown session unclassified', () => {
    const { sessions, issues } = buildModel([
      row({ date: '2026-01-01', gym: 'G', movement: 'Zercher squat', row: 2 }),
      row({ date: '2026-01-02', gym: 'G', movement: 'Zercher squat', row: 3 }),
    ])
    expect(sessions.map((s) => s.activity)).toEqual(['unclassified', 'unclassified'])
    expect(issues).toEqual([{ kind: 'unknown-movement', tab: 'T', row: 2, message: '"Zercher squat" isn\'t in the movement catalog' }])
  })

  it('reports rows that come before any date in a tab', () => {
    const { sessions, issues } = buildModel([row({ movement: 'Pec deck', row: 2 })])
    expect(sessions).toEqual([])
    expect(issues[0].kind).toBe('missing-date')
  })

  it('does not carry a session across tabs', () => {
    const { sessions, issues } = buildModel([
      row({ tab: 'Jan', date: '2026-01-31', gym: 'G', movement: 'Pec deck' }),
      row({ tab: 'Feb', movement: 'Lat pulldown', row: 2 }),
    ])
    expect(sessions[0].entries).toHaveLength(1)
    expect(issues[0]).toMatchObject({ kind: 'missing-date', tab: 'Feb' })
  })
})

describe('lookupMovement', () => {
  it('ignores case', () => {
    expect(lookupMovement('lat PULLDOWN')).toEqual({ name: 'Lat pulldown', class: 'pull', equipment: 'cable' })
  })

  it('knows movements added after the fixture snapshot', () => {
    expect(lookupMovement('Barbell squat').class).toBe('legs')
    expect(lookupMovement('Shrug machine')).toMatchObject({ class: 'pull', equipment: 'machine' })
    expect(lookupMovement('Rear delt machine row')).toMatchObject({ class: 'pull', equipment: 'machine' })
  })

  it('gives every lifting movement an equipment type, and cardio none', () => {
    const cardio = ['Biking', 'Hiking', 'Pickleball']
    for (const name of Object.keys(MOVEMENTS)) {
      if (cardio.includes(name)) expect(MOVEMENT_EQUIPMENT[name]).toBeUndefined()
      else expect(MOVEMENT_EQUIPMENT[name], name).toBeDefined()
    }
    for (const name of Object.keys(MOVEMENT_EQUIPMENT)) expect(MOVEMENTS[name], name).toBeDefined()
  })

  it('gives every catalog movement a unique slug', () => {
    const slugs = Object.keys(MOVEMENTS).map(slugify)
    expect(new Set(slugs).size).toBe(slugs.length)
  })
})

describe('parseWorkbook', () => {
  it('reads dates written as text and trims whitespace', () => {
    const { rows } = parseWorkbook(
      workbookOf({ Jan: [HEADER, ['2026-01-05', ' Big  Iron ', 'Pec deck ', 3, null], ['1/6/2026', 'Leeward', 'Cardio', null, '15 miles']] }),
    )
    expect(rows).toEqual([
      { tab: 'Jan', row: 2, date: '2026-01-05', gym: 'Big Iron', movement: 'Pec deck', sets: 3 },
      { tab: 'Jan', row: 3, date: '2026-01-06', gym: 'Leeward', movement: 'Cardio', notes: '15 miles' },
    ])
  })

  it('reports unreadable dates and tabs without a header', () => {
    const { rows, issues } = parseWorkbook(
      workbookOf({ Jan: [HEADER, ['someday', 'G', 'Pec deck']], Scratch: [['just notes']] }),
    )
    expect(rows).toEqual([])
    expect(issues.map((i) => i.kind)).toEqual(['bad-date', 'no-header'])
  })

  it('skips blank rows but keeps row numbers right', () => {
    const { rows } = parseWorkbook(workbookOf({ Jan: [HEADER, [], ['2026-01-05', 'G', 'Pec deck']] }))
    expect(rows[0].row).toBe(3)
  })
})
