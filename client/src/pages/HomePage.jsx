import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import { apiGet } from '../api.js';
import { formatDate, plural } from '../format.js';

export default function HomePage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  function load() {
    setError('');
    apiGet('/dashboard').then(setData).catch((problem) => setError(problem.message));
  }

  useEffect(load, []);

  if (error) {
    return (
      <>
        <PageHeader title="Головна" />
        <div className="alert alert-danger">{error}</div>
        <button type="button" className="btn btn-main" onClick={load}>Спробувати ще раз</button>
      </>
    );
  }
  if (!data) return <p role="status">Завантаження...</p>;

  const { totals, lowStock, recentRequests } = data;
  const waiting = totals.waitingRequests;

  return (
    <>
      <PageHeader title={`На розподіл: ${waiting} ${plural(waiting, 'заявка', 'заявки', 'заявок')}`}>
        <Link className="btn btn-main" to="/distribution">Перейти до розподілу</Link>
      </PageHeader>

      <section className="stats" aria-label="Загальні показники">
        <StatCard main value={totals.activeRequests} label="активних заявок" />
        <StatCard value={totals.households} label="домогосподарств" />
        <StatCard value={totals.recentIssues} label="видач за 30 днів" />
        <StatCard value={lowStock.length} label="товарів закінчується" />
      </section>

      <div className="row g-5 mt-0">
        <section className="col-lg-7">
          <h2>Останні заявки</h2>
          <ul className="lines">
            {recentRequests.map((request) => (
              <li key={request.id}>
                <span>
                  <b>{request.surname}</b>
                  <small>
                    {request.people} {plural(request.people, 'людина', 'людини', 'людей')}, {formatDate(request.createdAt)}
                  </small>
                </span>
                <StatusBadge status={request.status} />
              </li>
            ))}
          </ul>
        </section>

        <section className="col-lg-5">
          <h2>Закінчується на складі</h2>
          {lowStock.length === 0 && <p>Усіх товарів достатньо.</p>}
          <ul className="lines">
            {lowStock.map((product) => (
              <li key={product.id}>
                <span>
                  <b>{product.name}</b>
                  <small>мінімальний запас: {product.minStock}</small>
                </span>
                <strong>{product.available}</strong>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
