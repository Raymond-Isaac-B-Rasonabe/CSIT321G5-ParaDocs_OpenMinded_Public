import { sectionLabel } from '../../lib/student'

export function PageHeader({ title, section }) {
  return (
    <header>
      <h1 className="text-[26px] leading-tight font-bold text-navy">{title}</h1>
      {section && <p className="text-xs text-iris">{sectionLabel(section)}</p>}
    </header>
  )
}

const TONES = {
  lavender: 'bg-lavender/80',
  wash: 'bg-wash',
}

export function StatBox({ label, value, tone = 'lavender' }) {
  return (
    <div className={`rounded-xl px-4 py-3 ${TONES[tone]}`}>
      <p className="text-xs text-iris-dark">{label}</p>
      <p className="mt-1 text-3xl font-bold text-navy">{value}</p>
    </div>
  )
}

export function PageState({ loading, error, empty }) {
  if (loading) return <p className="text-sm text-muted">Loading…</p>
  if (error) {
    return (
      <p role="alert" className="text-sm text-red-700">
        We couldn’t load your data. {error}
      </p>
    )
  }
  if (empty) {
    return (
      <p className="text-sm text-navy">
        You’re not enrolled in a section yet. Ask your teacher to add you.
      </p>
    )
  }
  return null
}