// Pure helpers for the student pages (no React in here, so they are easy to test).

export const PASS_MARK = 60 // below this a score "needs practice" / a topic needs review

const DAY = 24 * 60 * 60 * 1000

// Accepts "2026-11-24" (LocalDate) or "2026-11-24T10:00:00" (LocalDateTime).
export function toDate(value) {
  if (!value) return null
  const d = new Date(value.length === 10 ? `${value}T00:00:00` : value)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatShort(value) {
  const d = toDate(value)
  return d ? d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''
}

export function sectionLabel(section) {
  if (!section) return ''
  return [section.courseCode, section.sectionName && `Section ${section.sectionName}`]
    .filter(Boolean)
    .join(' · ')
}

export function isRecent(value, days = 7, now = new Date()) {
  const d = toDate(value)
  return !!d && now - d <= days * DAY
}

// Average percentage per topic. "All topics" style assessments (e.g. a midterm)
// are left out because they don't belong to a single topic.
export function topicMastery(rows) {
  const byTopic = new Map()
  for (const r of rows) {
    if (!r.topic || /^all\b/i.test(r.topic)) continue
    const t = byTopic.get(r.topic) ?? { topic: r.topic, score: 0, max: 0 }
    t.score += r.score
    t.max += r.max
    byTopic.set(r.topic, t)
  }
  return [...byTopic.values()]
    .map((t) => ({ topic: t.topic, pct: t.max ? (t.score / t.max) * 100 : 0 }))
    .sort((a, b) => a.topic.localeCompare(b.topic, undefined, { numeric: true }))
}

// Only http(s) links are allowed, so a bad file_url can't run script in the page.
export function safeUrl(url) {
  return /^https?:\/\//i.test(url ?? '') ? url : null
}

export function fileKind(url) {
  const ext = (url ?? '').split(/[?#]/)[0].split('.').pop().toLowerCase()
  if (ext === 'pdf') return 'PDF'
  if (ext === 'doc' || ext === 'docx') return 'DOC'
  if (ext === 'ppt' || ext === 'pptx') return 'PPT'
  return 'FILE'
}

// key: 'all' | 'quiz' | 'activity' | 'exam'
export function matchesType(row, key) {
  return key === 'all' || (row.type ?? '').toLowerCase().startsWith(key)
}

// Turns the raw lists from the backend into what the student pages need.
export function buildStudentData(
  userId,
  { enrollments, assessments, scores, announcements, notes },
  now = new Date(),
) {
  const mine = enrollments.filter((e) => e.student?.id === userId)
  const sectionIds = new Set(mine.map((e) => e.section?.id))
  const inSection = (x) => sectionIds.has(x.section?.id)

  const rows = scores
    .filter(
      (s) =>
        s.student?.id === userId && s.score != null && s.assessment && inSection(s.assessment),
    )
    .map((s) => {
      const a = s.assessment
      const max = a.maxScore || 0
      return {
        id: s.id,
        title: a.title,
        type: a.type,
        topic: a.topic,
        date: a.dateGiven,
        score: s.score,
        max,
        pct: max ? (s.score / max) * 100 : 0,
      }
    })
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))

  // "Due soon" = assessments in the student's section dated within the next 7 days.
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const dueSoon = assessments.filter(inSection).filter((a) => {
    const d = toDate(a.dateGiven)
    return d && d >= today && d - today <= 7 * DAY
  }).length

  const newest = (field) => (a, b) => (b[field] ?? '').localeCompare(a[field] ?? '')

  return {
    section: mine[0]?.section ?? null,
    rows,
    dueSoon,
    announcements: announcements.filter(inSection).sort(newest('postedAt')),
    notes: notes.filter(inSection).sort(newest('uploadedAt')),
  }
}