import { useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent } from 'react'
import { addDays, formatDay, type ISODate } from '../data/dates'
import { sessionLabel, type Calendar, type DayCell } from '../view/calendar'

const WEEKDAYS = ['M', 'T', 'W', 'T', 'F', 'S', 'S']
const ARROW_STEPS: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }

function cellClass(cell: DayCell): string {
  const classes = ['heatmap__day', `heatmap__day--${cell.state}`]
  if (cell.weekend) classes.push('heatmap__day--weekend')
  if (cell.outOfRange) classes.push('heatmap__day--out')
  if (cell.dimmed) classes.push('heatmap__day--dimmed')
  if (cell.highlighted) classes.push('heatmap__day--hit')
  return classes.join(' ')
}

function cellLabel(cell: DayCell, currentYear: number): string {
  const what = cell.sessions.length ? cell.sessions.map(sessionLabel).join(' and ') : cell.state === 'future' ? 'upcoming' : 'rest day'
  return `${formatDay(cell.date, currentYear)}: ${what}${cell.highlighted ? ', highlighted' : ''}`
}

interface Tip {
  cell: DayCell
  x: number
  y: number
  flip: boolean
}

interface Props {
  calendar: Calendar
  summary: string
  today: ISODate
  /** `YYYY-MM` of the month selected as the range, if any. */
  selectedMonth: string | null
  onMonth: (key: string) => void
  onOpen: (date: ISODate) => void
}

export function Heatmap({ calendar, summary, today, selectedMonth, onMonth, onOpen }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState<Tip | null>(null)
  // Roving focus: one day is in the tab order; arrow keys move it.
  const [cursor, setCursor] = useState<ISODate | null>(null)
  const days = calendar.months.flatMap((m) => m.days.filter((d): d is DayCell => d !== null))
  const tabbable = cursor ?? days.find((d) => d.date === today)?.date ?? days[0]?.date

  const onOver = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-m]')
    const cell = el ? calendar.months[Number(el.dataset.m)].days[Number(el.dataset.d)] : null
    if (!el || !cell || !box.current) return setTip(null)
    const outer = box.current.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    const x = r.left - outer.left + r.width / 2
    setTip({ cell, x, y: r.top - outer.top, flip: x > outer.width - 200 })
  }

  const onKeyDown = (e: KeyboardEvent) => {
    const step = ARROW_STEPS[e.key]
    const from = (e.target as HTMLElement).dataset.date
    if (!step || !from) return
    const target = box.current?.querySelector<HTMLButtonElement>(`[data-date="${addDays(from, step)}"]`)
    if (!target) return
    e.preventDefault()
    setCursor(target.dataset.date!)
    target.focus()
  }

  return (
    <div className="heatmap" ref={box} role="group" aria-label={`Calendar, ${summary}`} onMouseLeave={() => setTip(null)}>
      <div className="heatmap__months" onMouseOver={onOver} onKeyDown={onKeyDown}>
        {calendar.months.map((month, m) => (
          <div key={month.label} className="heatmap__month" role="group" aria-label={month.label} style={{ '--m': m } as CSSProperties}>
            {month.future ? (
              <span className="heatmap__month-name" aria-hidden="true">
                {month.label}
              </span>
            ) : (
              <button
                type="button"
                className="heatmap__month-name heatmap__month-button"
                aria-pressed={month.key === selectedMonth}
                aria-label={`Show ${month.label} as the range`}
                onClick={() => onMonth(month.key)}
              >
                {month.label}
              </button>
            )}
            <div className="heatmap__grid">
              {WEEKDAYS.map((d, i) => (
                <span key={i} className="heatmap__weekday" aria-hidden="true">
                  {d}
                </span>
              ))}
              {month.days.map((cell, d) =>
                cell ? (
                  <button
                    key={d}
                    type="button"
                    data-m={m}
                    data-d={d}
                    data-date={cell.date}
                    tabIndex={cell.date === tabbable ? 0 : -1}
                    aria-label={cellLabel(cell, Number(today.slice(0, 4)))}
                    className={cellClass(cell)}
                    style={cell.state === 'active' ? { background: cell.background } : undefined}
                    onClick={() => {
                      setTip(null)
                      setCursor(cell.date)
                      onOpen(cell.date)
                    }}
                  />
                ) : (
                  <div key={d} className="heatmap__day heatmap__day--pad" />
                ),
              )}
            </div>
          </div>
        ))}
      </div>
      {tip && (
        <div className={`heatmap__tip${tip.flip ? ' heatmap__tip--flip' : ''}`} style={{ left: tip.x, top: tip.y }} aria-hidden="true">
          <span className="heatmap__tip-date">{formatDay(tip.cell.date, Number(today.slice(0, 4)))}</span>
          {tip.cell.sessions.length ? (
            tip.cell.sessions.map((s) => (
              <span key={s.id} className="heatmap__tip-line">
                {sessionLabel(s)}
              </span>
            ))
          ) : (
            <span className="heatmap__tip-line heatmap__tip-line--quiet">{tip.cell.state === 'future' ? 'Upcoming' : 'Rest day'}</span>
          )}
          <span className="heatmap__tip-cta">CLICK FOR DETAILS</span>
        </div>
      )}
    </div>
  )
}
