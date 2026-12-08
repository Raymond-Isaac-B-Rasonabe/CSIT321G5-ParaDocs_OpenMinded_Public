export default function StatCard({ label, value }) {
  return (
    <div className="card">
      <small>{label}</small>
      <h2>{value}</h2>
    </div>
  );
}