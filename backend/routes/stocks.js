/**
 * routes/stocks.js – Bestandsabfragen und manuelle Korrekturen (Admin)
 */
const express = require('express');
const { getDb } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/stocks – aktueller Bestand aller Getränke
router.get('/', (req, res) => {
  const stocks = getDb().prepare(`
    SELECT
      s.id,
      s.drink_id,
      d.name         AS drink_name,
      d.category,
      d.unit,
      d.active,
      s.location,
      s.quantity
    FROM stocks s
    JOIN drinks d ON d.id = s.drink_id
    ORDER BY d.category, d.name, s.location
  `).all();
  res.json(stocks);
});

// PUT /api/stocks/:drink_id/:location – Bestand manuell korrigieren (Admin)
router.put('/:drink_id/:location', requireAdmin, (req, res) => {
  const { quantity } = req.body;
  if (quantity === undefined || quantity < 0) {
    return res.status(400).json({ error: 'Ungültige Menge.' });
  }

  const db = getDb();
  // Sicherstellen, dass ein Datensatz existiert
  db.prepare('INSERT OR IGNORE INTO stocks (drink_id, location, quantity) VALUES (?, ?, 0)')
    .run(req.params.drink_id, req.params.location);

  db.prepare('UPDATE stocks SET quantity = ? WHERE drink_id = ? AND location = ?')
    .run(quantity, req.params.drink_id, req.params.location);

  res.json({ success: true });
});

module.exports = router;
