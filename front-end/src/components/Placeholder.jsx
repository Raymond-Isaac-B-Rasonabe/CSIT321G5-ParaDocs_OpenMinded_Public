export default function Placeholder({ title, owner, columns = [], rows = [] }) {
  return (
    <div>
      <h1>{title}</h1>
      <div className="card">
        <p>
          <strong>Placeholder screen.</strong> {owner} is building this page. It stands in so the
          sidebar and routes keep working.
        </p>
      </div>
      {columns.length > 0 && (
        <table>
          <thead>
            <tr>{columns.map((c) => <th key={c}>{c}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>{r.map((cell, j) => <td key={j}>{cell}</td>)}</tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}