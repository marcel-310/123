/**
 * pages/stocks.js – Bestandsübersicht
 */
const PageStocks = (() => {
  async function render() {
    App.render('<div class="card"><p>Lade Bestände …</p></div>');

    let stocks = [];
    try {
      stocks = await API.get('/stocks');
    } catch (err) {
      App.render(`<div class="alert alert-error">${App.esc(err.message)}</div>`);
      return;
    }

    // Getränkeliste aufbauen: { drink_id, drink_name, category, unit, lager, kuehlschrank }
    const byDrink = {};
    stocks.forEach(s => {
      if (!byDrink[s.drink_id]) {
        byDrink[s.drink_id] = {
          id: s.drink_id, name: s.drink_name, category: s.category || '–',
          unit: s.unit, lager: 0, kuehlschrank: 0, active: s.active
        };
      }
      byDrink[s.drink_id][s.location] = s.quantity;
    });

    const drinks = Object.values(byDrink);
    const categories = ['Alle', ...new Set(drinks.map(d => d.category).filter(Boolean).sort())];

    function stockClass(q) {
      if (q <= 0)  return 'stock-low';
      if (q <= 3)  return 'stock-medium';
      return 'stock-ok';
    }

    function buildRows(filter) {
      const filtered = filter === 'Alle' ? drinks : drinks.filter(d => d.category === filter);
      if (!filtered.length) return '<tr><td colspan="5" class="text-muted">Keine Einträge.</td></tr>';
      return filtered.map(d => `
        <tr>
          <td>${App.esc(d.name)}</td>
          <td><span class="badge badge-blue">${App.esc(d.category)}</span></td>
          <td class="${stockClass(d.lager)}">${d.lager} ${App.esc(d.unit)}</td>
          <td class="${stockClass(d.kuehlschrank)}">${d.kuehlschrank} ${App.esc(d.unit)}</td>
          <td>${d.lager + d.kuehlschrank} ${App.esc(d.unit)}</td>
        </tr>
      `).join('');
    }

    App.render(`
      <div class="card">
        <div class="flex-between mb-1">
          <h2 class="card-title" style="margin:0;border:0">Bestandsübersicht</h2>
        </div>

        <div class="filter-bar mb-1">
          <div class="form-group">
            <label for="catFilter">Kategorie</label>
            <select id="catFilter">
              ${categories.map(c => `<option>${App.esc(c)}</option>`).join('')}
            </select>
          </div>
        </div>

        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Getränk</th>
                <th>Kategorie</th>
                <th>📦 Lager</th>
                <th>❄️ Kühlschrank</th>
                <th>Gesamt</th>
              </tr>
            </thead>
            <tbody id="stocksBody">
              ${buildRows('Alle')}
            </tbody>
          </table>
        </div>
        <p class="text-muted mt-1">
          🔴 = leer &nbsp; 🟡 = niedrig (≤3) &nbsp; 🟢 = ausreichend
        </p>
      </div>
    `);

    document.getElementById('catFilter').addEventListener('change', e => {
      document.getElementById('stocksBody').innerHTML = buildRows(e.target.value);
    });
  }

  return { render };
})();
