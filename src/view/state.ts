import { useCallback, useEffect, useState } from 'react'
import { addDays, isISODate, type ISODate } from '../data/dates'

export type ColorBy = 'category' | 'activity' | 'location'
export type RangeId = '30d' | '90d' | 'year'

export interface ViewState {
  colorBy: ColorBy
  range: RangeId
  /** Selected movement id, highlighted on the calendar. */
  movement: string | null
  /** Selected legend entry (`activity:legs`, `category:lifting`, `location:Big Iron`), highlighted on the calendar. */
  focus: string | null
  /** Day open in the day panel. */
  day: ISODate | null
}

const COLOR_BYS: ColorBy[] = ['category', 'activity', 'location']
const RANGES: RangeId[] = ['30d', '90d', 'year']
export const DEFAULT_VIEW: ViewState = { colorBy: 'activity', range: 'year', movement: null, focus: null, day: null }

export function rangeStart(range: RangeId, today: ISODate): ISODate {
  if (range === '30d') return addDays(today, -29)
  if (range === '90d') return addDays(today, -89)
  return `${today.slice(0, 4)}-01-01`
}

export function parseViewState(search: string): ViewState {
  const params = new URLSearchParams(search)
  const colorBy = params.get('color') as ColorBy
  const range = params.get('range') as RangeId
  return {
    colorBy: COLOR_BYS.includes(colorBy) ? colorBy : DEFAULT_VIEW.colorBy,
    range: RANGES.includes(range) ? range : DEFAULT_VIEW.range,
    movement: params.get('movement') || null,
    focus: params.get('focus') || null,
    day: isISODate(params.get('day') ?? '') ? params.get('day') : null,
  }
}

export function serializeViewState(view: ViewState): string {
  const params = new URLSearchParams()
  if (view.colorBy !== DEFAULT_VIEW.colorBy) params.set('color', view.colorBy)
  if (view.range !== DEFAULT_VIEW.range) params.set('range', view.range)
  if (view.movement) params.set('movement', view.movement)
  if (view.focus) params.set('focus', view.focus)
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
