/**
 * dashboard.js — Admin Dashboard
 *
 * Fetches GET /api/admin/stats and renders:
 *   - 4 stat cards (total bookings, revenue, available rooms, confirmed stays)
 *   - A table of the 5 latest reservations
 */

(function () {

  /* ── Helpers ─────────────────────────────────────────────── */

  /** Safe finite number conversion with 0 fallback */
  function safeNum(val) {
    if (val === null || val === undefined || val === '') return 0;
    const num = Number(val);
    return Number.isFinite(num) ? num : 0;
  }

  /** Format a number as Indian Rupees (e.g. ₹66,482) */
  function rupees(n) {
    return `₹${safeNum(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  }

  /** Format an ISO date string to "22 Nov 2026" */
  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', {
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
    return `<span class="badge ${cls}">${status || 'unknown'}</span>`;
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
    const data = stats || {};

    // Safely resolve each KPI with numeric 0 fallback (never NaN or "—")
    const totalBookings  = safeNum(data.total_bookings);
    const totalRevenue   = safeNum(data.total_revenue ?? data.revenue);
    const availableRooms = safeNum(data.available_rooms);
    const confirmedStays = safeNum(data.confirmed_stays ?? data.confirmed_bookings ?? data.confirmed);

    const cards = [
      { id: 'dashboard-total-bookings',  icon: '📋', label: 'Total Bookings',  value: totalBookings },
      { id: 'dashboard-total-revenue',   icon: '💰', label: 'Total Revenue',   value: `₹${Number(totalRevenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}` },
      { id: 'dashboard-available-rooms', icon: '🛏️', label: 'Available Rooms', value: availableRooms },
      { id: 'dashboard-confirmed-stays', icon: '✅', label: 'Confirmed Stays',  value: confirmedStays },
    ];

    const cardsHtml = cards.map(c => `
      <div class="stat-card card">
        <div class="stat-icon">${c.icon}</div>
        <div class="stat-label">${c.label}</div>
        <div class="stat-value" id="${c.id}">${c.value}</div>
      </div>
    `).join('');

    // Build latest reservations table
    const latestList = Array.isArray(data.latest_reservations) ? data.latest_reservations : [];
    const rows = latestList.map(r => `
      <tr>
        <td><code>${r.booking_code || '—'}</code></td>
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

    // Explicitly populate KPI targets via innerHTML so missing/stale placeholders are replaced
    const bookingsEl = document.getElementById('dashboard-total-bookings');
    const revenueEl  = document.getElementById('dashboard-total-revenue');
    const roomsEl    = document.getElementById('dashboard-available-rooms');
    const staysEl    = document.getElementById('dashboard-confirmed-stays');

    if (bookingsEl) bookingsEl.innerHTML = String(totalBookings);
    if (revenueEl)  revenueEl.innerHTML  = `₹${Number(totalRevenue || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
    if (roomsEl)    roomsEl.innerHTML    = String(availableRooms);
    if (staysEl)    staysEl.innerHTML    = String(confirmedStays);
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
      const statsRes = await api.get('/api/admin/stats');
      const data = (statsRes && statsRes.data) ? statsRes.data : {};

      // Fallback query if confirmed_stays was not supplied by backend
      if (data.confirmed_stays === undefined || data.confirmed_stays === null) {
        const confRes = await api.get('/api/reservations?status=confirmed').catch(() => null);
        if (confRes && Array.isArray(confRes.data)) {
          data.confirmed_stays = confRes.data.length;
        } else if (Array.isArray(data.latest_reservations)) {
          data.confirmed_stays = data.latest_reservations.filter(r => r.status === 'confirmed').length;
        } else {
          data.confirmed_stays = 0;
        }
      }

      renderStats(section, data);
    } catch (err) {
      renderError(section, err.message || 'Unknown error');
    }
  }

  // Expose so retry button can call it
  window.loadDashboard = loadDashboard;

  /* ── Wire to router & login visibility ───────────────────── */
  window.addEventListener('hashchange', () => {
    if (location.hash === '#dashboard' || location.hash === '') {
      loadDashboard();
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    // Reload dashboard if user signs in while already on #dashboard
    const mainEl = document.getElementById('mainContent');
    if (mainEl && typeof MutationObserver !== 'undefined') {
      let wasHidden = mainEl.style.display === 'none';
      const observer = new MutationObserver(() => {
        const isHidden = mainEl.style.display === 'none';
        if (wasHidden && !isHidden && (!location.hash || location.hash === '#dashboard')) {
          loadDashboard();
        }
        wasHidden = isHidden;
      });
      observer.observe(mainEl, { attributes: true, attributeFilter: ['style'] });
    }

    if (!location.hash || location.hash === '#dashboard') {
      loadDashboard();
    }
  });

})();
