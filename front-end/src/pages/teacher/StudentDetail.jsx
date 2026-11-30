import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { api } from '../../api';
import LearnerSummary from '../../components/LearnerSummary';

export default function StudentDetail() {
  const { id } = useParams(); // always text, like "2"
  const [row, setRow] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    Promise.all([api.get('students', id), api.list('scores'), api.list('login-activities')])
      .then(([student, scores, logins]) => {
        if (ignore) return;
        setRow({
          student,
          scores: scores.filter((s) => s.student?.id === student.id),
          logins: logins.filter((l) => l.student?.id === student.id),
        });
        setError('');
      })
      .catch((e) => {
        if (!ignore) setError(e.message);
      });
    return () => {
      ignore = true;
    };
  }, [id]);

  return (
    <div>
      <Link to="/teacher/dashboard">← Back to dashboard</Link>
      {error && <p className="error">{error}</p>}
      {!error && (!row || row.student.id !== Number(id)) && <p>Loading…</p>}
      {!error && row && row.student.id === Number(id) && <LearnerSummary row={row} />}
    </div>
  );
}