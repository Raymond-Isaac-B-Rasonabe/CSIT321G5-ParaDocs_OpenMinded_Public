import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { createTeacherStudentsDemoData } from '../../lib/teacherDemoData';
import { mean, round } from '../../utils';

const FILTERS = [
  ['all', 'All'],
  ['at-risk', 'At risk'],
  ['watch', 'Watch'],
  ['on-track', 'On track'],
];

function getStatus(average) {
  if (average === null) return { key: 'no-data', label: 'No scores' };
  if (average < 65) return { key: 'at-risk', label: 'At risk' };
  if (average < 75) return { key: 'watch', label: 'Watch' };
  return { key: 'on-track', label: 'On track' };
}

function formatLastLogin(value) {
  if (!value) return 'No login yet';
  const timestamp = new Date(value).getTime();
  if (Number.isNaN(timestamp)) return 'Last login unavailable';
  const days = Math.max(0, Math.floor((Date.now() - timestamp) / 86400000));
  if (days === 0) return 'Last login Today';
  return `Last login ${days} day${days === 1 ? '' : 's'} ago`;
}

function assessmentTime(assessment) {
  const time = new Date(`${assessment.dateGiven ?? ''}T00:00:00`).getTime();
  return Number.isNaN(time) ? 0 : time;
}

function makeStudentRows(section, enrollments, assessments, scores, logins) {
  const sectionAssessments = assessments.filter(
    (assessment) => String(assessment.section?.id) === String(section.id),
  );
  return enrollments
    .filter(
      (enrollment) =>
        String(enrollment.section?.id) === String(section.id) &&
        enrollment.student,
    )
    .map((enrollment) => {
      const student = enrollment.student;
      const studentScores = scores
        .filter(
          (score) =>
            String(score.student?.id) === String(student.id) &&
            sectionAssessments.some(
              (assessment) =>
                String(assessment.id) === String(score.assessment?.id),
            ),
        )
        .sort((a, b) => assessmentTime(a.assessment) - assessmentTime(b.assessment));
      const scorePercents = studentScores
        .filter(
          (score) =>
            Number.isFinite(score.score) &&
            Number.isFinite(score.assessment?.maxScore) &&
            score.assessment.maxScore > 0,
        )
        .map((score) => (score.score / score.assessment.maxScore) * 100);
      const average = scorePercents.length ? mean(scorePercents) : null;
      const studentLogins = logins
        .filter((login) => String(login.student?.id) === String(student.id))
        .map((login) => login.loginTime)
        .filter(Boolean)
        .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
      const lastLogin = studentLogins.at(-1) ?? null;
      const weekAgo = Date.now() - 7 * 86400000;
      const loginsThisWeek = studentLogins.filter(
        (loginTime) => new Date(loginTime).getTime() >= weekAgo,
      ).length;
      const history = studentScores
        .filter(
          (score) =>
            Number.isFinite(score.score) &&
            Number.isFinite(score.assessment?.maxScore) &&
            score.assessment.maxScore > 0,
        )
        .slice(-4)
        .map((score) => ({
          title: score.assessment.title,
          percent: (score.score / score.assessment.maxScore) * 100,
        }));
      const topicScores = new Map();
      for (const score of studentScores) {
        const scoreTopic = score.assessment?.topic;
        if (!scoreTopic || !Number.isFinite(score.score)) continue;
        const maxScore = score.assessment.maxScore;
        if (!Number.isFinite(maxScore) || maxScore <= 0) continue;
        const values = topicScores.get(scoreTopic) ?? [];
        values.push((score.score / maxScore) * 100);
        topicScores.set(scoreTopic, values);
      }
      const topicToReview =
        [...topicScores.entries()]
          .map(([name, values]) => ({ name, average: mean(values) }))
          .sort((a, b) => a.average - b.average)[0]?.name ?? '—';
      const status = getStatus(average);
      const recentLowScores = history.filter((score) => score.percent < 70).length;
      const reason =
        status.key === 'at-risk'
          ? `Low in ${topicToReview}; ${recentLowScores} recent score${recentLowScores === 1 ? '' : 's'} below 70%.`
          : status.key === 'watch'
            ? `Scores are near the support range. Logged in ${loginsThisWeek} time${loginsThisWeek === 1 ? '' : 's'} this week.`
            : 'Recent assessment scores are on track.';

      return {
        student,
        average,
        status,
        lastLogin,
        loginsThisWeek,
        history,
        topicToReview,
        reason,
      };
    })
    .sort((a, b) => a.student.fullName.localeCompare(b.student.fullName));
}

