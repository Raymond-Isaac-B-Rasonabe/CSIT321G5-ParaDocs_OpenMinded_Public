import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api } from '../../api';
import { useAuth } from '../../auth';
import { mean, median, round, sum } from '../../utils';
import StatCard from '../../components/StatCard';
import StudentTable from '../../components/StudentTable';

export default function Dashboard() {
  const { user } = useAuth();
  const { sectionId = '' } = useParams(); // the selected section lives in the address
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [msg, setMsg] = useState('');
  const [version, setVersion] = useState(0); // bump to load again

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
      .then((d) => {
        if (ignore) return;
        setData(d);
        setError('');
      })
      .catch((e) => {
        if (!ignore) setError(e.message);
      });
    return () => {
      ignore = true;
    };
  }, [version]);

  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading…</p>;
  const [sections, enrollments, assessments, scores, logins, flags] = data;

  const mySections = sections.filter((s) => s.teacher?.id === user.id);
  const section = mySections.find((s) => String(s.id) === sectionId);

  let rows = [];
  let classMean = 0;
  let classMedian = 0;

  if (section) {
    const sectionAssessments = assessments.filter((a) => a.section?.id === section.id);

    const base = enrollments
      .filter((e) => e.section?.id === section.id)
      .map((e) => {
        const st = e.student;
        const own = scores.filter(
          (sc) =>
            sc.student?.id === st.id &&
            sectionAssessments.some((a) => a.id === sc.assessment?.id)
        );
        const max = sum(own.map((sc) => sc.assessment.maxScore));
        const avg = max ? (sum(own.map((sc) => sc.score)) / max) * 100 : null;
        return {
          student: st,
          avg,
          logins: logins.filter((l) => l.student?.id === st.id),
        };
      });

    const avgs = base.filter((r) => r.avg !== null).map((r) => r.avg);
    classMean = mean(avgs);
    classMedian = median(avgs);

    // a student is flagged when their average is below the class mean
    rows = base.map((r) => ({ ...r, flagged: r.avg !== null && r.avg < classMean }));
  }

  const flagged = rows.filter((r) => r.flagged);

  const saveFlags = async () => {
    try {
      for (const r of flagged) {
        const exists = flags.some(
          (f) => f.student?.id === r.student.id && f.section?.id === section.id
        );
        if (exists) continue;
        await api.create('risk-flags', {
          student: { id: r.student.id },
          section: { id: section.id },
          riskScore: round(classMean - r.avg, 2),
          reason: `Average ${round(r.avg)}% is below the class mean of ${round(classMean)}%`,
        });
      }
      setMsg('Risk flags saved');
      setVersion((v) => v + 1);
    } catch (e) {
      setMsg(e.message);
    }
  };

  return (
    <div>
      <h1>Class dashboard</h1>

      <select
        value={sectionId}
        onChange={(e) =>
          navigate(e.target.value ? `/teacher/dashboard/${e.target.value}` : '/teacher/dashboard')
        }
      >
        <option value="">Select a section…</option>
        {mySections.map((s) => (
          <option key={s.id} value={s.id}>
            {s.courseCode} – {s.sectionName} ({s.term})
          </option>
        ))}
      </select>

      {section && (
        <>
          <div className="stats">
            <StatCard label="Students" value={rows.length} />
            <StatCard label="Class mean" value={`${round(classMean)}%`} />
            <StatCard label="Class median" value={`${round(classMedian)}%`} />
            <StatCard label="Below mean" value={flagged.length} />
          </div>

          <StudentTable rows={rows} />

          <button onClick={saveFlags} disabled={!flagged.length}>
            Save risk flags
          </button>
          {msg && <p className="msg">{msg}</p>}
        </>
      )}
    </div>
  );
}