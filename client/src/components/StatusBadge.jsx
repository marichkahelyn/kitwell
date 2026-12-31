const statuses = {
  new: ['Нова', 'badge-yellow'],
  verified: ['Перевірена', 'badge-green'],
  ready: ['Готова до видачі', 'badge-green'],
  partially_issued: ['Частково видана', 'badge-coral'],
  issued: ['Видана', 'badge-grey'],
  rejected: ['Відхилена', 'badge-grey'],
};

// Кольорова позначка статусу заявки
export default function StatusBadge({ status }) {
  const [text, color] = statuses[status] ?? [status, 'badge-grey'];
  return <span className={`status ${color}`}>{text}</span>;
}