function statusClass(statusKey) {
  if (statusKey === 'at-risk') return 'bg-lavender text-navy';
  if (statusKey === 'watch') return 'bg-wash text-iris-dark';
  return '';
}

export default function TeacherStudents() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [version, setVersion] = useState(0);
  const [sectionId, setSectionId] = useState('');
  const [filter, setFilter] = useState('all');
  const [selectedStudentId, setSelectedStudentId] = useState('');

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.list('sections'),
      api.list('enrollments'),
      api.list('assessments'),
      api.list('scores'),
      api.list('login-activities'),
    ])
      .then((result) => {
        if (ignore) return;
        const hasTeacherSection = result[0].some(
          (section) => String(section.teacher?.id) === String(user.id),
        );
        if (!hasTeacherSection) {
          setData(createTeacherStudentsDemoData(user.id));
          setPreviewMode(true);
          return;
        }
        setData(result);
        setPreviewMode(false);
      })
      .catch((e) => {
        if (ignore) return;
        console.warn('Students API unavailable; using preview data.', e);
        setData(createTeacherStudentsDemoData(user.id));
        setPreviewMode(true);
      });
    return () => {
      ignore = true;
    };
  }, [user.id, version]);

  if (!data) return <p className="text-sm text-slate-600">Loading students…</p>;

  const [sections, enrollments, assessments, scores, logins] = data;
  const teacherSections = sections.filter(
    (section) => String(section.teacher?.id) === String(user.id),
  );
  const section =
    teacherSections.find((item) => String(item.id) === sectionId) ??
    teacherSections[0] ??
    null;
  const students = section
    ? makeStudentRows(section, enrollments, assessments, scores, logins)
    : [];
  const visibleStudents =
    filter === 'all'
      ? students
      : students.filter((student) => student.status.key === filter);
  const selectedStudent =
    visibleStudents.find(
      (student) => String(student.student.id) === selectedStudentId,
    ) ??
    visibleStudents[0] ??
    null;
  const chartMax = Math.max(
    ...(selectedStudent?.history.map((item) => item.percent) ?? []),
    1,
  );

  return (
    <div className="mx-auto w-full max-w-7xl">
      <header className="mb-5">
        <h1 className="text-3xl font-bold tracking-tight text-navy">Students</h1>
        {section ? (
          <div className="mt-1 flex flex-wrap items-center gap-3">
            <p className="text-sm font-medium text-iris">
              {section.courseCode} · Section {section.sectionName} · {students.length} students
            </p>
            {teacherSections.length > 1 && (
              <>
                <label className="sr-only" htmlFor="students-section">
                  Select class section
                </label>
                <select
                  id="students-section"
                  value={section.id}
                  onChange={(event) => {
                    setSectionId(event.target.value);
                    setSelectedStudentId('');
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                >
                  {teacherSections.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.courseCode} · {item.sectionName} ({item.term})
                    </option>
                  ))}
                </select>
              </>
            )}
          </div>
        ) : (
          <p className="mt-1 text-sm text-slate-500">
            There are no classes assigned to your account yet.
          </p>
        )}
      </header>

      {previewMode && (
        <div
          role="status"
          className="mb-4 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <p>
            Preview mode: no class data is available for this account, so these
            sample students and scores are not real records.
          </p>
          <button
            type="button"
            onClick={() => setVersion((current) => current + 1)}
            className="shrink-0 rounded-lg border border-amber-400 px-3 py-1.5 font-semibold hover:bg-amber-100"
          >
            Retry connection
          </button>
        </div>
      )}

      {section && (
        <>
          <div
            role="tablist"
            aria-label="Filter students by status"
            className="mb-4 grid grid-cols-4 rounded-xl bg-wash p-1"
          >
            {FILTERS.map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={filter === key}
                onClick={() => setFilter(key)}
                className={`rounded-lg py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris ${
                  filter === key ? 'bg-iris text-white' : 'text-navy hover:bg-white/70'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-[1.05fr_0.95fr]">
            <section
              aria-label="Student roster"
              className="overflow-x-auto rounded-2xl border border-lavender"
            >
              <table className="w-full min-w-[400px] border-collapse text-left text-sm">
                <thead className="bg-wash text-xs text-muted">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Student</th>
                    <th scope="col" className="px-4 py-3 text-center font-medium">Avg</th>
                    <th scope="col" className="px-4 py-3 text-center font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {visibleStudents.map((item) => {
                    const selected =
                      String(item.student.id) ===
                      String(selectedStudent?.student.id);
                    return (
                      <tr
                        key={item.student.id}
                        tabIndex={0}
                        aria-label={`View ${item.student.fullName}`}
                        onClick={() => setSelectedStudentId(String(item.student.id))}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault();
                            setSelectedStudentId(String(item.student.id));
                          }
                        }}
                        className={`cursor-pointer border-t border-lavender/60 focus-visible:outline-2 focus-visible:outline-iris ${
                          selected ? 'bg-wash' : 'bg-white hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-4 py-3">
                          <span className="font-medium text-navy">
                            {item.student.fullName}
                          </span>
                          <span className="mt-0.5 block text-xs text-muted">
                            {formatLastLogin(item.lastLogin)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center font-medium text-navy">
                          {item.average === null ? '—' : `${Math.round(item.average)}%`}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {item.status.key === 'on-track' ||
                          item.status.key === 'no-data' ? (
                            <span className="text-xs text-iris-dark">
                              {item.status.label}
                            </span>
                          ) : (
                            <span
                              className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(item.status.key)}`}
                            >
                              {item.status.label}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {visibleStudents.length === 0 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-8 text-center text-sm text-slate-500">
                        No students match this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </section>

            {selectedStudent ? (
              <section
                aria-labelledby="student-detail-heading"
                className="rounded-2xl border border-lavender p-4 sm:p-5"
              >
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <h2
                      id="student-detail-heading"
                      className="text-lg font-semibold text-navy"
                    >
                      {selectedStudent.student.fullName}
                    </h2>
                    <p className="mt-0.5 text-xs text-muted">
                      Why this student is shown
                    </p>
                  </div>
                  {selectedStudent.status.key !== 'on-track' &&
                    selectedStudent.status.key !== 'no-data' && (
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${statusClass(selectedStudent.status.key)}`}
                      >
                        {selectedStudent.status.label}
                      </span>
                    )}
                </header>

                <p className="mt-4 text-sm leading-5 text-slate-700">
                  {selectedStudent.reason}
                  {selectedStudent.lastLogin
                    ? ` Last login ${formatLastLogin(selectedStudent.lastLogin).replace('Last login ', '').toLowerCase()}.`
                    : ''}
                </p>

                <div className="mt-5">
                  <p className="mb-2 text-xs font-medium text-muted">
                    Last {selectedStudent.history.length || 4} assessments (%)
                  </p>
                  {selectedStudent.history.length ? (
                    <div
                      role="img"
                      aria-label={`Recent scores: ${selectedStudent.history.map((score) => `${round(score.percent)}%`).join(', ')}`}
                      className="flex h-32 items-end justify-around gap-2 border-b border-slate-200 px-1"
                    >
                      {selectedStudent.history.map((score, index) => (
                        <div
                          key={`${score.title}-${index}`}
                          className="flex h-full flex-1 flex-col items-center justify-end"
                        >
                          <span className="mb-1 text-xs font-medium text-navy">
                            {Math.round(score.percent)}
                          </span>
                          <div
                            className={`w-full max-w-12 rounded-t-md ${
                              score.percent < 65 ? 'bg-lavender' : 'bg-iris'
                            }`}
                            style={{
                              height: `${Math.max((score.percent / chartMax) * 72, 8)}px`,
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                      No assessment scores yet.
                    </p>
                  )}
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-lavender p-3">
                    <p className="text-xs font-medium text-iris-dark">Topic to review</p>
                    <p className="mt-1 font-semibold text-navy">
                      {selectedStudent.topicToReview}
                    </p>
                  </div>
                  <div className="rounded-xl bg-lavender p-3">
                    <p className="text-xs font-medium text-iris-dark">Logins this week</p>
                    <p className="mt-1 font-semibold text-navy">
                      {selectedStudent.loginsThisWeek}
                    </p>
                  </div>
                </div>
              </section>
            ) : (
              <section className="rounded-2xl border border-lavender p-5 text-sm text-slate-600">
                Select a student to see their recent progress.
              </section>
            )}
          </div>
        </>
      )}
    </div>
  );
}
