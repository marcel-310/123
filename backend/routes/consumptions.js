/**
 * routes/consumptions.js – Getränkeentnahmen buchen
 * Jeder eingeloggte User darf entnehmen.
 * Admins sehen alle Entnahmen, User nur ihre eigenen.
 */
const express = require('express');
const { getDb } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/consumptions – Entnahmen abrufen
router.get('/', (req, res) => {
  const db         = getDb();
  const isAdmin    = req.user.role === 'admin';
  const { from, to, user_id, drink_id } = req.query;

  let sql = `
    SELECT
      c.*,
      d.name  AS drink_name,
      d.unit,
      u.name  AS user_name
    FROM consumptions c
    JOIN drinks d ON d.id = c.drink_id
    JOIN users  u ON u.id = c.user_id
    WHERE 1=1
  `;
  const params = [];

  // Normale User sehen nur eigene Entnahmen
  if (!isAdmin) {
    sql += ' AND c.user_id = ?';
    params.push(req.user.id);
  } else if (user_id) {
    sql += ' AND c.user_id = ?';
    params.push(user_id);
  }

  if (drink_id) { sql += ' AND c.drink_id = ?'; params.push(drink_id); }
  if (from)     { sql += ' AND c.date >= ?';    params.push(from); }
  if (to)       { sql += ' AND c.date <= ?';    params.push(to + 'T23:59:59'); }

  sql += ' ORDER BY c.date DESC';

  res.json(db.prepare(sql).all(...params));
});

// POST /api/consumptions – Entnahme buchen
router.post('/', (req, res) => {
  const { drink_id, location = 'kuehlschrank', quantity = 1 } = req.body;

  if (!drink_id) return res.status(400).json({ error: 'Getränk ist erforderlich.' });
  if (quantity <= 0 || quantity > 100) {
    return res.status(400).json({ error: 'Ungültige Menge (1–100 erlaubt).' });
  }

  const db = getDb();

  const run = db.transaction(() => {
    // Bestand prüfen
    const stock = db.prepare(
      'SELECT quantity FROM stocks WHERE drink_id = ? AND location = ?'
    ).get(drink_id, location);

    if (!stock || stock.quantity < quantity) {
      throw new RangeError(
        `Nicht genug Bestand am Ort "${location}". Verfügbar: ${stock?.quantity ?? 0}`
      );
    }

    // Aktuellen Durchschnittspreis ermitteln (letzte 3 Einkäufe)
    const priceRow = db.prepare(`
      SELECT AVG(unit_cost) AS avg_price
      FROM (
        SELECT unit_cost FROM purchases WHERE drink_id = ?
        ORDER BY date DESC LIMIT 3
      )
    `).get(drink_id);
    const pricePerUnit = priceRow?.avg_price ?? null;

    // Bestand verringern
    db.prepare('UPDATE stocks SET quantity = quantity - ? WHERE drink_id = ? AND location = ?')
      .run(quantity, drink_id, location);

    const date   = new Date().toISOString();
    const result = db.prepare(`
      INSERT INTO consumptions (drink_id, user_id, location, quantity, date, price_per_unit)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(drink_id, req.user.id, location, quantity, date, pricePerUnit);

    return result.lastInsertRowid;
  });

  try {
    const id = run();
    res.status(201).json({ id, drink_id, user_id: req.user.id, location, quantity });
  } catch (e) {
    if (e instanceof RangeError) {
      return res.status(409).json({ error: e.message });
    }
    throw e;
  }
});

// DELETE /api/consumptions/:id – letzte eigene Entnahme stornieren (innerhalb 5 Min.)
router.delete('/:id', (req, res) => {
  const db          = getDb();
  const consumption = db.prepare('SELECT * FROM consumptions WHERE id = ?').get(req.params.id);
  if (!consumption) return res.status(404).json({ error: 'Buchung nicht gefunden.' });

  const isAdmin = req.user.role === 'admin';
  if (!isAdmin && consumption.user_id !== req.user.id) {
    return res.status(403).json({ error: 'Keine Berechtigung.' });
  }

  // User darf nur innerhalb von 5 Minuten stornieren
  if (!isAdmin) {
    const bookingTime = new Date(consumption.date).getTime();
    if (Date.now() - bookingTime > 5 * 60 * 1000) {
      return res.status(409).json({ error: 'Storno nur innerhalb von 5 Minuten möglich.' });
    }
  }

  const run = db.transaction(() => {
    // Bestand zurückbuchen
    db.prepare('UPDATE stocks SET quantity = quantity + ? WHERE drink_id = ? AND location = ?')
      .run(consumption.quantity, consumption.drink_id, consumption.location);
    db.prepare('DELETE FROM consumptions WHERE id = ?').run(req.params.id);
  });

  run();
  res.json({ success: true });
});

module.exports = router;
