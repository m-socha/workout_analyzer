import { useWorkouts } from './data/useWorkouts'

export default function App() {
  const { model, loading, error } = useWorkouts()

  return (
    <main className="page">
      <h1 className="title">Training telemetry</h1>
      {loading && !model && <p>Loading…</p>}
      {error && <p>Couldn't load the sheet: {error}</p>}
      {model && (
        <pre>
          {model.sessions.length} sessions, {model.movements.size} movements, {model.issues.length} issues
          {'\n'}
          {model.issues.map((i) => `${i.tab}${i.row ? ` row ${i.row}` : ''}: ${i.message}`).join('\n')}
        </pre>
      )}
    </main>
  )
}
