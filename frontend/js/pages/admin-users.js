/**
 * pages/admin-users.js – Benutzerverwaltung (Admin)
 */
const PageAdminUsers = (() => {
  let users = [];

  async function render() {
    App.render('<div class="card"><p>Lade Benutzer …</p></div>');
    try {
      users = await API.get('/users');
    } catch (err) {
      App.render(`<div class="alert alert-error">${App.esc(err.message)}</div>`);
      return;
    }
    draw();
  }

  function draw() {
    const rows = users.map(u => `
      <tr>
        <td>${App.esc(u.name)}</td>
        <td>${App.esc(u.email)}</td>
        <td><span class="badge ${u.role === 'admin' ? 'badge-blue' : 'badge-green'}">${u.role === 'admin' ? 'Admin' : 'Benutzer'}</span></td>
        <td>
          <div class="btn-row">
            <button class="btn btn-sm btn-outline" onclick="UserEdit(${u.id})">Bearbeiten</button>
            <button class="btn btn-sm btn-danger"  onclick="UserDelete(${u.id})">Löschen</button>
          </div>
        </td>
      </tr>
    `).join('') || '<tr><td colspan="4" class="text-muted">Keine Benutzer.</td></tr>';

    App.render(`
      <div class="card">
        <div class="flex-between mb-1">
          <h2 class="card-title" style="margin:0;border:0">👥 Benutzerverwaltung</h2>
          <button class="btn btn-primary btn-sm" onclick="UserNew()">+ Neuer Benutzer</button>
        </div>
        <div class="table-wrapper">
          <table>
            <thead><tr><th>Name</th><th>E-Mail</th><th>Rolle</th><th>Aktionen</th></tr></thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
      </div>

      <!-- Dialog -->
      <div id="userDialog" class="hidden">
        <div class="login-wrap" style="position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:200">
          <div class="login-card" style="max-width:440px">
            <h2 id="userDialogTitle" style="margin-bottom:1rem">Benutzer</h2>
            <div id="userDialogMsg"></div>
            <form id="userDialogForm">
              <input type="hidden" id="udId" />
              <div class="form-group">
                <label>Name *</label>
                <input id="udName" required />
              </div>
              <div class="form-group">
                <label>E-Mail *</label>
                <input type="email" id="udEmail" required />
              </div>
              <div class="form-group">
                <label id="udPassLabel">Passwort *</label>
                <input type="password" id="udPass" autocomplete="new-password" />
                <small class="text-muted" id="udPassHint"></small>
              </div>
              <div class="form-group">
                <label>Rolle</label>
                <select id="udRole">
                  <option value="user">Benutzer</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
              <div class="btn-row mt-1">
                <button type="submit" class="btn btn-primary">Speichern</button>
                <button type="button" class="btn btn-outline" onclick="UserDialogClose()">Abbrechen</button>
              </div>
            </form>
          </div>
        </div>
      </div>
    `);
  }

  window.UserNew = function() {
    document.getElementById('userDialogTitle').textContent = 'Neuer Benutzer';
    document.getElementById('udId').value    = '';
    document.getElementById('udName').value  = '';
    document.getElementById('udEmail').value = '';
    document.getElementById('udPass').value  = '';
    document.getElementById('udPass').required = true;
    document.getElementById('udPassHint').textContent = '';
    document.getElementById('udRole').value  = 'user';
    document.getElementById('userDialogMsg').innerHTML = '';
    document.getElementById('userDialog').classList.remove('hidden');
    document.getElementById('userDialogForm').onsubmit = saveNew;
  };

  window.UserEdit = function(id) {
    const u = users.find(x => x.id === id);
    if (!u) return;
    document.getElementById('userDialogTitle').textContent = 'Benutzer bearbeiten';
    document.getElementById('udId').value    = u.id;
    document.getElementById('udName').value  = u.name;
    document.getElementById('udEmail').value = u.email;
    document.getElementById('udPass').value  = '';
    document.getElementById('udPass').required = false;
    document.getElementById('udPassHint').textContent = 'Leer lassen, um Passwort nicht zu ändern.';
    document.getElementById('udRole').value  = u.role;
    document.getElementById('userDialogMsg').innerHTML = '';
    document.getElementById('userDialog').classList.remove('hidden');
    document.getElementById('userDialogForm').onsubmit = saveEdit;
  };

  window.UserDialogClose = function() {
    document.getElementById('userDialog').classList.add('hidden');
  };

  async function saveNew(e) {
    e.preventDefault();
    try {
      await API.post('/users', {
        name:     document.getElementById('udName').value.trim(),
        email:    document.getElementById('udEmail').value.trim(),
        password: document.getElementById('udPass').value,
        role:     document.getElementById('udRole').value,
      });
      App.toast('Benutzer angelegt.', 'success');
      UserDialogClose();
      render();
    } catch (err) {
      document.getElementById('userDialogMsg').innerHTML =
        `<div class="alert alert-error">${App.esc(err.message)}</div>`;
    }
  }

  async function saveEdit(e) {
    e.preventDefault();
    const id   = document.getElementById('udId').value;
    const pass = document.getElementById('udPass').value;
    const body = {
      name:  document.getElementById('udName').value.trim(),
      email: document.getElementById('udEmail').value.trim(),
      role:  document.getElementById('udRole').value,
    };
    if (pass) body.password = pass;

    try {
      await API.put(`/users/${id}`, body);
      App.toast('Benutzer aktualisiert.', 'success');
      UserDialogClose();
      render();
    } catch (err) {
      document.getElementById('userDialogMsg').innerHTML =
        `<div class="alert alert-error">${App.esc(err.message)}</div>`;
    }
  }

  window.UserDelete = async function(id) {
    if (!confirm('Benutzer wirklich löschen? Alle zugehörigen Daten bleiben erhalten.')) return;
    try {
      await API.del(`/users/${id}`);
      App.toast('Benutzer gelöscht.', 'success');
      render();
    } catch (err) {
      App.toast(err.message, 'error');
    }
  };

  return { render };
})();
