/**
 * routes/reports.js – Auswertungen und CSV-Exporte (nur Admin)
 */
const express = require('express');
const { getDb } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, requireAdmin);

// GET /api/reports/drinks – Übersicht pro Getränk
router.get('/drinks', (req, res) => {
  const db = getDb();

  const rows = db.prepare(`
    SELECT
      d.id,
      d.name,
      d.category,
      d.unit,
      d.active,
      COALESCE(sl.quantity, 0)  AS stock_lager,
      COALESCE(sk.quantity, 0)  AS stock_kuehlschrank,
      COALESCE(p.total_qty,  0) AS purchased_qty,
      COALESCE(p.total_cost, 0) AS purchased_cost,
      COALESCE(c.total_qty,  0) AS consumed_qty
    FROM drinks d
    LEFT JOIN stocks sl ON sl.drink_id = d.id AND sl.location = 'lager'
    LEFT JOIN stocks sk ON sk.drink_id = d.id AND sk.location = 'kuehlschrank'
    LEFT JOIN (
      SELECT drink_id,
             SUM(quantity)   AS total_qty,
             SUM(total_cost) AS total_cost
      FROM purchases GROUP BY drink_id
    ) p ON p.drink_id = d.id
    LEFT JOIN (
      SELECT drink_id, SUM(quantity) AS total_qty
      FROM consumptions GROUP BY drink_id
    ) c ON c.drink_id = d.id
    ORDER BY d.category, d.name
  `).all();

  res.json(rows);
});

// GET /api/reports/users – Übersicht pro Benutzer
router.get('/users', (req, res) => {
  const db = getDb();
  const { from, to } = req.query;

  let dateFilter = '';
  const params = [];
  if (from) { dateFilter += ' AND c.date >= ?'; params.push(from); }
  if (to)   { dateFilter += ' AND c.date <= ?'; params.push(to + 'T23:59:59'); }

  // Summe nach User und Getränk
  const detail = db.prepare(`
    SELECT
      u.id   AS user_id,
      u.name AS user_name,
      d.id   AS drink_id,
      d.name AS drink_name,
      d.unit,
      SUM(c.quantity)                             AS total_qty,
      SUM(c.quantity * COALESCE(c.price_per_unit, 0)) AS total_value
    FROM consumptions c
    JOIN users  u ON u.id = c.user_id
    JOIN drinks d ON d.id = c.drink_id
    WHERE 1=1 ${dateFilter}
    GROUP BY u.id, d.id
    ORDER BY u.name, d.name
  `).all(...params);

  res.json(detail);
});

// ── CSV-Exporte ───────────────────────────────────────────────────────────────

function toCsv(rows, columns) {
  const header = columns.join(';');
  const lines  = rows.map(r =>
    columns.map(c => {
      const val = r[c] ?? '';
      // Anführungszeichen escapen
      return typeof val === 'string' && val.includes(';')
        ? `"${val.replace(/"/g, '""')}"`
        : val;
    }).join(';')
  );
  return '\uFEFF' + [header, ...lines].join('\r\n');  // BOM für Excel
}

// GET /api/reports/export/consumptions – CSV der Entnahmen
router.get('/export/consumptions', (req, res) => {
  const db = getDb();
  const { from, to, user_id } = req.query;

  let sql = `
    SELECT
      c.id,
      c.date,
      u.name  AS benutzer,
      d.name  AS getraenk,
      d.unit  AS einheit,
      c.quantity AS menge,
      c.location AS ort,
      ROUND(COALESCE(c.price_per_unit, 0), 4) AS preis_je_einheit
    FROM consumptions c
    JOIN users  u ON u.id = c.user_id
    JOIN drinks d ON d.id = c.drink_id
    WHERE 1=1
  `;
  const params = [];
  if (user_id) { sql += ' AND c.user_id = ?'; params.push(user_id); }
  if (from)    { sql += ' AND c.date >= ?';   params.push(from); }
  if (to)      { sql += ' AND c.date <= ?';   params.push(to + 'T23:59:59'); }
  sql += ' ORDER BY c.date DESC';

  const rows = db.prepare(sql).all(...params);
  const csv  = toCsv(rows, ['id', 'date', 'benutzer', 'getraenk', 'einheit', 'menge', 'ort', 'preis_je_einheit']);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="entnahmen.csv"');
  res.send(csv);
});

// GET /api/reports/export/purchases – CSV der Wareneingänge
router.get('/export/purchases', (req, res) => {
  const rows = getDb().prepare(`
    SELECT
      p.id,
      p.date,
      d.name  AS getraenk,
      d.unit  AS einheit,
      p.quantity  AS menge,
      p.total_cost AS gesamtkosten,
      ROUND(p.unit_cost, 4) AS stueckpreis,
      p.comment AS kommentar
    FROM purchases p
    JOIN drinks d ON d.id = p.drink_id
    ORDER BY p.date DESC
  `).all();

  const csv = toCsv(rows, ['id', 'date', 'getraenk', 'einheit', 'menge', 'gesamtkosten', 'stueckpreis', 'kommentar']);
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="wareneingaenge.csv"');
  res.send(csv);
});

module.exports = router;
