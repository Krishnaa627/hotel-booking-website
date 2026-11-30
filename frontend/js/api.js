/**
 * api.js — Unified fetch() wrapper & Gold-Timer Toast Notifications
 *
 * Usage:
 *   const rooms = await api.get('/api/rooms');
 *   await api.post('/api/rooms', { room_number: '101', ... });
 *   await api.put('/api/rooms/1', { status: 'available' });
 *   await api.del('/api/rooms/1');
 *
 *   showToast('Saved successfully');
 *   showToast('Something went wrong', true);
 *   showToast('FYI message', 'info');
 */

const BASE_URL = '';   // empty = same origin (Flask serves both)

const api = {

  /**
   * Core helper — sends a fetch and returns parsed JSON.
   */
  async _request(url, method = 'GET', body = null) {
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
    };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(BASE_URL + url, options);
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  },

  get(url)        { return this._request(url, 'GET'); },
  post(url, body) { return this._request(url, 'POST',   body); },
  put(url, body)  { return this._request(url, 'PUT',    body); },
  del(url)        { return this._request(url, 'DELETE'); },
};

/**
 * showToast — displays a Midnight Sapphire notification card with
 * semantic 1.5px SVG icon, close button, and gold countdown bar (pauses on hover).
 *
 * @param {string} msg                - Message text
 * @param {boolean|string} typeOrErr  - false/'success' | true/'error' | 'info'
 * @param {number} duration           - Auto-dismiss duration in ms (default 3400)
 */
function showToast(msg, typeOrErr = false, duration = 3400) {
  let type = 'success';
  if (typeOrErr === true || typeOrErr === 'error') {
    type = 'error';
  } else if (typeOrErr === 'info') {
    type = 'info';
  }

  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.setAttribute('role', 'status');
    toast.setAttribute('aria-live', 'polite');
    document.body.appendChild(toast);
  }

  // Clear previous timers/listeners
  if (toast._timerId) {
    clearTimeout(toast._timerId);
    toast._timerId = null;
  }

  const icons = {
    success: `<svg class="toast-icon toast-icon-success" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
    error:   `<svg class="toast-icon toast-icon-error" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`,
    info:    `<svg class="toast-icon toast-icon-info" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>`,
  };

  toast.className = `z-toast z-toast-${type}`;
  toast.innerHTML = '';

  const content = document.createElement('div');
  content.className = 'z-toast-body';
  content.innerHTML = icons[type] || icons.success;

  const textSpan = document.createElement('span');
  textSpan.className = 'z-toast-msg';
  textSpan.textContent = String(msg ?? '');
  content.appendChild(textSpan);

  const closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'z-toast-close';
  closeBtn.setAttribute('aria-label', 'Dismiss notification');
  closeBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;

  const bar = document.createElement('div');
  bar.className = 'z-toast-progress';
  bar.style.animationDuration = `${duration}ms`;

  toast.appendChild(content);
  toast.appendChild(closeBtn);
  toast.appendChild(bar);

  // Trigger slide-in
  toast.classList.remove('show');
  void toast.offsetWidth;
  toast.classList.add('show');

  let remaining = duration;
  let startTime = Date.now();

  function dismiss() {
    if (toast._timerId) {
      clearTimeout(toast._timerId);
      toast._timerId = null;
    }
    toast.classList.remove('show');
  }

  function startTimer() {
    startTime = Date.now();
    toast._timerId = setTimeout(dismiss, remaining);
    bar.style.animationPlayState = 'running';
  }

  function pauseTimer() {
    if (toast._timerId) {
      clearTimeout(toast._timerId);
      toast._timerId = null;
    }
    remaining = Math.max(0, remaining - (Date.now() - startTime));
    bar.style.animationPlayState = 'paused';
  }

  closeBtn.addEventListener('click', dismiss);
  toast.onmouseenter = pauseTimer;
  toast.onmouseleave = () => {
    if (toast.classList.contains('show') && remaining > 0) {
      startTimer();
    }
  };

  startTimer();
}
