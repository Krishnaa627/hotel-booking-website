/**
 * auth.js — Login page logic
 *
 * Shows a login form; on submit calls POST /api/auth/login.
 * Saves the token to localStorage, then redirects to the dashboard.
 * Also wires the logout button in the sidebar.
 */

(function () {

  /* ── Token helpers ───────────────────────────────────────── */

  function saveToken(token) {
    localStorage.setItem('hg_token', token);
  }

  function getToken() {
    return localStorage.getItem('hg_token');
  }

  function clearToken() {
    localStorage.removeItem('hg_token');
  }

  /**
   * Attach the saved token to every api._request automatically.
   * We patch api._request once so all pages benefit.
   */
  function patchApiWithToken() {
    const original = api._request.bind(api);
    api._request = async function (url, method, body) {
      const token = getToken();
      const options = {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'X-Auth-Token': token } : {}),
        },
        credentials: 'include',
      };
      if (body) options.body = JSON.stringify(body);
      const res = await fetch(url, options);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      return data;
    };
  }

  /* ── Build the login form HTML ───────────────────────────── */

  function renderLoginPage() {
    const section = document.getElementById('page-login');
    if (!section) return;

    section.innerHTML = `
      <div class="auth-wrap">
        <div class="card auth-card">
          <div class="auth-logo">🏨</div>
          <h1 class="auth-title">Hotel Grand</h1>
          <p class="auth-subtitle">Admin Sign In</p>

          <form id="loginForm" autocomplete="off">
            <div class="form-group">
              <label class="form-label" for="loginUser">Username</label>
              <input class="form-input" id="loginUser" type="text"
                     placeholder="admin" required autocomplete="username" />
            </div>
            <div class="form-group">
              <label class="form-label" for="loginPass">Password</label>
              <input class="form-input" id="loginPass" type="password"
                     placeholder="••••••••" required autocomplete="current-password" />
            </div>
            <div id="loginError" class="auth-error" style="display:none"></div>
            <button class="btn btn-primary auth-submit" type="submit">Sign In</button>
          </form>
        </div>
      </div>
    `;

    document.getElementById('loginForm').addEventListener('submit', handleLogin);
  }

  /* ── Handle login form submit ────────────────────────────── */

  async function handleLogin(e) {
    e.preventDefault();
    const username = document.getElementById('loginUser').value.trim();
    const password = document.getElementById('loginPass').value;
    const errBox   = document.getElementById('loginError');
    const btn      = e.target.querySelector('button[type="submit"]');

    errBox.style.display = 'none';
    btn.disabled = true;
    btn.textContent = 'Signing in…';

    try {
      const res = await api.post('/api/auth/login', { username, password });
      saveToken(res.data.token);
      patchApiWithToken();
      // Go to dashboard
      location.hash = '#dashboard';
      showMainApp();
    } catch (err) {
      errBox.textContent = err.message || 'Login failed. Check your credentials.';
      errBox.style.display = 'block';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  }

  /* ── Show / hide the main app vs login screen ────────────── */

  function showMainApp() {
    document.getElementById('sidebar').style.display = '';
    document.getElementById('mainContent').style.display = '';
    const loginSec = document.getElementById('page-login');
    if (loginSec) loginSec.style.display = 'none';
  }

  function showLoginScreen() {
    document.getElementById('sidebar').style.display = 'none';
    document.getElementById('mainContent').style.display = 'none';

    // Make sure the login section exists
    let loginSec = document.getElementById('page-login');
    if (!loginSec) {
      loginSec = document.createElement('section');
      loginSec.id = 'page-login';
      loginSec.className = 'page active';
      document.body.appendChild(loginSec);
    }
    loginSec.style.display = '';
    renderLoginPage();
  }

  /* ── Logout ──────────────────────────────────────────────── */

  async function logout() {
    try {
      await api.post('/api/auth/logout', {});
    } catch (_) { /* ignore */ }
    clearToken();
    showLoginScreen();
  }

  /* ── Init: check if already logged in ───────────────────── */

  async function init() {
    patchApiWithToken();

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', logout);

    if (!getToken()) {
      showLoginScreen();
      return;
    }

    // Verify the token is still valid
    try {
      await api.get('/api/auth/me');
      showMainApp();
    } catch (_) {
      clearToken();
      showLoginScreen();
    }
  }

  // Run after DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
