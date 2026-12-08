import { useStudentData } from '../../hooks/useStudentData'
import { PageHeader, PageState } from '../../components/student/Parts'
import { formatShort, isRecent } from '../../lib/student'

export default function StudentAnnouncements() {
  const { loading, error, data } = useStudentData()
  if (loading || error || !data.section) {
    return <PageState loading={loading} error={error} empty={!loading && !error} />
  }

  const { section, announcements } = data

  return (
    <div>
      <PageHeader title="Announcements" section={section} />

      {announcements.length === 0 ? (
        <p className="mt-5 text-sm text-muted">No announcements yet.</p>
      ) : (
        <ul className="mt-5 space-y-2.5">
          {announcements.map((a) => {
            const isNew = isRecent(a.postedAt)
            return (
              <li
                key={a.id}
                className={`rounded-xl border border-lavender px-4 py-3 ${
                  isNew ? 'bg-wash' : 'bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <p className="flex items-center gap-2 text-sm font-bold text-navy">
                    {a.title}
                    {isNew && (
                      <span className="rounded-full bg-lavender px-2 py-0.5 text-[11px] font-medium text-navy">
                        New
                      </span>
                    )}
                  </p>
                  <p className="shrink-0 text-xs text-muted">{formatShort(a.postedAt)}</p>
                </div>
                {a.body && <p className="mt-0.5 text-xs text-iris-dark">{a.body}</p>}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}