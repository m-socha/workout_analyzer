import type { MovementDetail } from '../view/movements'

interface Props {
  query: string
  onQuery: (query: string) => void
  /** Enter in the search box: pick the best match. */
  onSubmit: () => void
  detail: MovementDetail | null
  rangeLabel: string
  onClear: () => void
}

export function LookupPanel({ query, onQuery, onSubmit, detail, rangeLabel, onClear }: Props) {
  return (
    <aside className="lookup" aria-label="Movement lookup">
      <form
        className="lookup__search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          onSubmit()
        }}
      >
        <label htmlFor="lookup-q" className="eyebrow">
          LOOKUP
        </label>
        <input
          id="lookup-q"
          type="search"
          placeholder="type a movement…"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
      </form>

      {detail ? (
        <div className="lookup__detail" aria-live="polite">
          <div className="lookup__heading">
            <div className="lookup__titles">
              <span className="lookup__flag">● HIGHLIGHTED ON CALENDAR</span>
              <span className="lookup__name">
                <span className={detail.neutral ? 'dot dot--hollow' : 'dot'} style={{ background: detail.color }} />
                {detail.name}
              </span>
            </div>
            <button type="button" className="ghost-button" onClick={onClear}>
              CLEAR
            </button>
          </div>
          <dl className="lookup__facts">
            <div>
              <dt>TIMES · {rangeLabel}</dt>
              <dd className="lookup__big">{detail.inRange}</dd>
            </div>
            <div>
              <dt>LAST DONE</dt>
              <dd className="lookup__big">{detail.lastAgo}</dd>
            </div>
            <div>
              <dt>FIRST</dt>
              <dd>{detail.first}</dd>
            </div>
            <div>
              <dt>AVG GAP</dt>
              <dd>{detail.avgGap}</dd>
            </div>
          </dl>
          {detail.allTime !== detail.inRange && <p className="lookup__note">{detail.allTime} times all time</p>}
        </div>
      ) : (
        <p className="lookup__hint">Pick a movement from the table or search for one. Every day you did it lights up on the calendar.</p>
      )}
    </aside>
  )
}
