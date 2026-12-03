import { useCallback, useEffect, useState } from 'react'
import { addDays, isISODate, monthLabel, type ISODate } from '../data/dates'

export type ColorBy = 'category' | 'activity' | 'location'
export type PresetRange = '30d' | '90d' | 'year'
/** A preset, or one calendar month as `YYYY-MM`. */
export type RangeId = PresetRange | string

export interface ViewState {
  colorBy: ColorBy
  range: RangeId
  /**
   * Selected legend entry (`activity:legs`, `category:lifting`,
   * `location:Big Iron`). It filters the stats, movement table, equipment
   * panel and lookup, and highlights its days.
   */
  filter: string | null
  /** Highlighted movement id: rings days with it, within the filter. */
  movement: string | null
  /** Highlighted equipment id (`cable`, …): rings days that used it, within the filter. */
  equipment: string | null
  /** Day open in the day panel. */
  day: ISODate | null
}

const COLOR_BYS: ColorBy[] = ['category', 'activity', 'location']
const PRESETS: PresetRange[] = ['30d', '90d', 'year']
export const DEFAULT_VIEW: ViewState = { colorBy: 'activity', range: 'year', filter: null, movement: null, equipment: null, day: null }

export function isMonthRange(range: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(range)
}

/** Inclusive first and last day of a range. Nothing after today is ever in range. */
export function rangeBounds(range: RangeId, today: ISODate): { start: ISODate; end: ISODate } {
  if (isMonthRange(range)) {
    const start = `${range}-01`
    const [y, m] = range.split('-').map(Number)
    const last = addDays(m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, '0')}-01`, -1)
    return { start, end: last < today ? last : today }
  }
  if (range === '30d') return { start: addDays(today, -29), end: today }
  if (range === '90d') return { start: addDays(today, -89), end: today }
  return { start: `${today.slice(0, 4)}-01-01`, end: today }
}

/** "LAST 30 DAYS", "MARCH 2026", … and a short form for tight spots. */
export function rangeLabels(range: RangeId): { long: string; short: string } {
  if (isMonthRange(range)) {
    const long = new Date(`${range}-01T00:00:00Z`).toLocaleString('en-US', { month: 'long', timeZone: 'UTC' }).toUpperCase()
    return { long: `${long} ${range.slice(0, 4)}`, short: monthLabel(`${range}-01`).toUpperCase() }
  }
  if (range === '30d') return { long: 'LAST 30 DAYS', short: '30D' }
  if (range === '90d') return { long: 'LAST 90 DAYS', short: '90D' }
  return { long: 'YEAR TO DATE', short: 'YTD' }
}

export function parseViewState(search: string): ViewState {
  const params = new URLSearchParams(search)
  const colorBy = params.get('color') as ColorBy
  const range = params.get('range') as RangeId
  return {
    colorBy: COLOR_BYS.includes(colorBy) ? colorBy : DEFAULT_VIEW.colorBy,
    range: PRESETS.includes(range as PresetRange) || isMonthRange(range ?? '') ? range : DEFAULT_VIEW.range,
    // `focus=` is the pre-filter name for both; old links keep working.
    filter: params.get('filter') || (params.get('focus')?.startsWith('equipment:') ? null : params.get('focus')) || null,
    movement: params.get('movement') || null,
    equipment: params.get('equipment') || (params.get('focus')?.startsWith('equipment:') ? params.get('focus')!.slice(10) : null),
    day: isISODate(params.get('day') ?? '') ? params.get('day') : null,
  }
}

export function serializeViewState(view: ViewState): string {
  const params = new URLSearchParams()
  if (view.colorBy !== DEFAULT_VIEW.colorBy) params.set('color', view.colorBy)
  if (view.range !== DEFAULT_VIEW.range) params.set('range', view.range)
  if (view.filter) params.set('filter', view.filter)
  if (view.movement) params.set('movement', view.movement)
  if (view.equipment) params.set('equipment', view.equipment)
  if (view.day) params.set('day', view.day)
  const s = params.toString()
  return s ? `?${s}` : ''
}

/** View state that lives in the URL, so every view is a shareable link. */
export function useViewState(): [ViewState, (patch: Partial<ViewState>) => void] {
  const [view, setView] = useState(() => parseViewState(window.location.search))

  useEffect(() => {
    const url = `${window.location.pathname}${serializeViewState(view)}${window.location.hash}`
    window.history.replaceState(null, '', url)
  }, [view])

  const update = useCallback((patch: Partial<ViewState>) => setView((v) => ({ ...v, ...patch })), [])
  return [view, update]
}
