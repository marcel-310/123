/**
 * server.js – Haupteinstiegspunkt der Getränkeverwaltungs-App
 * Startet den Express-Server, bindet alle API-Routen ein und
 * liefert das statische Frontend aus.
 */
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const path    = require('path');

const { initDatabase } = require('./db/database');

// Routen
const authRoutes         = require('./routes/auth');
const usersRoutes        = require('./routes/users');
const drinksRoutes       = require('./routes/drinks');
const stocksRoutes       = require('./routes/stocks');
const purchasesRoutes    = require('./routes/purchases');
const movementsRoutes    = require('./routes/movements');
const consumptionsRoutes = require('./routes/consumptions');
const reportsRoutes      = require('./routes/reports');

const app  = express();
const PORT = process.env.PORT || 3000;

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors());
app.use(express.json());

// Statisches Frontend aus dem frontend/-Ordner ausliefern
app.use(express.static(path.join(__dirname, '..', 'frontend')));

// ── API-Routen ──────────────────────────────────────────────────────────────
app.use('/api/auth',         authRoutes);
app.use('/api/users',        usersRoutes);
app.use('/api/drinks',       drinksRoutes);
app.use('/api/stocks',       stocksRoutes);
app.use('/api/purchases',    purchasesRoutes);
app.use('/api/movements',    movementsRoutes);
app.use('/api/consumptions', consumptionsRoutes);
app.use('/api/reports',      reportsRoutes);

// Alle anderen GET-Anfragen an das Frontend weiterleiten (SPA-Fallback)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, '..', 'frontend', 'index.html'));
});

// ── Datenbank initialisieren und Server starten ─────────────────────────────
initDatabase();

app.listen(PORT, () => {
  console.log(`✓ Getränkeverwaltung läuft auf http://localhost:${PORT}`);
  console.log(`  Admin-Login: admin@example.com / admin123`);
});
