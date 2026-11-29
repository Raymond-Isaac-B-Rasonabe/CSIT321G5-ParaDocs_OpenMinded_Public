import { useState } from 'react'
import { useStudentData } from '../../hooks/useStudentData'
import { PageHeader, PageState, StatBox } from '../../components/student/Parts'
import { PASS_MARK, formatShort, matchesType } from '../../lib/student'
import { mean, round } from '../../utils'

const TABS = [
  ['all', 'All'],
  ['quiz', 'Quizzes'],
  ['activity', 'Activities'],
  ['exam', 'Exams'],
]

export default function MyScores() {
  const { loading, error, data } = useStudentData()
  const [tab, setTab] = useState('all')

  if (loading || error || !data.section) {
    return <PageState loading={loading} error={error} empty={!loading && !error} />
  }

  const { section, rows } = data
  const average = rows.length ? `${round(mean(rows.map((r) => r.pct)))}%` : '—'
  const best = rows.length ? `${Math.round(Math.max(...rows.map((r) => r.pct)))}%` : '—'
  const shown = rows.filter((r) => matchesType(r, tab))

  return (
    <div>
      <PageHeader title="My Scores" section={section} />

      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatBox tone="wash" label="Average" value={average} />
        <StatBox tone="wash" label="Best score" value={best} />
        <StatBox tone="wash" label="Assessments" value={rows.length} />
      </div>

      <div
        role="tablist"
        aria-label="Filter scores"
        className="mt-4 grid grid-cols-4 rounded-lg bg-wash p-0.5"
      >
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={`rounded-md py-2 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris ${
              tab === key ? 'bg-iris text-white' : 'text-iris-dark'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto rounded-xl border border-lavender">
        <table className="w-full min-w-[520px] text-left text-sm">
          <thead className="bg-wash text-xs text-muted">
            <tr>
              <th className="px-4 py-2.5 font-medium">Assessment</th>
              <th className="px-4 py-2.5 font-medium">Topic · date</th>
              <th className="px-4 py-2.5 font-medium">Score</th>
              <th className="px-4 py-2.5 font-medium">Result</th>
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-xs text-muted">
                  No scores here yet.
                </td>
              </tr>
            )}
            {shown.map((r) => (
              <tr key={r.id} className="border-t border-lavender/60">
                <td className="px-4 py-3 font-semibold text-navy">{r.title}</td>
                <td className="px-4 py-3 text-xs text-iris-dark">
                  {[r.topic, formatShort(r.date)].filter(Boolean).join(' · ')}
                </td>
                <td className="px-4 py-3 font-semibold text-navy">
                  {r.score}/{r.max}
                </td>
                <td className="px-4 py-3">
                  {r.pct < PASS_MARK ? (
                    <span className="rounded-full bg-lavender px-2.5 py-0.5 text-xs font-medium text-navy">
                      Needs practice
                    </span>
                  ) : (
                    <span className="text-xs text-iris-dark">Good</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}