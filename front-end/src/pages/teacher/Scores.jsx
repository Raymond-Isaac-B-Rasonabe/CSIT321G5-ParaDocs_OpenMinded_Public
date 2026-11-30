import { useEffect, useState } from 'react';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { createTeacherScoresDemoData } from '../../lib/teacherDemoData';
import { mean, round } from '../../utils';

function formatDate(value) {
  if (!value) return '—';
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function getStatus(percent) {
  if (percent === null) return { label: '—', className: 'text-muted' };
  if (percent < 60) {
    return {
      label: 'At risk',
      className: 'rounded-full bg-lavender px-2.5 py-1 font-medium text-navy',
    };
  }
  if (percent < 75) {
    return {
      label: 'Watch',
      className: 'rounded-full bg-wash px-2.5 py-1 font-medium text-iris-dark',
    };
  }
  return { label: 'On track', className: 'text-xs font-medium text-iris-dark' };
}

export default function Scores() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [version, setVersion] = useState(0);
  const [sectionId, setSectionId] = useState('');
  const [assessmentId, setAssessmentId] = useState('');
  const [topic, setTopic] = useState('');
  const [draftScores, setDraftScores] = useState({});
  const [message, setMessage] = useState('');
  const [savingScores, setSavingScores] = useState(false);
  const [showAssessmentForm, setShowAssessmentForm] = useState(false);
  const [assessmentError, setAssessmentError] = useState('');
  const [savingAssessment, setSavingAssessment] = useState(false);
  const [newAssessment, setNewAssessment] = useState({
    title: '',
    topic: '',
    type: 'Quiz',
    maxScore: '',
    dateGiven: '',
  });

  useEffect(() => {
    let ignore = false;
    Promise.all([
      api.list('sections'),
      api.list('enrollments'),
      api.list('assessments'),
      api.list('scores'),
    ])
      .then((result) => {
        if (ignore) return;
        const hasTeacherSection = result[0].some(
          (section) => String(section.teacher?.id) === String(user.id),
        );
        if (!hasTeacherSection) {
          setData(createTeacherScoresDemoData(user.id));
          setPreviewMode(true);
          return;
        }
        setData(result);
        setPreviewMode(false);
      })
      .catch((e) => {
        if (ignore) return;
        console.warn('Scores API unavailable; using preview data.', e);
        setData(createTeacherScoresDemoData(user.id));
        setPreviewMode(true);
      });
    return () => {
      ignore = true;
    };
  }, [user.id, version]);

  if (!data) return <p className="text-sm text-slate-600">Loading scores…</p>;

  const [sections, enrollments, assessments, scores] = data;
  const teacherSections = sections.filter(
    (section) => String(section.teacher?.id) === String(user.id),
  );
  const section =
    teacherSections.find((item) => String(item.id) === sectionId) ??
    teacherSections[0] ??
    null;
  const sectionAssessments = section
    ? assessments.filter((assessment) => assessment.section?.id === section.id)
    : [];
  const topics = [...new Set(sectionAssessments.map((assessment) => assessment.topic).filter(Boolean))];
  const activeTopic = topics.includes(topic) ? topic : topics[0] ?? '';
  const topicAssessments = sectionAssessments.filter(
    (assessment) => !activeTopic || assessment.topic === activeTopic,
  );
  const assessment =
    topicAssessments.find((item) => String(item.id) === assessmentId) ??
    topicAssessments[0] ??
    null;
  const students = section
    ? enrollments
        .filter(
          (enrollment) =>
            enrollment.section?.id === section.id && enrollment.student,
        )
        .map((enrollment) => {
          const savedScore = assessment
            ? scores.find(
                (score) =>
                  score.student?.id === enrollment.student.id &&
                  score.assessment?.id === assessment.id,
              ) ?? null
            : null;
          const draft = draftScores[enrollment.student.id];
          const scoreValue =
            draft !== undefined
              ? draft === ''
                ? null
                : Number(draft)
              : savedScore?.score ?? null;
          const percent =
            scoreValue !== null && assessment?.maxScore
              ? (scoreValue / assessment.maxScore) * 100
              : null;
          return {
            student: enrollment.student,
            savedScore,
            scoreValue,
            percent,
            status: getStatus(percent),
          };
        })
    : [];
  const scoredStudents = students.filter((student) => student.scoreValue !== null);
  const classMean = mean(scoredStudents.map((student) => student.scoreValue));
  const needAttention = students.filter(
    (student) => student.percent !== null && student.percent < 75,
  ).length;
  const hasDrafts = Object.keys(draftScores).length > 0;

  const saveScores = async () => {
    setMessage('');
    if (previewMode) {
      setMessage('Preview only. Connect to the backend to save scores.');
      return;
    }
    if (!assessment) return;

    const changedStudents = students.filter((student) =>
      Object.prototype.hasOwnProperty.call(draftScores, student.student.id),
    );
    if (!changedStudents.length) {
      setMessage('There are no score changes to save.');
      return;
    }
    const hasInvalidScore = changedStudents.some((student) => {
      const value = Number(draftScores[student.student.id]);
      return (
        draftScores[student.student.id] === '' ||
        !Number.isFinite(value) ||
        value < 0 ||
        value > assessment.maxScore
      );
    });
    if (hasInvalidScore) {
      setMessage(`Enter scores between 0 and ${assessment.maxScore}.`);
      return;
    }

    setSavingScores(true);
    try {
      await Promise.all(
        changedStudents.map((student) => {
          const scoreDetails = {
            student: { id: student.student.id },
            assessment: { id: assessment.id },
            score: Number(draftScores[student.student.id]),
          };
          return student.savedScore
            ? api.update('scores', student.savedScore.id, scoreDetails)
            : api.create('scores', scoreDetails);
        }),
      );
      setDraftScores({});
      setMessage('Scores saved.');
      setVersion((current) => current + 1);
    } catch (e) {
      setMessage(`Could not save scores: ${e.message}`);
    } finally {
      setSavingScores(false);
    }
  };

  const addAssessment = async (event) => {
    event.preventDefault();
    setAssessmentError('');
    if (previewMode) {
      setAssessmentError('Preview only. Connect to the backend to add assessments.');
      return;
    }
    if (!section) return;

    const maxScore = Number(newAssessment.maxScore);
    if (!Number.isFinite(maxScore) || maxScore <= 0) {
      setAssessmentError('Enter a maximum score greater than zero.');
      return;
    }

    setSavingAssessment(true);
    try {
      const created = await api.create('assessments', {
        title: newAssessment.title.trim(),
        topic: newAssessment.topic.trim(),
        type: newAssessment.type,
        maxScore,
        dateGiven: newAssessment.dateGiven,
        section: { id: section.id },
      });
      setNewAssessment({
        title: '',
        topic: '',
        type: 'Quiz',
        maxScore: '',
        dateGiven: '',
      });
      setTopic(created.topic ?? '');
      setAssessmentId(String(created.id));
      setShowAssessmentForm(false);
      setMessage('Assessment added.');
      setVersion((current) => current + 1);
    } catch (e) {
      setAssessmentError(`Could not add assessment: ${e.message}`);
    } finally {
      setSavingAssessment(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950">Scores</h1>
          {section ? (
            <div className="mt-1 flex flex-wrap items-center gap-3">
              <p className="text-sm font-medium text-iris">
                {section.courseCode} · Section {section.sectionName}
              </p>
              {teacherSections.length > 1 && (
                <label className="sr-only" htmlFor="scores-section">
                  Select class section
                </label>
              )}
              {teacherSections.length > 1 && (
                <select
                  id="scores-section"
                  value={section.id}
                  onChange={(event) => {
                    setSectionId(event.target.value);
                    setAssessmentId('');
                    setTopic('');
                    setDraftScores({});
                    setMessage('');
                  }}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-sm text-slate-700 outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                >
                  {teacherSections.map((item) => (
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
            setAssessmentError('');
            setShowAssessmentForm(true);
          }}
          className="rounded-xl bg-iris px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-iris-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-iris disabled:cursor-not-allowed disabled:opacity-50"
        >
          Add assessment
        </button>
      </header>

      {previewMode && (
        <div
          role="status"
          className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between"
        >
          <p>
            Preview mode: no class data is available for this account, so these
            sample scores are not real student records.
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
          {assessment ? (
            <>
              <section
                aria-label="Assessment details"
                className="mb-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
              >
                <label className="rounded-2xl bg-lavender p-4">
                  <span className="block text-sm font-medium text-iris-dark">
                    Assessment
                  </span>
                  <select
                    value={assessment.id}
                    onChange={(event) => {
                      const next = topicAssessments.find(
                        (item) => String(item.id) === event.target.value,
                      );
                      setAssessmentId(event.target.value);
                      setDraftScores({});
                      setMessage('');
                      if (next?.topic) setTopic(next.topic);
                    }}
                    className="mt-1 w-full bg-transparent font-semibold text-navy outline-none"
                  >
                    {topicAssessments.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.title}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="rounded-2xl bg-lavender p-4">
                  <span className="block text-sm font-medium text-iris-dark">Topic</span>
                  <select
                    value={activeTopic}
                    onChange={(event) => {
                      const nextTopic = event.target.value;
                      setTopic(nextTopic);
                      const nextAssessment = sectionAssessments.find(
                        (item) => item.topic === nextTopic,
                      );
                      setAssessmentId(nextAssessment ? String(nextAssessment.id) : '');
                      setDraftScores({});
                      setMessage('');
                    }}
                    className="mt-1 w-full bg-transparent font-semibold text-navy outline-none"
                  >
                    {topics.map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                </label>
                <div className="rounded-2xl bg-lavender p-4">
                  <span className="block text-sm font-medium text-iris-dark">Max score</span>
                  <span className="mt-1 block font-semibold text-navy">
                    {assessment.maxScore}
                  </span>
                </div>
                <div className="rounded-2xl bg-lavender p-4">
                  <span className="block text-sm font-medium text-iris-dark">Date given</span>
                  <span className="mt-1 block font-semibold text-navy">
                    {formatDate(assessment.dateGiven)}
                  </span>
                </div>
              </section>

              <div className="overflow-x-auto rounded-2xl border border-lavender">
                <table className="w-full min-w-[620px] border-collapse text-left text-sm">
                  <thead className="bg-wash text-xs text-muted">
                    <tr>
                      <th scope="col" className="px-5 py-3 font-medium">Student</th>
                      <th scope="col" className="px-5 py-3 text-center font-medium">Score</th>
                      <th scope="col" className="px-5 py-3 text-center font-medium">Percent</th>
                      <th scope="col" className="px-5 py-3 text-center font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.length === 0 && (
                      <tr>
                        <td colSpan={4} className="px-5 py-8 text-center text-sm text-slate-500">
                          No students are enrolled in this section yet.
                        </td>
                      </tr>
                    )}
                    {students.map((student) => {
                      const value =
                        draftScores[student.student.id] ??
                        (student.savedScore?.score ?? '');
                      return (
                        <tr
                          key={student.student.id}
                          className="border-t border-lavender/60 text-navy"
                        >
                          <th scope="row" className="px-5 py-3 font-medium">
                            {student.student.fullName}
                          </th>
                          <td className="px-5 py-2.5 text-center">
                            <input
                              aria-label={`${student.student.fullName} score`}
                              type="number"
                              min="0"
                              max={assessment.maxScore}
                              step="any"
                              value={value}
                              onChange={(event) =>
                                setDraftScores((current) => ({
                                  ...current,
                                  [student.student.id]: event.target.value,
                                }))
                              }
                              className="w-14 rounded-md border border-lavender bg-white px-2 py-1 text-center font-medium text-navy outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                            />
                          </td>
                          <td className="px-5 py-3 text-center font-medium">
                            {student.percent === null
                              ? '—'
                              : `${Math.round(student.percent)}%`}
                          </td>
                          <td className="px-5 py-3 text-center">
                            <span className={student.status.className}>
                              {student.status.label}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <footer className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="text-xs text-muted">
                  Class mean {round(classMean)} / {assessment.maxScore} ·{' '}
                  {needAttention} to check in with
                </div>
                <div className="flex flex-wrap items-center justify-end gap-3">
                  {message && (
                    <p role="status" className="text-sm text-slate-600">
                      {message}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={saveScores}
                    disabled={savingScores || (!hasDrafts && !previewMode)}
                    className="rounded-xl bg-iris px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-iris-dark disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {savingScores ? 'Saving…' : 'Save scores'}
                  </button>
                </div>
              </footer>
            </>
          ) : (
            <div className="rounded-2xl border border-slate-200 p-6 text-sm text-slate-600">
              No assessments yet. Add an assessment to start entering scores.
            </div>
          )}
        </>
      )}

      {showAssessmentForm && section && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setShowAssessmentForm(false);
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-assessment-title"
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl"
          >
            <h2 id="add-assessment-title" className="text-xl font-bold text-slate-950">
              Add assessment
            </h2>
            {previewMode && (
              <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                Preview only. Connect to the backend to create assessments.
              </p>
            )}
            <form onSubmit={addAssessment} className="mt-5 space-y-4">
              <label className="block text-sm font-medium text-slate-700">
                Assessment title
                <input
                  required
                  maxLength={255}
                  value={newAssessment.title}
                  onChange={(event) =>
                    setNewAssessment((current) => ({ ...current, title: event.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Topic
                <input
                  required
                  maxLength={255}
                  value={newAssessment.topic}
                  onChange={(event) =>
                    setNewAssessment((current) => ({ ...current, topic: event.target.value }))
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-3">
                <label className="block text-sm font-medium text-slate-700">
                  Type
                  <select
                    value={newAssessment.type}
                    onChange={(event) =>
                      setNewAssessment((current) => ({ ...current, type: event.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                  >
                    <option>Quiz</option>
                    <option>Activity</option>
                    <option>Exam</option>
                  </select>
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Max score
                  <input
                    type="number"
                    min="0.1"
                    step="any"
                    required
                    value={newAssessment.maxScore}
                    onChange={(event) =>
                      setNewAssessment((current) => ({ ...current, maxScore: event.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                  />
                </label>
                <label className="block text-sm font-medium text-slate-700">
                  Date given
                  <input
                    type="date"
                    required
                    value={newAssessment.dateGiven}
                    onChange={(event) =>
                      setNewAssessment((current) => ({ ...current, dateGiven: event.target.value }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-normal outline-none focus:border-iris focus:ring-2 focus:ring-iris/20"
                  />
                </label>
              </div>
              {assessmentError && (
                <p role="alert" className="text-sm text-red-700">{assessmentError}</p>
              )}
              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowAssessmentForm(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAssessment || previewMode}
                  className="rounded-lg bg-iris px-4 py-2 text-sm font-semibold text-white hover:bg-iris-dark disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {savingAssessment ? 'Adding…' : previewMode ? 'Preview only' : 'Add assessment'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
