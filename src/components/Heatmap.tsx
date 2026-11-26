import type { CSSProperties } from 'react'
import type { Calendar, DayCell } from '../view/calendar'

const WEEKDAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', '']

function cellClass(cell: DayCell): string {
  const classes = ['heatmap__day', `heatmap__day--${cell.state}`]
  if (cell.outOfRange) classes.push('heatmap__day--out')
  if (cell.dimmed) classes.push('heatmap__day--dimmed')
  if (cell.highlighted) classes.push('heatmap__day--hit')
  return classes.join(' ')
}

interface Props {
  calendar: Calendar
  summary: string
}

export function Heatmap({ calendar, summary }: Props) {
  const grid = { '--weeks': calendar.weeks } as CSSProperties
  return (
    <div className="heatmap" role="img" aria-label={summary}>
      <div className="heatmap__scroll">
        <div className="heatmap__inner" style={grid}>
          <div className="heatmap__months" aria-hidden="true">
            {calendar.months.map((m) => (
              <span key={m.label} style={{ gridColumn: m.week + 2 }}>
                {m.label}
              </span>
            ))}
          </div>
          <div className="heatmap__grid" aria-hidden="true">
            {WEEKDAY_LABELS.map((label, i) => (
              <span key={i} className="heatmap__weekday">
                {label}
              </span>
            ))}
            {calendar.cells.map((cell, i) =>
              cell ? (
                <div
                  key={cell.date}
                  className={cellClass(cell)}
                  style={cell.state === 'active' ? { background: cell.background } : undefined}
                  title={cell.label}
                />
              ) : (
                <div key={`pad-${i}`} className="heatmap__day heatmap__day--pad" />
              ),
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
