/**
 * pages/consume.js – Getränk entnehmen
 */
const PageConsume = (() => {
  async function render() {
    App.render('<div class="card"><p>Lade Getränkeliste …</p></div>');

    let drinks = [], stocks = [];
    try {
      [drinks, stocks] = await Promise.all([API.get('/drinks'), API.get('/stocks')]);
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

    function stockInfo(drinkId, location) {
      return stockMap[drinkId]?.[location] ?? 0;
    }

    App.render(`
      <div class="card">
        <div class="card-title">🥤 Getränk entnehmen</div>
        <div id="consumeMsg"></div>
        <form id="consumeForm">
          <div class="form-group">
            <label for="cDrink">Getränk</label>
            <select id="cDrink" required>
              <option value="">– Bitte wählen –</option>
              ${drinks.map(d => `<option value="${d.id}">${App.esc(d.name)} (${App.esc(d.unit)})</option>`).join('')}
            </select>
          </div>
          <div class="form-group">
            <label for="cLocation">Ort</label>
            <select id="cLocation">
              <option value="kuehlschrank">Kühlschrank</option>
              <option value="lager">Lager</option>
            </select>
          </div>
          <div class="form-group">
            <label for="cQty">Anzahl</label>
            <input type="number" id="cQty" value="1" min="1" max="100" required />
          </div>

          <!-- Bestandsanzeige -->
          <div id="stockHint" class="alert alert-info hidden"></div>

          <div class="btn-row mt-1">
            <button type="submit" class="btn btn-primary" id="consumeBtn">✓ Entnehmen</button>
            <a href="#dashboard" class="btn btn-outline">Abbrechen</a>
          </div>
        </form>

        <!-- Kürzlich gebuchte Entnahmen (letzte 5) -->
        <div id="recentSection" class="mt-2 hidden">
          <div class="card-title" style="font-size:.95rem">Zuletzt entnommen</div>
          <div id="recentList"></div>
        </div>
      </div>
    `);

    // Bestandshinweis aktualisieren wenn Getränk oder Ort gewechselt wird
    function updateHint() {
      const drinkId  = document.getElementById('cDrink').value;
      const location = document.getElementById('cLocation').value;
      const hint     = document.getElementById('stockHint');
      if (!drinkId) { hint.classList.add('hidden'); return; }
      const qty = stockInfo(drinkId, location);
      hint.classList.remove('hidden');
      hint.textContent = `Verfügbar am gewählten Ort: ${qty}`;
      hint.className   = `alert ${qty <= 0 ? 'alert-error' : qty <= 3 ? 'alert-info' : 'alert-success'}`;
    }

    document.getElementById('cDrink').addEventListener('change', updateHint);
    document.getElementById('cLocation').addEventListener('change', updateHint);

    document.getElementById('consumeForm').addEventListener('submit', async e => {
      e.preventDefault();
      const btn    = document.getElementById('consumeBtn');
      const msgEl  = document.getElementById('consumeMsg');
      msgEl.innerHTML = '';
      btn.disabled = true;

      try {
        await API.post('/consumptions', {
          drink_id: Number(document.getElementById('cDrink').value),
          location: document.getElementById('cLocation').value,
          quantity: Number(document.getElementById('cQty').value),
        });
        App.toast('Entnahme gebucht! 🥤', 'success');
        // Formular zurücksetzen und Bestand neu laden
        render();
      } catch (err) {
        msgEl.innerHTML = `<div class="alert alert-error">${App.esc(err.message)}</div>`;
        btn.disabled = false;
      }
    });

    // Letzte eigene Entnahmen laden
    try {
      const recent = await API.get('/consumptions');
      const last5  = recent.slice(0, 5);
      if (last5.length) {
        document.getElementById('recentSection').classList.remove('hidden');
        document.getElementById('recentList').innerHTML = `
          <div class="table-wrapper">
            <table>
              <thead><tr><th>Datum</th><th>Getränk</th><th>Menge</th><th>Ort</th><th></th></tr></thead>
              <tbody>
                ${last5.map(c => `
                  <tr>
                    <td>${App.fmtDate(c.date)}</td>
                    <td>${App.esc(c.drink_name)}</td>
                    <td>${c.quantity} ${App.esc(c.unit)}</td>
                    <td>${c.location === 'kuehlschrank' ? '❄️ Kühlschrank' : '📦 Lager'}</td>
                    <td>
                      <button class="btn btn-sm btn-danger" onclick="cancelConsumption(${c.id})">Storno</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        `;
      }
    } catch { /* ignorieren */ }
  }

  // Storno-Funktion (global, wird per onclick aufgerufen)
  window.cancelConsumption = async function(id) {
    if (!confirm('Entnahme stornieren?')) return;
    try {
      await API.del(`/consumptions/${id}`);
      App.toast('Storno erfolgreich.', 'success');
      render();
    } catch (err) {
      App.toast(err.message, 'error');
    }
  };

  return { render };
})();
