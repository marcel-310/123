/**
 * app.js – Haupt-Router und globale Hilfsfunktionen
 * Liest den URL-Hash und rendert die passende Seite.
 */

// ── Globaler App-State ───────────────────────────────────────────────────────
const App = (() => {
  let currentUser = null;

  // ── Toast-Benachrichtigungen ────────────────────────────────────────────────
  function toast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const el        = document.createElement('div');
    el.className    = `toast toast-${type}`;
    el.textContent  = message;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3500);
  }

  // ── Navigation aktualisieren ────────────────────────────────────────────────
  function updateNav() {
    const navbar    = document.getElementById('navbar');
    const adminEls  = document.querySelectorAll('.admin-only');
    if (currentUser) {
      navbar.classList.remove('hidden');
      adminEls.forEach(el => {
        el.classList.toggle('hidden', currentUser.role !== 'admin');
      });
      // Aktiven Link markieren
      const hash = location.hash || '#dashboard';
      document.querySelectorAll('.nav-link').forEach(a => {
        a.classList.toggle('active', a.getAttribute('href') === hash);
      });
    } else {
      navbar.classList.add('hidden');
    }
  }

  // ── Hash-Router ─────────────────────────────────────────────────────────────
  const routes = {
    '#login':            () => PageLogin.render(),
    '#dashboard':        () => PageDashboard.render(),
    '#consume':          () => PageConsume.render(),
    '#stocks':           () => PageStocks.render(),
    '#my-history':       () => PageMyHistory.render(),
    '#admin-drinks':     () => PageAdminDrinks.render(),
    '#admin-purchases':  () => PageAdminPurchases.render(),
    '#admin-movements':  () => PageAdminMovements.render(),
    '#admin-reports':    () => PageAdminReports.render(),
    '#admin-users':      () => PageAdminUsers.render(),
  };

  async function navigate() {
    const hash = location.hash || '#dashboard';
    updateNav();

    if (!currentUser && hash !== '#login') {
      location.hash = '#login';
      return;
    }
    if (currentUser && hash === '#login') {
      location.hash = '#dashboard';
      return;
    }
    // Admin-Only-Seiten für normale User sperren
    const adminPages = ['#admin-drinks','#admin-purchases','#admin-movements','#admin-reports','#admin-users'];
    if (adminPages.includes(hash) && currentUser?.role !== 'admin') {
      location.hash = '#dashboard';
      return;
    }

    const fn = routes[hash] || routes['#dashboard'];
    fn();
  }

  // ── Initialisierung ─────────────────────────────────────────────────────────
  async function init() {
    // Burger-Menü
    document.getElementById('navToggle').addEventListener('click', () => {
      document.getElementById('navLinks').classList.toggle('open');
    });
    // Navbar-Links schließen das Menü auf Mobilgeräten
    document.querySelectorAll('.nav-link').forEach(a => {
      a.addEventListener('click', () => {
        document.getElementById('navLinks').classList.remove('open');
      });
    });

    // Abmelden
    document.getElementById('logoutLink').addEventListener('click', e => {
      e.preventDefault();
      logout();
    });

    // Gespeichertes Login wiederherstellen
    const token = localStorage.getItem('token');
    if (token) {
      try {
        currentUser = await API.get('/auth/me');
      } catch {
        localStorage.removeItem('token');
      }
    }

    // Hashwechsel überwachen
    window.addEventListener('hashchange', navigate);
    navigate();
  }

  function setUser(user, token) {
    currentUser = user;
    localStorage.setItem('token', token);
    updateNav();
    location.hash = '#dashboard';
  }

  function logout() {
    currentUser = null;
    localStorage.removeItem('token');
    location.hash = '#login';
  }

  function getUser()    { return currentUser; }
  function isAdmin()    { return currentUser?.role === 'admin'; }

  // Hilfsfunktion: App-Container befüllen
  function render(html) {
    document.getElementById('app').innerHTML = html;
  }

  // Datum formatieren (ISO → DD.MM.YYYY HH:MM)
  function fmtDate(isoStr) {
    if (!isoStr) return '–';
    const d = new Date(isoStr);
    return d.toLocaleDateString('de-DE', { day:'2-digit', month:'2-digit', year:'numeric' })
      + ' ' + d.toLocaleTimeString('de-DE', { hour:'2-digit', minute:'2-digit' });
  }

  function fmtDateOnly(isoStr) {
    if (!isoStr) return '–';
    const d = new Date(isoStr);
    return d.toLocaleDateString('de-DE', { day:'2-digit', month:'2-digit', year:'numeric' });
  }

  function fmtMoney(val) {
    if (val === null || val === undefined) return '–';
    return Number(val).toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
  }

  // Einfaches Escapen für HTML-Ausgaben
  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  return { init, render, setUser, logout, getUser, isAdmin, toast, fmtDate, fmtDateOnly, fmtMoney, esc };
})();

// Anwendung starten, sobald das DOM bereit ist
document.addEventListener('DOMContentLoaded', () => App.init());
