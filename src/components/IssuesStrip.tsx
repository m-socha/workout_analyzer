import type { Issue } from '../data/model'

export function IssuesStrip({ issues, sheetUrl }: { issues: Issue[]; sheetUrl: string }) {
  if (issues.length === 0) return null
  return (
    <details className="issues">
      <summary>
        <span className="issues__badge">{issues.length}</span>
        {issues.length === 1 ? 'row in the sheet needs attention' : 'rows in the sheet need attention'}
      </summary>
      <ul>
        {issues.map((i, n) => (
          <li key={n}>
            <span className="issues__where">
              {i.tab}
              {i.row ? ` · row ${i.row}` : ''}
            </span>
            {i.message}
          </li>
        ))}
      </ul>
      <p>
        Fix the row in the <a href={sheetUrl}>sheet</a>, or add a new movement to <code>src/data/catalog.ts</code>.
      </p>
    </details>
  )
}
