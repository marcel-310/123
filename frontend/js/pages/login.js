/**
 * pages/login.js – Login-Seite
 */
const PageLogin = (() => {
  function render() {
    App.render(`
      <div class="login-wrap">
        <div class="login-card">
          <h1>🥤 Getränkeverwaltung</h1>
          <div id="loginError"></div>
          <form id="loginForm">
            <div class="form-group">
              <label for="loginEmail">E-Mail</label>
              <input type="email" id="loginEmail" autocomplete="email" required placeholder="max@example.com" />
            </div>
            <div class="form-group">
              <label for="loginPassword">Passwort</label>
              <input type="password" id="loginPassword" autocomplete="current-password" required placeholder="••••••••" />
            </div>
            <button type="submit" class="btn btn-primary btn-full mt-1" id="loginBtn">Anmelden</button>
          </form>
        </div>
      </div>
    `);

    document.getElementById('loginForm').addEventListener('submit', async e => {
      e.preventDefault();
      const btn   = document.getElementById('loginBtn');
      const errEl = document.getElementById('loginError');
      errEl.innerHTML = '';
      btn.disabled    = true;
      btn.textContent = 'Bitte warten …';

      try {
        const { token, user } = await API.post('/auth/login', {
          email:    document.getElementById('loginEmail').value.trim(),
          password: document.getElementById('loginPassword').value,
        });
        App.setUser(user, token);
      } catch (err) {
        errEl.innerHTML = `<div class="alert alert-error">${App.esc(err.message)}</div>`;
        btn.disabled    = false;
        btn.textContent = 'Anmelden';
      }
    });
  }

  return { render };
})();
