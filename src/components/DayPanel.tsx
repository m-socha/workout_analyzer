import { useEffect, useRef, type KeyboardEvent } from 'react'
import { formatDay } from '../data/dates'
import type { DayDetail } from '../view/day'

interface Props {
  detail: DayDetail
  isFuture: boolean
  onClose: () => void
  onGo: (date: string) => void
  onPickMovement: (id: string) => void
}

export function DayPanel({ detail, isFuture, onClose, onGo, onPickMovement }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft' && detail.prev) onGo(detail.prev)
    if (e.key === 'ArrowRight' && detail.next) onGo(detail.next)
  }

  return (
    <dialog
      ref={ref}
      className="day"
      aria-labelledby="day-title"
      onClose={onClose}
      onKeyDown={onKeyDown}
      // A click on the backdrop lands on the dialog element itself.
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="day__inner">
        <header className="day__head">
          <div className="day__titles">
            <span className="eyebrow">{detail.date.slice(0, 4)} · DAY LOG</span>
            {/* Focus lands on the heading, not the close button, when the panel opens. */}
            <h2 id="day-title" className="day__title" tabIndex={-1} autoFocus>
              {formatDay(detail.date)}
            </h2>
          </div>
          <button type="button" className="ghost-button" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>

        <nav className="day__nav" aria-label="Other workout days">
          <button type="button" className="ghost-button" disabled={!detail.prev} onClick={() => detail.prev && onGo(detail.prev)}>
            ‹ PREV
          </button>
          <span className="day__hint">← → between workouts</span>
          <button type="button" className="ghost-button" disabled={!detail.next} onClick={() => detail.next && onGo(detail.next)}>
            NEXT ›
          </button>
        </nav>

        {detail.sessions.length === 0 && <p className="day__empty">{isFuture ? 'Nothing logged yet.' : 'Rest day.'}</p>}

        {detail.sessions.map((s) => (
          <section key={s.id} className="day__session" aria-label={`${s.activity} at ${s.gym}`}>
            <div className="day__session-head">
              <span className="day__swatch" style={{ background: s.color }} />
              <span className="day__activity">{s.activity}</span>
              <span className="day__gym">{s.gym}</span>
            </div>
            <ol className="day__entries">
              {s.entries.map((e, i) => (
                <li key={i}>
                  <button type="button" className="day__entry" onClick={() => onPickMovement(e.movementId)} title="Highlight on calendar">
                    <span className={e.neutral ? 'dot dot--hollow' : 'dot'} style={{ background: e.color }} />
                    <span className="day__entry-name">{e.name}</span>
                    {e.sets !== undefined && <span className="day__sets">{e.sets} sets</span>}
                  </button>
                  {e.notes && <p className="day__notes">{e.notes}</p>}
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </dialog>
  )
}
