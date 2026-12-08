export default function LearnerSummary({ row }) {
  const lastLogin = row.logins.map((l) => l.loginTime).sort().at(-1);

  return (
    <div className="card">
      <h2>{row.student.fullName}</h2>
      <p>
        Logins: {row.logins.length}
        {lastLogin && ` (last: ${lastLogin.replace('T', ' ')})`}
      </p>
      <table>
        <thead>
          <tr>
            <th>Assessment</th>
            <th>Topic</th>
            <th>Score</th>
          </tr>
        </thead>
        <tbody>
          {row.scores.map((sc) => (
            <tr key={sc.id}>
              <td>{sc.assessment.title}</td>
              <td>{sc.assessment.topic}</td>
              <td>
                {sc.score} / {sc.assessment.maxScore}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}