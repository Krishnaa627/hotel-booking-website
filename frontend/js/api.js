/**
 * api.js — tiny fetch() wrapper
 *
 * Usage:
 *   const rooms = await api.get('/api/rooms');
 *   await api.post('/api/rooms', { room_number: '101', ... });
 *   await api.put('/api/rooms/1', { status: 'available' });
 *   await api.del('/api/rooms/1');
 *
 * On error it throws an Error with the server's JSON "error" message.
 */

const BASE_URL = '';   // empty = same origin (Flask serves both)

const api = {

  /**
   * Core helper — sends a fetch and returns parsed JSON.
   * @param {string} url        - API path, e.g. "/api/rooms"
   * @param {string} method     - HTTP method
   * @param {object|null} body  - data to send (auto-serialised to JSON)
   */
  async _request(url, method = 'GET', body = null) {
    const options = {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',   // send cookies (for Flask session)
    };
    if (body) options.body = JSON.stringify(body);

    const res = await fetch(BASE_URL + url, options);

    // Parse response as JSON
    const data = await res.json().catch(() => ({}));

    if (!res.ok) {
      // Throw a readable error so callers can catch it
      throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
  },

  get(url)            { return this._request(url, 'GET'); },
  post(url, body)     { return this._request(url, 'POST',   body); },
  put(url, body)      { return this._request(url, 'PUT',    body); },
  del(url)            { return this._request(url, 'DELETE'); },
};

/**
 * showToast — shows a small notification at the bottom-right corner.
 * @param {string} msg     - message text
 * @param {boolean} isErr  - true = red error style
 */
function showToast(msg, isErr = false) {
  let toast = document.getElementById('toast');
  if (!toast) {
    // Create the toast element if it doesn't exist yet
    toast = document.createElement('div');
    toast.id = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = msg;
  toast.style.background = isErr ? 'var(--color-danger)' : 'var(--color-text)';
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 3000);
}
