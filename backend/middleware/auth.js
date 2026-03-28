/**
 * middleware/auth.js – JWT-Authentifizierungs-Middleware
 * authenticate: prüft Token und hängt req.user ein
 * requireAdmin:  lehnt ab, wenn Benutzer kein Admin ist
 */
const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Nicht authentifiziert.' });
  }

  const token = authHeader.slice(7);
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'dev_secret');
    req.user = payload;   // { id, name, email, role }
    next();
  } catch {
    return res.status(401).json({ error: 'Token ungültig oder abgelaufen.' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Nur Admins dürfen diese Aktion ausführen.' });
  }
  next();
}

module.exports = { authenticate, requireAdmin };
