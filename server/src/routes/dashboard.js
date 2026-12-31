import { Router } from 'express';
import { pool } from '../db/pool.js';

export const dashboardRouter = Router();

// Дані для головної сторінки
dashboardRouter.get('/', async (req, res) => {
  const totals = await pool.query(`
    SELECT
      (SELECT COUNT(*)::int FROM households) AS "households",
      (SELECT COUNT(*)::int FROM requests
        WHERE status NOT IN ('issued', 'rejected')) AS "activeRequests",
      (SELECT COUNT(*)::int FROM requests
        WHERE status IN ('verified', 'partially_issued')) AS "waitingRequests",
      (SELECT COUNT(*)::int FROM issues
        WHERE issued_at >= now() - INTERVAL '30 days') AS "recentIssues"
  `);
  const lowStock = await pool.query(`
    SELECT id, name, unit, quantity - reserved AS "available", min_stock AS "minStock"
    FROM products
    WHERE quantity - reserved <= min_stock
    ORDER BY (quantity - reserved) - min_stock, name
  `);
  const recentRequests = await pool.query(`
    SELECT r.id, h.surname, r.status, r.created_at AS "createdAt",
      (SELECT COUNT(*)::int FROM household_members m WHERE m.household_id = h.id) AS "people"
    FROM requests r
    JOIN households h ON h.id = r.household_id
    WHERE r.status NOT IN ('issued', 'rejected')
    ORDER BY r.created_at DESC
    LIMIT 6
  `);

  res.json({
    totals: totals.rows[0],
    lowStock: lowStock.rows,
    recentRequests: recentRequests.rows,
  });
});
