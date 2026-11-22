/**
 * dashboard.js — Admin Dashboard
 *
 * Fetches GET /api/admin/stats and renders:
 *   - 4 stat cards (total bookings, revenue, available rooms, today's check-ins)
 *   - A table of the 5 latest reservations
 */

(function () {

  /* ── Helpers ─────────────────────────────────────────────── */

  /** Format a number as Indian Rupees */
  function rupees(n) {
    return '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 0 });
  }

  /** Format an ISO date string to "22 Nov 2026" */
  function fmtDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  }

  /** Return a badge HTML string for a reservation status */
  function statusBadge(status) {
    const map = {
      pending:   'badge-warning',
      confirmed: 'badge-success',
      cancelled: 'badge-danger',
      completed: 'badge-neutral',
    };
    const cls = map[status] || 'badge-neutral';
    return `<span class="badge ${cls}">${status}</span>`;
  }

  /* ── Render skeleton while loading ──────────────────────── */

  function renderSkeleton(section) {
    section.innerHTML = `
      <h1>Dashboard</h1>
      <div class="stats-grid">
        ${['', '', '', ''].map(() => `
          <div class="stat-card card">
            <div class="skeleton" style="height:1rem;width:60%;margin-bottom:.5rem"></div>
            <div class="skeleton" style="height:2rem;width:40%"></div>
          </div>`).join('')}
      </div>
      <div class="card" style="margin-top:var(--space-6)">
        <div class="skeleton" style="height:1.5rem;width:30%;margin-bottom:var(--space-4)"></div>
        <div class="skeleton" style="height:14rem"></div>
      </div>
    `;
  }

  /* ── Render real data ────────────────────────────────────── */

  function renderStats(section, stats) {
    // Build stat cards
    const cards = [
      { icon: '📋', label: 'Total Bookings',    value: stats.total_bookings },
      { icon: '💰', label: 'Total Revenue',      value: rupees(stats.total_revenue) },
      { icon: '🛏️', label: 'Available Rooms',   value: stats.available_rooms },
      { icon: '✅', label: 'Confirmed Stays',    value: stats.confirmed_bookings ?? '—' },
    ];

    const cardsHtml = cards.map(c => `
      <div class="stat-card card">
        <div class="stat-icon">${c.icon}</div>
        <div class="stat-label">${c.label}</div>
        <div class="stat-value">${c.value}</div>
      </div>
    `).join('');

    // Build latest reservations table
    const rows = (stats.latest_reservations || []).map(r => `
      <tr>
        <td><code>${r.booking_code}</code></td>
        <td>${r.customer_name || '—'}</td>
        <td>Room ${r.room_number || '—'}</td>
        <td>${fmtDate(r.check_in)}</td>
        <td>${fmtDate(r.check_out)}</td>
        <td>${statusBadge(r.status)}</td>
      </tr>
    `).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--color-text-muted)">No reservations yet</td></tr>';

    section.innerHTML = `
      <h1>Dashboard</h1>

      <div class="stats-grid">${cardsHtml}</div>

      <div class="card" style="margin-top:var(--space-6)">
        <h2 style="margin-bottom:var(--space-4)">Latest Reservations</h2>
        <div class="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Booking Code</th>
                <th>Guest</th>
                <th>Room</th>
                <th>Check-in</th>
                <th>Check-out</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>${rows}</tbody>
          </table>
        </div>
        <div style="margin-top:var(--space-4);text-align:right">
          <a href="#bookings" class="btn btn-secondary">View all bookings →</a>
        </div>
      </div>
    `;
  }

  /* ── Render error state ──────────────────────────────────── */

  function renderError(section, msg) {
    section.innerHTML = `
      <h1>Dashboard</h1>
      <div class="card" style="color:var(--color-danger);padding:var(--space-6)">
        ⚠️ Could not load dashboard data: ${msg}
        <br><button class="btn btn-secondary" style="margin-top:var(--space-4)"
                    onclick="loadDashboard()">Retry</button>
      </div>
    `;
  }

  /* ── Main loader ─────────────────────────────────────────── */

  async function loadDashboard() {
    const section = document.getElementById('page-dashboard');
    if (!section) return;

    renderSkeleton(section);

    try {
      const res = await api.get('/api/admin/stats');
      renderStats(section, res.data);
    } catch (err) {
      renderError(section, err.message);
    }
  }

  // Expose so the retry button can call it
  window.loadDashboard = loadDashboard;

  /* ── Wire to router: reload data whenever dashboard is shown */
  window.addEventListener('hashchange', () => {
    if (location.hash === '#dashboard' || location.hash === '') {
      loadDashboard();
    }
  });

  // Also load on first visit
  document.addEventListener('DOMContentLoaded', () => {
    if (!location.hash || location.hash === '#dashboard') {
      loadDashboard();
    }
  });

})();
