/**
 * routes/movements.js – Umlagerungen zwischen Lager und Kühlschrank
 * Beim Umlagern werden die Bestände beider Orte angepasst.
 * Negative Bestände werden abgelehnt.
 */
const express = require('express');
const { getDb } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/movements – alle Umlagerungen
router.get('/', requireAdmin, (req, res) => {
  const movements = getDb().prepare(`
    SELECT
      m.*,
      d.name AS drink_name,
      d.unit,
      u.name AS user_name
    FROM movements m
    JOIN drinks d ON d.id = m.drink_id
    JOIN users  u ON u.id = m.user_id
    ORDER BY m.date DESC
  `).all();
  res.json(movements);
});

// POST /api/movements – Umlagerung buchen (Admin)
router.post('/', requireAdmin, (req, res) => {
  const { drink_id, from_location, to_location, quantity } = req.body;

  if (!drink_id || !from_location || !to_location || !quantity) {
    return res.status(400).json({ error: 'Alle Felder sind erforderlich.' });
  }
  if (from_location === to_location) {
    return res.status(400).json({ error: 'Quell- und Zielort dürfen nicht gleich sein.' });
  }
  if (quantity <= 0) {
    return res.status(400).json({ error: 'Menge muss positiv sein.' });
  }

  const db = getDb();

  const run = db.transaction(() => {
    // Bestand am Quellort prüfen
    const source = db.prepare(
      'SELECT quantity FROM stocks WHERE drink_id = ? AND location = ?'
    ).get(drink_id, from_location);

    if (!source || source.quantity < quantity) {
      throw new RangeError(`Nicht genug Bestand am Ort "${from_location}". Verfügbar: ${source?.quantity ?? 0}`);
    }

    // Zielort sicherstellen
    db.prepare('INSERT OR IGNORE INTO stocks (drink_id, location, quantity) VALUES (?, ?, 0)')
      .run(drink_id, to_location);

    // Bestände aktualisieren
    db.prepare('UPDATE stocks SET quantity = quantity - ? WHERE drink_id = ? AND location = ?')
      .run(quantity, drink_id, from_location);
    db.prepare('UPDATE stocks SET quantity = quantity + ? WHERE drink_id = ? AND location = ?')
      .run(quantity, drink_id, to_location);

    const date = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO movements (drink_id, from_location, to_location, quantity, date, user_id)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(drink_id, from_location, to_location, quantity, date, req.user.id);

    return result.lastInsertRowid;
  });

  try {
    const id = run();
    res.status(201).json({ id, drink_id, from_location, to_location, quantity });
  } catch (e) {
    if (e instanceof RangeError) {
      return res.status(409).json({ error: e.message });
    }
    throw e;
  }
});

module.exports = router;
