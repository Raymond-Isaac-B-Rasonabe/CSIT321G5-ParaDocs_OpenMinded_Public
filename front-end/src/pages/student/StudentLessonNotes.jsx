import { useStudentData } from '../../hooks/useStudentData'
import { PageHeader, PageState } from '../../components/student/Parts'
import { fileKind, formatShort, safeUrl } from '../../lib/student'

export default function StudentLessonNotes() {
  const { loading, error, data } = useStudentData()
  if (loading || error || !data.section) {
    return <PageState loading={loading} error={error} empty={!loading && !error} />
  }

  const { section, notes } = data

  return (
    <div>
      <PageHeader title="Lesson notes" section={section} />

      <div className="mt-4 overflow-x-auto rounded-xl border border-lavender">
        <table className="w-full min-w-[420px] text-left text-sm">
          <thead className="bg-wash text-xs text-muted">
            <tr>
              <th className="px-4 py-2.5 font-medium">Title</th>
              <th className="px-4 py-2.5 font-medium">Uploaded</th>
              <th className="px-4 py-2.5">
                <span className="sr-only">Download</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {notes.length === 0 && (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-xs text-muted">
                  No lesson notes yet.
                </td>
              </tr>
            )}
            {notes.map((n) => {
              const href = safeUrl(n.fileUrl)
              return (
                <tr key={n.id} className="border-t border-lavender/60">
                  <td className="px-4 py-3 text-navy">
                    <span className="mr-2 rounded bg-wash px-1.5 py-0.5 text-[11px] font-semibold text-iris-dark">
                      {fileKind(n.fileUrl)}
                    </span>
                    {n.title}
                  </td>
                  <td className="px-4 py-3 text-xs text-iris-dark">{formatShort(n.uploadedAt)}</td>
                  <td className="px-4 py-3 text-right text-xs">
                    {href ? (
                      <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-iris-dark underline"
                      >
                        Download
                      </a>
                    ) : (
                      <span className="text-muted">—</span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}