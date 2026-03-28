/**
 * routes/purchases.js – Wareneingänge (Einkäufe) buchen
 * Beim Buchen wird der Lagerbestand automatisch erhöht.
 */
const express = require('express');
const { getDb } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/purchases – alle Wareneingänge
router.get('/', requireAdmin, (req, res) => {
  const purchases = getDb().prepare(`
    SELECT
      p.*,
      d.name AS drink_name,
      d.unit
    FROM purchases p
    JOIN drinks d ON d.id = p.drink_id
    ORDER BY p.date DESC
  `).all();
  res.json(purchases);
});

// POST /api/purchases – neuen Wareneingang buchen (Admin)
router.post('/', requireAdmin, (req, res) => {
  const { drink_id, quantity, total_cost, date, comment = '' } = req.body;

  if (!drink_id || !quantity || total_cost === undefined) {
    return res.status(400).json({ error: 'Getränk, Menge und Gesamtkosten sind erforderlich.' });
  }
  if (quantity <= 0) return res.status(400).json({ error: 'Menge muss positiv sein.' });
  if (total_cost < 0)  return res.status(400).json({ error: 'Kosten dürfen nicht negativ sein.' });

  // Stückpreis berechnen
  const unit_cost = quantity > 0 ? total_cost / quantity : 0;

  const db          = getDb();
  const bookDate    = date || new Date().toISOString().slice(0, 10);

  // Alles in einer Transaktion ausführen
  const run = db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO purchases (drink_id, quantity, total_cost, unit_cost, date, comment)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(drink_id, quantity, total_cost, unit_cost, bookDate, comment);

    // Lagerbestand erhöhen
    db.prepare('INSERT OR IGNORE INTO stocks (drink_id, location, quantity) VALUES (?, ?, 0)')
      .run(drink_id, 'lager');
    db.prepare('UPDATE stocks SET quantity = quantity + ? WHERE drink_id = ? AND location = ?')
      .run(quantity, drink_id, 'lager');

    return result.lastInsertRowid;
  });

  const id = run();
  res.status(201).json({ id, drink_id, quantity, total_cost, unit_cost, date: bookDate, comment });
});

module.exports = router;
