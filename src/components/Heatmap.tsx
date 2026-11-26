import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react'
import { formatDay } from '../data/dates'
import { sessionLabel, type Calendar, type DayCell } from '../view/calendar'

const WEEKDAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', '']

function cellClass(cell: DayCell): string {
  const classes = ['heatmap__day', `heatmap__day--${cell.state}`]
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
  const scroller = useRef<HTMLDivElement>(null)
  const [tip, setTip] = useState<Tip | null>(null)

  // On narrow screens the grid scrolls sideways; start at the recent weeks.
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = el.scrollWidth
  }, [])

  const onOver = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest<HTMLElement>('[data-i]')
    const cell = el ? calendar.cells[Number(el.dataset.i)] : null
    if (!el || !cell || !box.current) return setTip(null)
    const outer = box.current.getBoundingClientRect()
    const r = el.getBoundingClientRect()
    const x = r.left - outer.left + r.width / 2
    setTip({ cell, x, y: r.top - outer.top, flip: x > outer.width - 200 })
  }

  const grid = { '--weeks': calendar.weeks } as CSSProperties
  return (
    <div className="heatmap" ref={box} role="img" aria-label={summary} onMouseLeave={() => setTip(null)}>
      <div className="heatmap__scroll" ref={scroller} onScroll={() => setTip(null)}>
        <div className="heatmap__inner" style={grid}>
          <div className="heatmap__months" aria-hidden="true">
            {calendar.months.map((m) => (
              <span key={m.label} style={{ gridColumn: m.week + 2 }}>
                {m.label}
              </span>
            ))}
          </div>
          <div className="heatmap__grid" aria-hidden="true" onMouseOver={onOver}>
            {WEEKDAY_LABELS.map((label, i) => (
              <span key={i} className="heatmap__weekday">
                {label}
              </span>
            ))}
            {calendar.cells.map((cell, i) =>
              cell ? (
                <div
                  key={cell.date}
                  data-i={i}
                  className={cellClass(cell)}
                  style={{ '--w': Math.floor(i / 7), background: cell.state === 'active' ? cell.background : undefined } as CSSProperties}
                />
              ) : (
                <div key={`pad-${i}`} className="heatmap__day heatmap__day--pad" />
              ),
            )}
          </div>
        </div>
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
