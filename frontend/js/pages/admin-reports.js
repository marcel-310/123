/**
 * pages/admin-reports.js – Auswertungen und CSV-Exporte (Admin)
 */
const PageAdminReports = (() => {
  async function render() {
    App.render('<div class="card"><p>Lade Auswertungen …</p></div>');

    let drinkReport = [], userReport = [], users = [];
    try {
      [drinkReport, userReport, users] = await Promise.all([
        API.get('/reports/drinks'),
        API.get('/reports/users'),
        API.get('/users'),
      ]);
    } catch (err) {
      App.render(`<div class="alert alert-error">${App.esc(err.message)}</div>`);
      return;
    }

    // ── Getränkeübersicht ────────────────────────────────────────────────────
    const drinkRows = drinkReport.map(d => `
      <tr>
        <td>${App.esc(d.name)}</td>
        <td>${App.esc(d.category || '–')}</td>
        <td class="${d.stock_lager <= 0 ? 'stock-low' : d.stock_lager <= 3 ? 'stock-medium' : 'stock-ok'}">${d.stock_lager}</td>
        <td class="${d.stock_kuehlschrank <= 0 ? 'stock-low' : d.stock_kuehlschrank <= 3 ? 'stock-medium' : 'stock-ok'}">${d.stock_kuehlschrank}</td>
        <td>${d.purchased_qty}</td>
        <td class="text-right">${App.fmtMoney(d.purchased_cost)}</td>
        <td>${d.consumed_qty}</td>
      </tr>
    `).join('') || '<tr><td colspan="7" class="text-muted">Keine Daten.</td></tr>';

    // ── Benutzerübersicht ────────────────────────────────────────────────────
    // userReport ist eine flache Liste { user_id, user_name, drink_name, unit, total_qty, total_value }
    // Gruppieren nach Benutzer
    const byUser = {};
    userReport.forEach(r => {
      if (!byUser[r.user_id]) byUser[r.user_id] = { name: r.user_name, drinks: [], totalQty: 0, totalVal: 0 };
      byUser[r.user_id].drinks.push(r);
      byUser[r.user_id].totalQty += r.total_qty;
      byUser[r.user_id].totalVal += r.total_value;
    });

    const userRows = Object.values(byUser).map(u => `
      <tr>
        <td><strong>${App.esc(u.name)}</strong></td>
        <td>${u.drinks.map(d => `${App.esc(d.drink_name)}: ${d.total_qty} ${App.esc(d.unit)}`).join('<br>')}</td>
        <td class="text-right">${u.totalQty}</td>
        <td class="text-right">${App.fmtMoney(u.totalVal)}</td>
      </tr>
    `).join('') || '<tr><td colspan="4" class="text-muted">Keine Daten.</td></tr>';

    // Filterformular für CSV-Export
    const userOptions = users.map(u => `<option value="${u.id}">${App.esc(u.name)}</option>`).join('');

    App.render(`
      <div class="card">
        <div class="flex-between mb-1">
          <h2 class="card-title" style="margin:0;border:0">📊 Auswertungen</h2>
        </div>

        <!-- CSV-Export-Panel -->
        <div class="card" style="background:var(--bg)">
          <div class="card-title" style="font-size:.95rem">CSV-Exporte</div>
          <div class="filter-bar">
            <div class="form-group">
              <label>Von</label>
              <input type="date" id="expFrom" />
            </div>
            <div class="form-group">
              <label>Bis</label>
              <input type="date" id="expTo" value="${new Date().toISOString().slice(0,10)}" />
            </div>
            <div class="form-group">
              <label>Benutzer (optional)</label>
              <select id="expUser">
                <option value="">Alle</option>${userOptions}
              </select>
            </div>
          </div>
          <div class="btn-row">
            <button class="btn btn-outline btn-sm" onclick="exportConsumptions()">⬇ Entnahmen</button>
            <button class="btn btn-outline btn-sm" onclick="API.download('/reports/export/purchases').catch(e => App.toast(e.message,'error'))">⬇ Wareneingänge</button>
          </div>
        </div>
      </div>

      <!-- Getränkeübersicht -->
      <div class="card">
        <div class="card-title">Übersicht nach Getränk</div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Getränk</th><th>Kategorie</th>
                <th>📦 Lager</th><th>❄️ Kühlschrank</th>
                <th>Eingekauft (Stk.)</th><th class="text-right">Einkaufskosten</th>
                <th>Entnommen (Stk.)</th>
              </tr>
            </thead>
            <tbody>${drinkRows}</tbody>
          </table>
        </div>
      </div>

      <!-- Benutzerübersicht -->
      <div class="card">
        <div class="card-title">Übersicht nach Benutzer</div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr><th>Benutzer</th><th>Getränke</th><th class="text-right">Gesamt (Stk.)</th><th class="text-right">Schätzwert</th></tr>
            </thead>
            <tbody>${userRows}</tbody>
          </table>
        </div>
        <p class="text-muted mt-1">Der Schätzwert basiert auf dem durchschnittlichen Einkaufspreis der letzten 3 Käufe zum Zeitpunkt der Entnahme.</p>
      </div>
    `);
  }

  window.exportConsumptions = function() {
    const from   = document.getElementById('expFrom').value;
    const to     = document.getElementById('expTo').value;
    const userId = document.getElementById('expUser').value;
    let url = '/reports/export/consumptions?';
    if (from)   url += `from=${from}&`;
    if (to)     url += `to=${to}&`;
    if (userId) url += `user_id=${userId}&`;
    API.download(url).catch(e => App.toast(e.message, 'error'));
  };

  return { render };
})();
