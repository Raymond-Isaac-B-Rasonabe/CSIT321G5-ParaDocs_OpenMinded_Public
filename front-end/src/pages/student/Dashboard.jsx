import { Link } from 'react-router'
import { useStudentData } from '../../hooks/useStudentData'
import { PageHeader, PageState, StatBox } from '../../components/student/Parts'
import { PASS_MARK, formatShort, topicMastery } from '../../lib/student'
import { mean, round } from '../../utils'

export default function StudentDashboard() {
  const { loading, error, data } = useStudentData()
  if (loading || error || !data.section) {
    return <PageState loading={loading} error={error} empty={!loading && !error} />
  }

  const { section, rows, dueSoon, announcements } = data
  const average = rows.length ? round(mean(rows.map((r) => r.pct))) : null
  const mastery = topicMastery(rows)
  const toReview = mastery.filter((t) => t.pct < PASS_MARK).length
  const recent = rows.slice(0, 3)
  const latest = announcements[0]

  return (
    <div>
      <PageHeader title="My Dashboard" section={section} />

      <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <StatBox label="My average" value={average ?? '—'} />
        <StatBox label="Due soon" value={dueSoon} />
        <StatBox label="Topics to review" value={toReview} />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-lavender p-4">
          <h2 className="text-sm font-bold text-navy">Topic mastery</h2>
          {mastery.length === 0 ? (
            <p className="mt-3 text-xs text-muted">No scores yet.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {mastery.map((t) => (
                <li key={t.topic}>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-muted">{t.topic}</span>
                    <span className="font-bold text-navy">{Math.round(t.pct)}%</span>
                  </div>
                  <div
                    className="mt-1 h-2.5 rounded-full bg-wash"
                    role="progressbar"
                    aria-label={`${t.topic} mastery`}
                    aria-valuenow={Math.round(t.pct)}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="h-full rounded-full bg-iris"
                      style={{ width: `${Math.min(100, t.pct)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-lavender p-4">
          <h2 className="text-sm font-bold text-navy">Recent scores</h2>
          {recent.length === 0 ? (
            <p className="mt-3 text-xs text-muted">No scores yet.</p>
          ) : (
            <ul className="mt-3 space-y-3">
              {recent.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold text-navy">{r.title}</p>
                    <p className="text-xs text-muted">
                      {[r.topic, formatShort(r.date)].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-navy">
                    {r.score}/{r.max}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/student/scores"
            className="mt-3 inline-block text-xs font-semibold text-iris-dark underline"
          >
            View all scores
          </Link>
        </section>
      </div>

      <section className="mt-6 rounded-xl bg-lavender px-5 py-4">
        <p className="text-xs text-iris-dark">Latest announcement</p>
        {latest ? (
          <>
            <p className="mt-1 text-sm font-bold text-navy">{latest.title}</p>
            {latest.body && <p className="mt-0.5 text-sm text-navy">{latest.body}</p>}
          </>
        ) : (
          <p className="mt-1 text-sm text-navy">No announcements yet.</p>
        )}
      </section>
    </div>
  )
}