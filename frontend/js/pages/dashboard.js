/**
 * pages/dashboard.js – Startseite nach dem Login
 */
const PageDashboard = (() => {
  async function render() {
    const user = App.getUser();
    App.render('<div class="card"><p>Lade Dashboard …</p></div>');

    let stocks = [];
    try {
      stocks = await API.get('/stocks');
    } catch { /* ignorieren */ }

    // Gesamtbestand
    const totalLager  = stocks.filter(s => s.location === 'lager').reduce((a, s) => a + s.quantity, 0);
    const totalKuehl  = stocks.filter(s => s.location === 'kuehlschrank').reduce((a, s) => a + s.quantity, 0);

    // Kritische Bestände im Kühlschrank (< 3)
    const low = stocks.filter(s => s.location === 'kuehlschrank' && s.quantity < 3 && s.active);

    const adminTiles = App.isAdmin() ? `
      <a href="#admin-purchases" class="tile">
        <span class="tile-icon">🛒</span>
        <span class="tile-label">Wareneingang</span>
      </a>
      <a href="#admin-movements" class="tile">
        <span class="tile-icon">📦</span>
        <span class="tile-label">Umlagern</span>
      </a>
      <a href="#admin-reports" class="tile">
        <span class="tile-icon">📊</span>
        <span class="tile-label">Auswertung</span>
      </a>
      <a href="#admin-users" class="tile">
        <span class="tile-icon">👥</span>
        <span class="tile-label">Benutzer</span>
      </a>
    ` : '';

    const lowWarning = low.length > 0 ? `
      <div class="alert alert-info">
        ⚠️ Niedriger Bestand im Kühlschrank:
        ${low.map(s => `<strong>${App.esc(s.drink_name)}</strong> (${s.quantity} ${App.esc(s.unit)})`).join(', ')}
      </div>
    ` : '';

    App.render(`
      <div class="card">
        <div class="card-title">Hallo, ${App.esc(user.name)}! 👋</div>
        ${lowWarning}
        <div class="tile-grid">
          <a href="#consume" class="tile">
            <span class="tile-icon">🥤</span>
            <span class="tile-label">Entnehmen</span>
          </a>
          <a href="#stocks" class="tile">
            <span class="tile-icon">📋</span>
            <span class="tile-label">Bestand</span>
          </a>
          <a href="#my-history" class="tile">
            <span class="tile-icon">🕐</span>
            <span class="tile-label">Meine Buchungen</span>
          </a>
          ${adminTiles}
        </div>
      </div>

      <div class="stat-row">
        <div class="stat-box">
          <div class="stat-label">Bestand Lager</div>
          <div class="stat-value">${totalLager}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Bestand Kühlschrank</div>
          <div class="stat-value">${totalKuehl}</div>
        </div>
        <div class="stat-box">
          <div class="stat-label">Getränkesorten</div>
          <div class="stat-value">${new Set(stocks.map(s => s.drink_id)).size}</div>
        </div>
      </div>
    `);
  }

  return { render };
})();
