import { useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { formatDay } from '../data/dates'
import { sessionLabel, type Calendar, type DayCell } from '../view/calendar'

const DAY_NUMBERS = Array.from({ length: 31 }, (_, i) => i + 1)
/** Day numbers still shown when the grid is phone-narrow. */
const MAJOR_DAYS = new Set([1, 5, 10, 15, 20, 25, 30])

function cellClass(cell: DayCell): string {
  const classes = ['heatmap__day', `heatmap__day--${cell.state}`]
  if (cell.weekend) classes.push('heatmap__day--weekend')
  if (cell.outOfRange) classes.push('heatmap__day--out')
  if (cell.dimmed) classes.push('heatmap__day--dimmed')
  if (cell.highlighted) classes.push('heatmap__day--hit')
  return classes.join(' ')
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
}

export function Heatmap({ calendar, summary }: Props) {
  const box = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState<Tip | null>(null)

  const onOver = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-m]')
    const cell = el ? calendar.months[Number(el.dataset.m)].days[Number(el.dataset.d)] : null
    if (!el || !cell || !box.current) return setTip(null)
    const outer = box.current.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    const x = r.left - outer.left + r.width / 2
    setTip({ cell, x, y: r.top - outer.top, flip: x > outer.width - 200 })
  }

  return (
    <div className="heatmap" ref={box} role="img" aria-label={summary} onMouseLeave={() => setTip(null)}>
      <div className="heatmap__grid" aria-hidden="true" onMouseOver={onOver}>
        <span />
        {DAY_NUMBERS.map((d) => (
          <span key={d} className={`heatmap__daynum${MAJOR_DAYS.has(d) ? '' : ' heatmap__daynum--minor'}`}>
            {d}
          </span>
        ))}
        {calendar.months.map((month, m) => (
          <div key={month.label} className="heatmap__row">
            <span className="heatmap__month">{month.label}</span>
            {month.days.map((cell, d) =>
              cell ? (
                <div
                  key={d}
                  data-m={m}
                  data-d={d}
                  className={cellClass(cell)}
                  style={{ '--d': d, background: cell.state === 'active' ? cell.background : undefined } as CSSProperties}
                />
              ) : (
                <div key={d} className="heatmap__day heatmap__day--pad" />
              ),
            )}
          </div>
        ))}
      </div>
      {tip && (
        <div className={`heatmap__tip${tip.flip ? ' heatmap__tip--flip' : ''}`} style={{ left: tip.x, top: tip.y }} aria-hidden="true">
          <span className="heatmap__tip-date">{formatDay(tip.cell.date)}</span>
          {tip.cell.sessions.length ? (
            tip.cell.sessions.map((s) => (
              <span key={s.id} className="heatmap__tip-line">
                {sessionLabel(s)}
              </span>
            ))
          ) : (
            <span className="heatmap__tip-line heatmap__tip-line--quiet">{tip.cell.state === 'future' ? 'Upcoming' : 'Rest day'}</span>
          )}
        </div>
      )}
    </div>
  )
}
