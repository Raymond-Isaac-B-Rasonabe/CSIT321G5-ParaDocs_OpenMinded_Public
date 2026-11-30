import { Link } from 'react-router';
import { round } from '../utils';

export default function StudentTable({ rows }) {
  return (
    <table>
      <thead>
        <tr>
          <th>Student</th>
          <th>Average</th>
          <th>Logins</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.student.id} className={r.flagged ? 'flag' : ''}>
            <td>
              <Link to={`/teacher/students/${r.student.id}`}>{r.student.fullName}</Link>
            </td>
            <td>{r.avg === null ? 'No scores' : `${round(r.avg)}%`}</td>
            <td>{r.logins.length}</td>
            <td>{r.flagged ? 'Struggling' : 'On track'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}