/**
 * pages/admin-drinks.js – Getränkearten verwalten (Admin)
 */
const PageAdminDrinks = (() => {
  let drinks = [];

  async function render() {
    App.render('<div class="card"><p>Lade Getränke …</p></div>');
    try {
      drinks = await API.get('/drinks?all=true');
    } catch (err) {
      App.render(`<div class="alert alert-error">${App.esc(err.message)}</div>`);
      return;
    }
    draw();
  }

  function draw() {
    const rows = drinks.map(d => `
      <tr>
        <td>${App.esc(d.name)}</td>
        <td>${App.esc(d.category || '–')}</td>
        <td>${App.esc(d.unit)}</td>
        <td><span class="badge ${d.active ? 'badge-green' : 'badge-red'}">${d.active ? 'Aktiv' : 'Inaktiv'}</span></td>
        <td>
          <div class="btn-row">
            <button class="btn btn-sm btn-outline" onclick="DrinkEdit(${d.id})">Bearbeiten</button>
            <button class="btn btn-sm btn-danger"  onclick="DrinkToggle(${d.id}, ${d.active})">${d.active ? 'Deaktivieren' : 'Aktivieren'}</button>
          </div>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="5" class="text-muted">Keine Getränke vorhanden.</td></tr>';

    App.render(`
      <div class="card">
        <div class="flex-between mb-1">
          <h2 class="card-title" style="margin:0;border:0">🍺 Getränke verwalten</h2>
          <button class="btn btn-primary btn-sm" onclick="DrinkNew()">+ Neu</button>
        </div>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr><th>Name</th><th>Kategorie</th><th>Einheit</th><th>Status</th><th>Aktionen</th></tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>

      <!-- Dialog-Overlay -->
      <div id="drinkDialog" class="hidden">
        <div class="login-wrap" style="position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:200">
          <div class="login-card" style="max-width:440px">
            <h2 id="drinkDialogTitle" style="margin-bottom:1rem">Getränk</h2>
            <div id="drinkDialogMsg"></div>
            <form id="drinkDialogForm">
              <input type="hidden" id="ddId" />
              <div class="form-group">
                <label>Name *</label>
                <input id="ddName" required />
              </div>
              <div class="form-group">
                <label>Kategorie</label>
                <input id="ddCategory" placeholder="Softdrink, Bier, Wasser …" />
              </div>
              <div class="form-group">
                <label>Einheit</label>
                <select id="ddUnit">
                  <option>Flasche</option>
                  <option>Dose</option>
                  <option>Karton</option>
                  <option>Liter</option>
                </select>
              </div>
              <div class="btn-row mt-1">
                <button type="submit" class="btn btn-primary">Speichern</button>
                <button type="button" class="btn btn-outline" onclick="DrinkDialogClose()">Abbrechen</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `);
  }

  window.DrinkNew = function() {
    document.getElementById('drinkDialogTitle').textContent = 'Neues Getränk';
    document.getElementById('ddId').value = '';
    document.getElementById('ddName').value = '';
    document.getElementById('ddCategory').value = '';
    document.getElementById('ddUnit').value = 'Flasche';
    document.getElementById('drinkDialogMsg').innerHTML = '';
    document.getElementById('drinkDialog').classList.remove('hidden');
    document.getElementById('drinkDialogForm').onsubmit = saveNew;
  };

  window.DrinkEdit = function(id) {
    const d = drinks.find(x => x.id === id);
    if (!d) return;
    document.getElementById('drinkDialogTitle').textContent = 'Getränk bearbeiten';
    document.getElementById('ddId').value = d.id;
    document.getElementById('ddName').value = d.name;
    document.getElementById('ddCategory').value = d.category || '';
    document.getElementById('ddUnit').value = d.unit;
    document.getElementById('drinkDialogMsg').innerHTML = '';
    document.getElementById('drinkDialog').classList.remove('hidden');
    document.getElementById('drinkDialogForm').onsubmit = saveEdit;
  };

  window.DrinkDialogClose = function() {
    document.getElementById('drinkDialog').classList.add('hidden');
  };

  async function saveNew(e) {
    e.preventDefault();
    try {
      await API.post('/drinks', {
        name:     document.getElementById('ddName').value.trim(),
        category: document.getElementById('ddCategory').value.trim(),
        unit:     document.getElementById('ddUnit').value,
      });
      App.toast('Getränk angelegt.', 'success');
      DrinkDialogClose();
      render();
    } catch (err) {
      document.getElementById('drinkDialogMsg').innerHTML =
        `<div class="alert alert-error">${App.esc(err.message)}</div>`;
    }
  }

  async function saveEdit(e) {
    e.preventDefault();
    const id = document.getElementById('ddId').value;
    try {
      await API.put(`/drinks/${id}`, {
        name:     document.getElementById('ddName').value.trim(),
        category: document.getElementById('ddCategory').value.trim(),
        unit:     document.getElementById('ddUnit').value,
      });
      App.toast('Getränk aktualisiert.', 'success');
      DrinkDialogClose();
      render();
    } catch (err) {
      document.getElementById('drinkDialogMsg').innerHTML =
        `<div class="alert alert-error">${App.esc(err.message)}</div>`;
    }
  }

  window.DrinkToggle = async function(id, active) {
    const action = active ? 'deaktivieren' : 'aktivieren';
    if (!confirm(`Getränk ${action}?`)) return;
    try {
      if (active) {
        await API.del(`/drinks/${id}`);
      } else {
        await API.put(`/drinks/${id}`, { active: true });
      }
      App.toast('Getränk aktualisiert.', 'success');
      render();
    } catch (err) {
      App.toast(err.message, 'error');
    }
  };

  return { render };
})();
