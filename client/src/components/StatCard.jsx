// Одне велике число з підписом
export default function StatCard({ value, label, main = false }) {
  return (
    <div className={main ? 'stat stat-main' : 'stat'}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}
