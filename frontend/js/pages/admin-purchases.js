/**
 * pages/admin-purchases.js – Wareneingänge erfassen und anzeigen (Admin)
 */
const PageAdminPurchases = (() => {
  async function render() {
    App.render('<div class="card"><p>Lade …</p></div>');

    let drinks = [], purchases = [];
    try {
      [drinks, purchases] = await Promise.all([API.get('/drinks'), API.get('/purchases')]);
    } catch (err) {
      App.render(`<div class="alert alert-error">${App.esc(err.message)}</div>`);
      return;
    }

    const drinkOptions = drinks.map(d =>
      `<option value="${d.id}">${App.esc(d.name)} (${App.esc(d.unit)})</option>`
    ).join('');

    const rows = purchases.map(p => `
      <tr>
        <td>${App.fmtDateOnly(p.date)}</td>
        <td>${App.esc(p.drink_name)}</td>
        <td>${p.quantity} ${App.esc(p.unit)}</td>
        <td class="text-right">${App.fmtMoney(p.total_cost)}</td>
        <td class="text-right">${App.fmtMoney(p.unit_cost)}</td>
        <td>${App.esc(p.comment || '–')}</td>
      </tr>
    `).join('') || '<tr><td colspan="6" class="text-muted">Noch keine Wareneingänge.</td></tr>';

    App.render(`
      <div class="card">
        <div class="card-title">🛒 Wareneingang buchen</div>
        <div id="purchaseMsg"></div>
        <form id="purchaseForm">
          <div class="form-group">
            <label>Getränk *</label>
            <select id="pDrink" required><option value="">– Bitte wählen –</option>${drinkOptions}</select>
          </div>
          <div class="form-group">
            <label>Menge (Stück) *</label>
            <input type="number" id="pQty" min="1" required placeholder="z.B. 24" />
          </div>
          <div class="form-group">
            <label>Gesamtkosten (€) *</label>
            <input type="number" id="pCost" min="0" step="0.01" required placeholder="z.B. 14.99" />
          </div>
          <div id="unitCostPreview" class="text-muted" style="margin-bottom:.5rem"></div>
          <div class="form-group">
            <label>Datum</label>
            <input type="date" id="pDate" value="${new Date().toISOString().slice(0,10)}" />
          </div>
          <div class="form-group">
            <label>Kommentar (optional)</label>
            <input id="pComment" placeholder="z.B. Rewe Sonderangebot" />
          </div>
          <div class="btn-row mt-1">
            <button type="submit" class="btn btn-primary" id="purchaseBtn">✓ Speichern</button>
          </div>
        </form>
      </div>

      <div class="card mt-1">
        <div class="flex-between mb-1">
          <div class="card-title" style="margin:0;border:0">Bisherige Wareneingänge (${purchases.length})</div>
          <button class="btn btn-outline btn-sm" onclick="API.download('/reports/export/purchases').catch(e => App.toast(e.message,'error'))">
            ⬇ CSV-Export
          </button>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr><th>Datum</th><th>Getränk</th><th>Menge</th><th class="text-right">Gesamt</th><th class="text-right">Stückpreis</th><th>Kommentar</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>
    `);

    // Live-Stückpreisvorschau
    function updatePreview() {
      const qty  = Number(document.getElementById('pQty').value);
      const cost = Number(document.getElementById('pCost').value);
      const el   = document.getElementById('unitCostPreview');
      if (qty > 0 && cost >= 0) {
        el.textContent = `Stückpreis: ${App.fmtMoney(cost / qty)}`;
      } else {
        el.textContent = '';
      }
    }
    document.getElementById('pQty').addEventListener('input', updatePreview);
    document.getElementById('pCost').addEventListener('input', updatePreview);

    document.getElementById('purchaseForm').addEventListener('submit', async e => {
      e.preventDefault();
      const btn   = document.getElementById('purchaseBtn');
      const msgEl = document.getElementById('purchaseMsg');
      msgEl.innerHTML = '';
      btn.disabled    = true;

      try {
        await API.post('/purchases', {
          drink_id:   Number(document.getElementById('pDrink').value),
          quantity:   Number(document.getElementById('pQty').value),
          total_cost: Number(document.getElementById('pCost').value),
          date:       document.getElementById('pDate').value,
          comment:    document.getElementById('pComment').value.trim(),
        });
        App.toast('Wareneingang gespeichert. Lagerbestand erhöht.', 'success');
        render();
      } catch (err) {
        msgEl.innerHTML = `<div class="alert alert-error">${App.esc(err.message)}</div>`;
        btn.disabled = false;
      }
    });
  }

  return { render };
})();
