/**
 * routes/users.js – Benutzerverwaltung (nur Admin)
 */
const express = require('express');
const bcrypt  = require('bcryptjs');
const { getDb } = require('../db/database');
const { authenticate, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/users – alle Benutzer (Admin)
router.get('/', requireAdmin, (req, res) => {
  const users = getDb().prepare(
    'SELECT id, name, email, role FROM users ORDER BY name'
  ).all();
  res.json(users);
});

// POST /api/users – neuen Benutzer anlegen (Admin)
router.post('/', requireAdmin, (req, res) => {
  const { name, email, password, role = 'user' } = req.body;
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, E-Mail und Passwort sind erforderlich.' });
  }
  if (!['user', 'admin'].includes(role)) {
    return res.status(400).json({ error: 'Ungültige Rolle.' });
  }

  const hash = bcrypt.hashSync(password, 10);
  try {
    const result = getDb().prepare(
      'INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)'
    ).run(name, email, hash, role);
    res.status(201).json({ id: result.lastInsertRowid, name, email, role });
  } catch (e) {
    if (e.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Diese E-Mail-Adresse ist bereits vergeben.' });
    }
    throw e;
  }
});

// PUT /api/users/:id – Benutzer bearbeiten (Admin)
router.put('/:id', requireAdmin, (req, res) => {
  const { name, email, password, role } = req.body;
  const db   = getDb();
  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(req.params.id);
  if (!user) return res.status(404).json({ error: 'Benutzer nicht gefunden.' });

  const newName  = name  ?? user.name;
  const newEmail = email ?? user.email;
  const newRole  = role  ?? user.role;
  const newHash  = password ? bcrypt.hashSync(password, 10) : user.password_hash;

  if (!['user', 'admin'].includes(newRole)) {
    return res.status(400).json({ error: 'Ungültige Rolle.' });
  }

  try {
    db.prepare(
      'UPDATE users SET name = ?, email = ?, password_hash = ?, role = ? WHERE id = ?'
    ).run(newName, newEmail, newHash, newRole, req.params.id);
    res.json({ id: Number(req.params.id), name: newName, email: newEmail, role: newRole });
  } catch (e) {
    if (e.message.includes('UNIQUE')) {
      return res.status(409).json({ error: 'Diese E-Mail-Adresse ist bereits vergeben.' });
    }
    throw e;
  }
});

// DELETE /api/users/:id – Benutzer löschen (Admin)
router.delete('/:id', requireAdmin, (req, res) => {
  // Den eigenen Account nicht löschen lassen
  if (Number(req.params.id) === req.user.id) {
    return res.status(400).json({ error: 'Eigenen Account kann man nicht löschen.' });
  }
  getDb().prepare('DELETE FROM users WHERE id = ?').run(req.params.id);
  res.json({ success: true });
});

module.exports = router;
