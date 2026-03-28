/**
 * pages/admin-movements.js – Umlagerungen Lager ↔ Kühlschrank (Admin)
 */
const PageAdminMovements = (() => {
  async function render() {
    App.render('<div class="card"><p>Lade …</p></div>');

    let drinks = [], stocks = [], movements = [];
    try {
      [drinks, stocks, movements] = await Promise.all([
        API.get('/drinks'),
        API.get('/stocks'),
        API.get('/movements'),
      ]);
    } catch (err) {
      App.render(`<div class="alert alert-error">${App.esc(err.message)}</div>`);
      return;
    }

    // Bestand je Getränk und Ort
    const stockMap = {};
    stocks.forEach(s => {
      if (!stockMap[s.drink_id]) stockMap[s.drink_id] = {};
      stockMap[s.drink_id][s.location] = s.quantity;
    });

    const drinkOptions = drinks.map(d =>
      `<option value="${d.id}">${App.esc(d.name)}</option>`
    ).join('');

    const movRows = movements.slice(0, 50).map(m => `
      <tr>
        <td>${App.fmtDate(m.date)}</td>
        <td>${App.esc(m.drink_name)}</td>
        <td>${m.quantity} ${App.esc(m.unit)}</td>
        <td>${m.from_location === 'lager' ? '📦 Lager' : '❄️ Kühlschrank'}</td>
        <td>${m.to_location === 'kuehlschrank' ? '❄️ Kühlschrank' : '📦 Lager'}</td>
        <td>${App.esc(m.user_name)}</td>
      </tr>
    `).join('') || '<tr><td colspan="6" class="text-muted">Noch keine Umlagerungen.</td></tr>';

    App.render(`
      <div class="card">
        <div class="card-title">📦 Umlagerung buchen</div>
        <div id="movMsg"></div>
        <form id="movForm">
          <div class="form-group">
            <label>Getränk *</label>
            <select id="mDrink" required>
              <option value="">– Bitte wählen –</option>${drinkOptions}
            </select>
          </div>

          <!-- Bestandsanzeige nach Auswahl -->
          <div id="movStockInfo" class="alert alert-info hidden mb-1"></div>

          <div class="form-group">
            <label>Von</label>
            <select id="mFrom">
              <option value="lager">📦 Lager</option>
              <option value="kuehlschrank">❄️ Kühlschrank</option>
            </select>
          </div>
          <div class="form-group">
            <label>Nach</label>
            <select id="mTo">
              <option value="kuehlschrank">❄️ Kühlschrank</option>
              <option value="lager">📦 Lager</option>
            </select>
          </div>
          <div class="form-group">
            <label>Menge *</label>
            <input type="number" id="mQty" min="1" required value="1" />
          </div>
          <div class="btn-row mt-1">
            <button type="submit" class="btn btn-primary" id="movBtn">✓ Umlagern</button>
          </div>
        </form>
      </div>

      <div class="card mt-1">
        <div class="card-title">Letzte Umlagerungen</div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr><th>Datum</th><th>Getränk</th><th>Menge</th><th>Von</th><th>Nach</th><th>Benutzer</th></tr>
            </thead>
            <tbody>${movRows}</tbody>
          </table>
        </div>
      </div>
    `);

    // Bestandsinfo aktualisieren
    function updateStockInfo() {
      const id   = document.getElementById('mDrink').value;
      const from = document.getElementById('mFrom').value;
      const el   = document.getElementById('movStockInfo');
      if (!id) { el.classList.add('hidden'); return; }
      const qty = stockMap[id]?.[from] ?? 0;
      el.classList.remove('hidden');
      el.textContent = `Aktueller Bestand am Quellort: ${qty}`;
      el.className   = `alert ${qty <= 0 ? 'alert-error' : 'alert-info'}`;
    }

    document.getElementById('mDrink').addEventListener('change', updateStockInfo);
    document.getElementById('mFrom').addEventListener('change', updateStockInfo);

    document.getElementById('movForm').addEventListener('submit', async e => {
      e.preventDefault();
      const btn   = document.getElementById('movBtn');
      const msgEl = document.getElementById('movMsg');
      msgEl.innerHTML = '';
      btn.disabled    = true;

      const from = document.getElementById('mFrom').value;
      const to   = document.getElementById('mTo').value;
      if (from === to) {
        msgEl.innerHTML = `<div class="alert alert-error">Quell- und Zielort dürfen nicht gleich sein.</div>`;
        btn.disabled = false;
        return;
      }

      try {
        await API.post('/movements', {
          drink_id:      Number(document.getElementById('mDrink').value),
          from_location: from,
          to_location:   to,
          quantity:      Number(document.getElementById('mQty').value),
        });
        App.toast('Umlagerung gebucht.', 'success');
        render();
      } catch (err) {
        msgEl.innerHTML = `<div class="alert alert-error">${App.esc(err.message)}</div>`;
        btn.disabled = false;
      }
    });
  }

  return { render };
})();
