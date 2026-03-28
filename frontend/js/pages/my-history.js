/**
 * pages/my-history.js – Eigene Buchungshistorie
 */
const PageMyHistory = (() => {
  async function render() {
    App.render('<div class="card"><p>Lade Buchungen …</p></div>');

    let consumptions = [];
    try {
      consumptions = await API.get('/consumptions');
    } catch (err) {
      App.render(`<div class="alert alert-error">${App.esc(err.message)}</div>`);
      return;
    }

    // Summe nach Getränk
    const sumByDrink = {};
    consumptions.forEach(c => {
      if (!sumByDrink[c.drink_name]) sumByDrink[c.drink_name] = { qty: 0, unit: c.unit };
      sumByDrink[c.drink_name].qty += c.quantity;
    });

    const summaryRows = Object.entries(sumByDrink)
      .sort((a, b) => b[1].qty - a[1].qty)
      .map(([name, v]) => `
        <tr>
          <td>${App.esc(name)}</td>
          <td class="text-right"><strong>${v.qty}</strong> ${App.esc(v.unit)}</td>
        </tr>
      `).join('') || '<tr><td colspan="2" class="text-muted">Keine Daten.</td></tr>';

    const detailRows = consumptions.map(c => `
      <tr>
        <td>${App.fmtDate(c.date)}</td>
        <td>${App.esc(c.drink_name)}</td>
        <td>${c.quantity} ${App.esc(c.unit)}</td>
        <td>${c.location === 'kuehlschrank' ? '❄️' : '📦'} ${c.location}</td>
        <td>${App.fmtMoney(c.price_per_unit ? c.price_per_unit * c.quantity : null)}</td>
      </tr>
    `).join('') || '<tr><td colspan="5" class="text-muted">Keine Entnahmen vorhanden.</td></tr>';

    App.render(`
      <div class="card">
        <div class="card-title">🕐 Meine Buchungshistorie</div>
        <h3 style="font-size:.95rem;margin-bottom:.5rem">Zusammenfassung nach Getränk</h3>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>Getränk</th><th class="text-right">Gesamt entnommen</th></tr></thead>
            <tbody>${summaryRows}</tbody>
          </table>
        </div>
      </div>

      <div class="card mt-1">
        <div class="card-title">Alle Entnahmen (${consumptions.length})</div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr><th>Datum</th><th>Getränk</th><th>Menge</th><th>Ort</th><th>Wert</th></tr>
            </thead>
            <tbody>${detailRows}</tbody>
          </table>
        </div>
      </div>
    `);
  }

  return { render };
})();
