import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { createTeacherDemoData } from '../../lib/teacherDemoData';
import { mean, median, round, sum } from '../../utils';

const SCORE_BANDS = [
  { label: '<60', matches: (score) => score < 60 },
  { label: '60s', matches: (score) => score >= 60 && score < 70 },
  { label: '70s', matches: (score) => score >= 70 && score < 80 },
  { label: '80s', matches: (score) => score >= 80 && score < 90 },
  { label: '90s+', matches: (score) => score >= 90 },
];

function localIsoNow() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19);
}

export default function Dashboard() {
  const { user } = useAuth();
  const { sectionId = '' } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [message, setMessage] = useState('');
  const [announcementError, setAnnouncementError] = useState('');
  const [version, setVersion] = useState(0);
  const [showAnnouncementForm, setShowAnnouncementForm] = useState(false);
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementBody, setAnnouncementBody] = useState('');
  const [postingAnnouncement, setPostingAnnouncement] = useState(false);

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.list('sections'),
      api.list('enrollments'),
      api.list('assessments'),
      api.list('scores'),
      api.list('login-activities'),
      api.list('risk-flags'),
    ])
      .then((result) => {
        if (ignore) return;
        const hasTeacherSection = result[0].some(
          (section) => String(section.teacher?.id) === String(user.id),
        );
        if (!hasTeacherSection) {
          setData(createTeacherDemoData(user.id));
          setPreviewMode(true);
          return;
        }
        setData(result);
        setPreviewMode(false);
      })
      .catch((e) => {
        if (ignore) return;
        console.warn('Dashboard API unavailable; using preview data.', e);
        setData(createTeacherDemoData(user.id));
        setPreviewMode(true);
      });
    return () => {
      ignore = true;
    };
  }, [user.id, version]);

  useEffect(() => {
    if (!data) return;
    const mySections = data[0].filter(
      (item) => String(item.teacher?.id) === String(user.id),
    );
    const isValidSection = mySections.some(
      (item) => String(item.id) === sectionId,
    );
    if (mySections.length && !isValidSection) {
      const firstSection = mySections[0];
      navigate(`/teacher/dashboard/${firstSection.id}`, { replace: true });
    }
  }, [data, navigate, sectionId, user.id]);

  if (!data) return <p className="text-sm text-slate-600">Loading class dashboard…</p>;

  const [sections, enrollments, assessments, scores, logins, flags] = data;
  const mySections = sections.filter(
    (section) => String(section.teacher?.id) === String(user.id),
  );
  const section =
    mySections.find((item) => String(item.id) === sectionId) ?? mySections[0] ?? null;

  const sectionAssessments = section
    ? assessments.filter((assessment) => assessment.section?.id === section.id)
    : [];
  const rows = section
    ? enrollments
        .filter((enrollment) => enrollment.section?.id === section.id && enrollment.student)
        .map((enrollment) => {
          const student = enrollment.student;
          const ownScores = scores.filter(
            (score) =>
              score.student?.id === student.id &&
              sectionAssessments.some(
                (assessment) => assessment.id === score.assessment?.id,
              ),
          );
          const validScores = ownScores.filter(
            (score) => Number.isFinite(score.score) && Number.isFinite(score.assessment?.maxScore),
          );
          const maxScore = sum(validScores.map((score) => score.assessment.maxScore));
          const average = maxScore
            ? (sum(validScores.map((score) => score.score)) / maxScore) * 100
            : null;

          return {
            student,
            average,
            logins: logins.filter((login) => login.student?.id === student.id).length,
          };
        })
    : [];

  const averages = rows
    .filter((row) => row.average !== null)
    .map((row) => row.average);
  const classMean = mean(averages);
  const classMedian = median(averages);
  const rowsWithStatus = rows.map((row) => ({
    ...row,
    flagged: row.average !== null && row.average < classMean,
  }));
  const flagged = rowsWithStatus.filter((row) => row.flagged);
  const checkInRows = [...flagged]
    .sort((a, b) => a.average - b.average)
    .slice(0, 3);
  const scoreBands = SCORE_BANDS.map((band) => ({
    ...band,
    count: averages.filter(band.matches).length,
  }));
  const maxBandCount = Math.max(...scoreBands.map((band) => band.count), 1);

  const saveFlags = async () => {
    if (previewMode) return;
    try {
      for (const row of flagged) {
        const alreadyExists = flags.some(
          (flag) =>
            flag.student?.id === row.student.id &&
            flag.section?.id === section.id,
        );
        if (alreadyExists) continue;
        await api.create('risk-flags', {
          student: { id: row.student.id },
          section: { id: section.id },
          riskScore: round(classMean - row.average, 2),
          reason: `Average ${round(row.average)}% is below the class mean of ${round(classMean)}%`,
        });
      }
      setMessage('Risk flags saved.');
      setVersion((current) => current + 1);
    } catch (e) {
      setMessage(`Could not save risk flags: ${e.message}`);
    }
  };

  const postAnnouncement = async (event) => {
    event.preventDefault();
    setAnnouncementError('');
    if (previewMode) {
      setAnnouncementError('Connect to the backend to post announcements.');
      return;
    }
    setPostingAnnouncement(true);
    try {
      await api.create('announcements', {
        title: announcementTitle.trim(),
        body: announcementBody.trim(),
        section: { id: section.id },
        teacher: { id: user.id },
        postedAt: localIsoNow(),
      });
      setAnnouncementTitle('');
      setAnnouncementBody('');
      setShowAnnouncementForm(false);
      setMessage('Announcement posted.');
    } catch (e) {
      setAnnouncementError(`Could not post announcement: ${e.message}`);
    } finally {
      setPostingAnnouncement(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950">
            Class Dashboard
          </h1>
          {section ? (
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <p className="text-sm font-medium text-iris">
                {section.courseCode} · Section {section.sectionName}
              </p>
              {mySections.length > 1 && (
                <label className="sr-only" htmlFor="dashboard-section">
                  Select class section
                </label>
              )}
              {mySections.length > 1 && (
                <select
                  id="dashboard-section"
                  value={section.id}
                  onChange={(event) =>
                    navigate(`/teacher/dashboard/${event.target.value}`)
                  }
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                >
                  {mySections.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.courseCode} · {item.sectionName} ({item.term})
                    </option>
                  ))}
                </select>
              )}
            </div>
          ) : (
            <p className="mt-1 text-sm text-slate-500">
              There are no classes assigned to your account yet.
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={!section}
          onClick={() => {
            setAnnouncementError('');
            setShowAnnouncementForm(true);
          }}
          className="rounded-xl bg-iris px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-iris-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris disabled:cursor-not-allowed disabled:opacity-50"
        >
          Post announcement
        </button>
      </header>

      {previewMode && (
        <div
          role="status"
          className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <p>
            Preview mode: no class data is available for this account, so the
            dashboard is showing sample data rather than real class information.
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
          <section aria-label="Class statistics" className="mb-5 grid gap-3 sm:grid-cols-3">
            {[
              { label: 'Class mean', value: `${round(classMean)}` },
              { label: 'Median', value: `${round(classMedian)}` },
              { label: 'Need attention', value: `${flagged.length}` },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl bg-wash p-4">
                <p className="text-sm font-medium text-muted">{stat.label}</p>
                <p className="mt-1 text-3xl font-bold leading-none text-navy">
                  {stat.value}
                </p>
              </div>
            ))}
          </section>

          <div className="grid gap-4 lg:grid-cols-[0.9fr_1.2fr]">
            <section
              aria-labelledby="score-distribution-heading"
              className="rounded-2xl border border-lavender p-4 sm:p-5"
            >
              <h2
                id="score-distribution-heading"
                className="font-semibold text-navy"
              >
                Score distribution
              </h2>
              {averages.length ? (
                <div
                  role="img"
                  aria-label={`Score distribution: ${scoreBands.map((band) => `${band.label}, ${band.count} students`).join('; ')}`}
                  className="mt-5"
                >
                  <div className="flex h-48 items-end justify-around gap-3 border-b border-slate-200 px-2">
                    {scoreBands.map((band) => (
                      <div
                        key={band.label}
                        className="flex h-full flex-1 flex-col items-center justify-end"
                      >
                        <span className="mb-1 text-xs font-medium text-muted">
                          {band.count || ''}
                        </span>
                        <div
                          className={`w-full max-w-12 rounded-t-md ${band.count ? 'bg-iris' : 'bg-lavender/60'}`}
                          style={{
                            height: `${band.count ? Math.max((band.count / maxBandCount) * 150, 12) : 6}px`,
                          }}
                        />
                        <span className="mt-2 text-xs text-muted">{band.label}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <p className="mt-6 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  Score distribution will appear once students have assessment scores.
                </p>
              )}
            </section>

            <section
              aria-labelledby="check-in-heading"
              className="rounded-2xl border border-lavender p-4 sm:p-5"
            >
              <h2 id="check-in-heading" className="font-semibold text-navy">
                Students to check in with
              </h2>
              {checkInRows.length ? (
                <ul className="mt-3 divide-y divide-slate-100">
                  {checkInRows.map((row) => (
                    <li
                      key={row.student.id}
                      className="flex items-start justify-between gap-3 py-3 first:pt-1"
                    >
                      <div className="min-w-0">
                        {previewMode ? (
                          <span className="font-semibold text-navy">
                            {row.student.fullName}
                          </span>
                        ) : (
                          <Link
                            to={`/teacher/students/${row.student.id}`}
                            className="font-semibold text-navy hover:text-iris-dark hover:underline"
                          >
                            {row.student.fullName}
                          </Link>
                        )}
                        <p className="mt-0.5 text-xs text-muted">
                          Average {round(row.average)}% · {row.logins} login
                          {row.logins === 1 ? '' : 's'}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ${
                          row.average < 60
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-lavender text-navy'
                        }`}
                      >
                        {row.average < 60 ? 'At risk' : 'Watch'}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-500">
                  No students are currently below the class mean.
                </p>
              )}
              <Link
                to="/teacher/students"
                className="mt-3 inline-flex text-sm font-semibold text-iris-dark hover:underline"
              >
                View all students
              </Link>
            </section>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={saveFlags}
              disabled={!flagged.length || previewMode}
              className="rounded-lg border border-iris px-4 py-2 text-sm font-semibold text-iris-dark transition hover:bg-wash disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save risk flags
            </button>
            {message && (
              <p role="status" className="text-sm text-slate-600">
                {message}
              </p>
            )}
          </div>
        </>
      )}

      {showAnnouncementForm && section && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowAnnouncementForm(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="announcement-dialog-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2
              id="announcement-dialog-title"
              className="text-xl font-bold text-slate-950"
            >
              Post an announcement
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              This will be shared with {section.courseCode} · {section.sectionName}.
            </p>
            <form onSubmit={postAnnouncement} className="mt-5 space-y-4">
              {previewMode && (
                <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                  Preview only. Connect to the backend to publish this announcement.
                </p>
              )}
              <div>
                <label
                  htmlFor="announcement-title"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Title
                </label>
                <input
                  id="announcement-title"
                  value={announcementTitle}
                  onChange={(event) => setAnnouncementTitle(event.target.value)}
                  required
                  maxLength={255}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                />
              </div>
              <div>
                <label
                  htmlFor="announcement-body"
                  className="mb-1 block text-sm font-medium text-slate-700"
                >
                  Message
                </label>
                <textarea
                  id="announcement-body"
                  value={announcementBody}
                  onChange={(event) => setAnnouncementBody(event.target.value)}
                  required
                  rows={4}
                  className="w-full resize-y rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                />
              </div>
              {announcementError && (
                <p role="alert" className="text-sm text-red-700">
                  {announcementError}
                </p>
              )}
              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAnnouncementForm(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={postingAnnouncement || previewMode}
                  className="rounded-lg bg-iris px-4 py-2 text-sm font-semibold text-white hover:bg-iris-dark disabled:cursor-wait disabled:opacity-60"
                >
                  {postingAnnouncement ? 'Posting…' : previewMode ? 'Preview only' : 'Post announcement'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
