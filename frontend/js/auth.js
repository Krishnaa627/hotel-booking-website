/**
 * auth.js — The Zayra Admin Authentication & Split-Card Login Controller
 *
 * • Hides sidebar, mobile topbar, and mainContent when logged out so nothing peeks behind #loginScreen.
 * • Resets username & password inputs on init and logout (no prefilled credentials).
 * • Handles Show/Hide Password eye toggle.
 * • Handles POST /api/auth/login with loading spinner & inline error shake animation.
 * • Attaches Bearer token to api._request and wires #logoutBtn.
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
   */
  function patchApiWithToken() {
    api._request = async function (url, method = 'GET', body = null) {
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

  /* ── Input Reset & Password Visibility Toggle ────────────── */

  function resetLoginFields() {
    const userInput = document.getElementById('loginUser');
    const passInput = document.getElementById('loginPass');
    const errBox    = document.getElementById('loginError');
    const eyeShow   = document.getElementById('eyeIconShow');
    const eyeHide   = document.getElementById('eyeIconHide');
    const toggleBtn = document.getElementById('togglePasswordBtn');

    if (userInput) userInput.value = '';
    if (passInput) {
      passInput.value = '';
      passInput.type  = 'password';
    }
    if (eyeShow) eyeShow.style.display = 'block';
    if (eyeHide) eyeHide.style.display = 'none';
    if (toggleBtn) {
      toggleBtn.setAttribute('aria-label', 'Show password');
      toggleBtn.setAttribute('title', 'Show password');
    }
    if (errBox) {
      errBox.textContent = '';
      errBox.style.display = 'none';
    }
  }

  function wireLoginForm() {
    const form      = document.getElementById('loginForm');
    const toggleBtn = document.getElementById('togglePasswordBtn');
    const passInput = document.getElementById('loginPass');
    const eyeShow   = document.getElementById('eyeIconShow');
    const eyeHide   = document.getElementById('eyeIconHide');

    if (form && !form.dataset.wired) {
      form.addEventListener('submit', handleLogin);
      form.dataset.wired = 'true';
    }

    if (toggleBtn && passInput && !toggleBtn.dataset.wired) {
      toggleBtn.addEventListener('click', () => {
        const isPassword = passInput.type === 'password';
        passInput.type = isPassword ? 'text' : 'password';
        if (eyeShow) eyeShow.style.display = isPassword ? 'none' : 'block';
        if (eyeHide) eyeHide.style.display = isPassword ? 'block' : 'none';
        const label = isPassword ? 'Hide password' : 'Show password';
        toggleBtn.setAttribute('aria-label', label);
        toggleBtn.setAttribute('title', label);
      });
      toggleBtn.dataset.wired = 'true';
    }
  }

  function triggerErrorShake() {
    const card = document.getElementById('loginSplitCard');
    if (!card) return;
    card.classList.remove('login-shake');
    void card.offsetWidth; // force reflow to restart animation
    card.classList.add('login-shake');
  }

  /* ── Handle login form submit ────────────────────────────── */

  async function handleLogin(e) {
    e.preventDefault();
    const userInput = document.getElementById('loginUser');
    const passInput = document.getElementById('loginPass');
    const errBox    = document.getElementById('loginError');
    const btn       = document.getElementById('loginSubmitBtn');
    const spinner   = document.getElementById('loginSpinner');
    const btnLabel  = document.getElementById('loginBtnLabel');

    const username = userInput ? userInput.value.trim() : '';
    const password = passInput ? passInput.value : '';

    if (errBox) errBox.style.display = 'none';

    if (!username || !password) {
      if (errBox) {
        errBox.textContent = 'Please enter both username and password.';
        errBox.style.display = 'block';
      }
      triggerErrorShake();
      return;
    }

    if (btn) btn.disabled = true;
    if (spinner) spinner.style.display = 'inline-block';
    if (btnLabel) btnLabel.textContent = 'Signing in...';

    try {
      const res = await api.post('/api/auth/login', { username, password });
      saveToken(res.data.token);
      patchApiWithToken();
      resetLoginFields();
      location.hash = '#dashboard';
      showMainApp();
    } catch (err) {
      if (errBox) {
        errBox.textContent = err.message || 'Invalid username or password.';
        errBox.style.display = 'block';
      }
      triggerErrorShake();
    } finally {
      if (btn) btn.disabled = false;
      if (spinner) spinner.style.display = 'none';
      if (btnLabel) btnLabel.textContent = 'Sign In';
    }
  }

  /* ── Show / hide the main app vs login screen ────────────── */

  function showMainApp() {
    const sidebar  = document.getElementById('sidebar');
    const topbar   = document.getElementById('mobileTopbar');
    const backdrop = document.getElementById('sidebarBackdrop');
    const main     = document.getElementById('mainContent');
    const loginSec = document.getElementById('loginScreen');

    if (loginSec) loginSec.style.display = 'none';
    if (sidebar)  sidebar.style.display  = '';
    if (topbar)   topbar.style.display   = '';
    if (backdrop) backdrop.style.display = '';
    if (main)     main.style.display     = '';
  }

  function showLoginScreen() {
    const sidebar  = document.getElementById('sidebar');
    const topbar   = document.getElementById('mobileTopbar');
    const backdrop = document.getElementById('sidebarBackdrop');
    const main     = document.getElementById('mainContent');
    const loginSec = document.getElementById('loginScreen');

    if (sidebar)  sidebar.style.display  = 'none';
    if (topbar)   topbar.style.display   = 'none';
    if (backdrop) backdrop.style.display = 'none';
    if (main)     main.style.display     = 'none';

    if (loginSec) {
      loginSec.style.display = 'flex';
    }

    wireLoginForm();
    resetLoginFields();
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
    wireLoginForm();
    resetLoginFields();

    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) logoutBtn.addEventListener('click', logout);

    if (!getToken()) {
      showLoginScreen();
      return;
    }

    try {
      await api.get('/api/auth/me');
      showMainApp();
    } catch (_) {
      clearToken();
      showLoginScreen();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
