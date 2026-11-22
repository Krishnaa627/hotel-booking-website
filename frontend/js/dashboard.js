/**
 * dashboard.js — Admin Dashboard
 *
 * Fetches GET /api/admin/stats and renders:
 *   - 4 stat cards (total bookings, revenue, available rooms, confirmed stays)
 *   - A table of the 5 latest reservations
 */

(function () {

  /* ── Helpers ─────────────────────────────────────────────── */

  /** Format a number as Indian Rupees (e.g. ₹66,482) */
  function rupees(n) {
    const num = Number(n);
    if (isNaN(num)) return '₹0';
    return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 0 });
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
    // Exact field names from /api/admin/stats: "revenue", "total_bookings", "available_rooms"
    const revenueVal = stats.revenue ?? stats.total_revenue ?? 0;
    const confirmedVal = stats.confirmed_bookings ?? stats.confirmed_stays ?? stats.confirmed ?? 0;

    // Build stat cards
    const cards = [
      { icon: '📋', label: 'Total Bookings',  value: stats.total_bookings ?? 0 },
      { icon: '💰', label: 'Total Revenue',   value: rupees(revenueVal) },
      { icon: '🛏️', label: 'Available Rooms', value: stats.available_rooms ?? 0 },
      { icon: '✅', label: 'Confirmed Stays',  value: confirmedVal },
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
      // Fetch stats and confirmed reservations in parallel to display accurate confirmed stays count
      const [statsRes, confRes] = await Promise.all([
        api.get('/api/admin/stats'),
        api.get('/api/reservations?status=confirmed').catch(() => null)
      ]);

      const stats = statsRes.data || {};

      // Match / calculate confirmed stays count
      if (stats.confirmed_bookings === undefined && stats.confirmed_stays === undefined) {
        if (confRes && Array.isArray(confRes.data)) {
          stats.confirmed_bookings = confRes.data.length;
        } else if (Array.isArray(stats.latest_reservations)) {
          stats.confirmed_bookings = stats.latest_reservations.filter(r => r.status === 'confirmed').length;
        } else {
          stats.confirmed_bookings = 0;
        }
      }

      renderStats(section, stats);
    } catch (err) {
      renderError(section, err.message);
    }
  }

  // Expose so retry button can call it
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
