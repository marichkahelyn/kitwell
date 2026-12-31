import PageHeader from '../components/PageHeader.jsx';

// Тимчасова сторінка для розділів, які ще в розробці
export default function SoonPage({ title, text }) {
  return (
    <>
      <PageHeader title={title} />
      <p className="lead">{text}</p>
      <p className="text-secondary">Сторінка ще в розробці.</p>
    </>
  );
}
