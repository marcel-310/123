/**
 * routes/drinks.js – Getränkearten verwalten
 * Lesen darf jeder authentifizierte User,
 * Schreiben/Ändern/Löschen nur Admins.
 */
const express = require('express');
const { getDb } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/drinks – alle aktiven Getränke
router.get('/', (req, res) => {
  const onlyActive = req.query.all !== 'true';
  const drinks = getDb().prepare(
    onlyActive
      ? 'SELECT * FROM drinks WHERE active = 1 ORDER BY category, name'
      : 'SELECT * FROM drinks ORDER BY category, name'
  ).all();
  res.json(drinks);
});

// POST /api/drinks – neues Getränk anlegen (Admin)
router.post('/', requireAdmin, (req, res) => {
  const { name, category = '', unit = 'Flasche', active = 1 } = req.body;
  if (!name) return res.status(400).json({ error: 'Name ist erforderlich.' });

  const db = getDb();
  const result = db.prepare(
    'INSERT INTO drinks (name, category, unit, active) VALUES (?, ?, ?, ?)'
  ).run(name, category, unit, active ? 1 : 0);

  // Leere Bestandszeilen für Lager und Kühlschrank anlegen
  const id = result.lastInsertRowid;
  db.prepare('INSERT OR IGNORE INTO stocks (drink_id, location, quantity) VALUES (?, ?, 0)').run(id, 'lager');
  db.prepare('INSERT OR IGNORE INTO stocks (drink_id, location, quantity) VALUES (?, ?, 0)').run(id, 'kuehlschrank');

  res.status(201).json({ id, name, category, unit, active: active ? 1 : 0 });
});

// PUT /api/drinks/:id – Getränk bearbeiten (Admin)
router.put('/:id', requireAdmin, (req, res) => {
  const db    = getDb();
  const drink = db.prepare('SELECT * FROM drinks WHERE id = ?').get(req.params.id);
  if (!drink) return res.status(404).json({ error: 'Getränk nicht gefunden.' });

  const { name, category, unit, active } = req.body;
  const newName     = name     ?? drink.name;
  const newCategory = category ?? drink.category;
  const newUnit     = unit     ?? drink.unit;
  const newActive   = active !== undefined ? (active ? 1 : 0) : drink.active;

  db.prepare(
    'UPDATE drinks SET name = ?, category = ?, unit = ?, active = ? WHERE id = ?'
  ).run(newName, newCategory, newUnit, newActive, req.params.id);

  res.json({ id: Number(req.params.id), name: newName, category: newCategory, unit: newUnit, active: newActive });
});

// DELETE /api/drinks/:id – Getränk deaktivieren (Admin, kein echtes Löschen wegen Historien-Daten)
router.delete('/:id', requireAdmin, (req, res) => {
  const db = getDb();
  const drink = db.prepare('SELECT * FROM drinks WHERE id = ?').get(req.params.id);
  if (!drink) return res.status(404).json({ error: 'Getränk nicht gefunden.' });

  // Nur deaktivieren, damit historische Buchungen erhalten bleiben
  db.prepare('UPDATE drinks SET active = 0 WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
