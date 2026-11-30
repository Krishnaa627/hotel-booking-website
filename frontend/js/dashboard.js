/**
 * dashboard.js — The Zayra Admin Dashboard
 *
 * Fetches GET /api/admin/stats and renders:
 *   - 4 KPI cards with 44px SVG icon badges & count-up animation
 *   - A table of the 5 latest reservations with status pills & booking code badges
 */

(function () {

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── Helpers ─────────────────────────────────────────────── */

  function safeNum(val) {
    if (val === null || val === undefined || val === '') return 0;
    const num = Number(val);
    return Number.isFinite(num) ? num : 0;
  }

  function rupees(n) {
    return `₹${safeNum(n).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`;
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  }

  function statusPill(status) {
    const map = {
      confirmed: 'status-emerald',
      completed: 'status-emerald',
      pending:   'status-amber',
      cancelled: 'status-rose',
    };
    const cls = map[status] || 'status-slate';
    return `<span class="status-pill ${cls}"><span class="status-dot"></span>${status || 'unknown'}</span>`;
  }

  function animateValue(el, target, formatter) {
    if (!el) return;
    const end = safeNum(target);
    if (prefersReducedMotion() || end === 0) {
      el.innerHTML = formatter(end);
      return;
    }

    const duration = 450;
    const start = performance.now();

    function frame(now) {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      const current = Math.round(end * eased);
      el.innerHTML = formatter(current);
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        el.innerHTML = formatter(end);
      }
    }

    requestAnimationFrame(frame);
  }

  /* ── Render skeleton while loading ──────────────────────── */

  function renderSkeleton(section) {
    section.innerHTML = `
      <div class="page-header">
        <div class="page-header-text">
          <h1>Dashboard</h1>
          <p class="page-subtitle">Overview of occupancy, revenue, and recent reservations.</p>
        </div>
      </div>
      <div class="stats-grid">
        ${['kpi-indigo', 'kpi-gold', 'kpi-emerald', 'kpi-sky'].map(cls => `
          <div class="stat-card ${cls}">
            <div class="skeleton" style="height:1rem;width:55%;margin-bottom:10px"></div>
            <div class="skeleton" style="height:2rem;width:45%"></div>
          </div>`).join('')}
      </div>
      <div class="card" style="padding:20px">
        <div class="skeleton" style="height:1.5rem;width:30%;margin-bottom:16px"></div>
        <div class="skeleton" style="height:14rem"></div>
      </div>
    `;
  }

  /* ── Render real data ────────────────────────────────────── */

  function renderStats(section, stats) {
    const data = stats || {};

    const totalBookings  = safeNum(data.total_bookings);
    const totalRevenue   = safeNum(data.total_revenue ?? data.revenue);
    const availableRooms = safeNum(data.available_rooms);
    const confirmedStays = safeNum(data.confirmed_stays ?? data.confirmed_bookings ?? data.confirmed);

    const cards = [
      {
        id: 'dashboard-total-bookings',
        cls: 'kpi-indigo',
        label: 'Total Bookings',
        target: totalBookings,
        fmt: v => String(v),
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                 <rect x="3" y="4" width="18" height="18" rx="2"/>
                 <line x1="16" y1="2" x2="16" y2="6"/>
                 <line x1="8" y1="2" x2="8" y2="6"/>
                 <line x1="3" y1="10" x2="21" y2="10"/>
               </svg>`
      },
      {
        id: 'dashboard-total-revenue',
        cls: 'kpi-gold',
        label: 'Total Revenue',
        target: totalRevenue,
        fmt: v => `₹${Number(v || 0).toLocaleString('en-IN', { maximumFractionDigits: 0 })}`,
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                 <line x1="12" y1="1" x2="12" y2="23"/>
                 <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
               </svg>`
      },
      {
        id: 'dashboard-available-rooms',
        cls: 'kpi-emerald',
        label: 'Available Rooms',
        target: availableRooms,
        fmt: v => String(v),
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                 <path d="M2 4v16"/>
                 <path d="M2 8h18a2 2 0 0 1 2 2v10"/>
                 <path d="M2 17h20"/>
                 <path d="M6 8v4"/>
               </svg>`
      },
      {
        id: 'dashboard-confirmed-stays',
        cls: 'kpi-sky',
        label: 'Confirmed Stays',
        target: confirmedStays,
        fmt: v => String(v),
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                 <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                 <polyline points="22 4 12 14.01 9 11.01"/>
               </svg>`
      },
    ];

    const cardsHtml = cards.map(c => `
      <div class="stat-card ${c.cls}">
        <div class="stat-card-top">
          <span class="stat-label">${c.label}</span>
          <span class="stat-icon-badge">${c.icon}</span>
        </div>
        <div class="stat-value" id="${c.id}">${c.fmt(c.target)}</div>
      </div>
    `).join('');

    const latestList = Array.isArray(data.latest_reservations) ? data.latest_reservations : [];
    const rows = latestList.map((r, idx) => `
      <tr style="--row-index:${idx}">
        <td><span class="booking-code-badge">${r.booking_code || '—'}</span></td>
        <td>${r.customer_name || '—'}</td>
        <td><span class="room-num-mono">Room ${r.room_number || '—'}</span></td>
        <td>${fmtDate(r.check_in)}</td>
        <td>${fmtDate(r.check_out)}</td>
        <td>${statusPill(r.status)}</td>
      </tr>
    `).join('') || '<tr><td colspan="6" style="text-align:center;color:var(--ink-muted)">No reservations yet</td></tr>';

    section.innerHTML = `
      <div class="page-header">
        <div class="page-header-text">
          <h1>Dashboard</h1>
          <p class="page-subtitle">Overview of occupancy, revenue, and recent reservations.</p>
        </div>
      </div>

      <div class="stats-grid">${cardsHtml}</div>

      <div class="card" style="padding:20px 22px">
        <div class="section-card-header">
          <h2 class="section-card-title">Latest Reservations</h2>
          <a href="#bookings" class="view-all-link">
            <span>View all bookings</span>
            <svg class="arrow-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="5" y1="12" x2="19" y2="12"/>
              <polyline points="12 5 19 12 12 19"/>
            </svg>
          </a>
        </div>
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
      </div>
    `;

    cards.forEach(c => {
      const el = document.getElementById(c.id);
      animateValue(el, c.target, c.fmt);
    });
  }

  /* ── Render error state ──────────────────────────────────── */

  function renderError(section, msg) {
    section.innerHTML = `
      <div class="page-header">
        <div class="page-header-text">
          <h1>Dashboard</h1>
          <p class="page-subtitle">Overview of occupancy, revenue, and recent reservations.</p>
        </div>
      </div>
      <div class="card" style="color:var(--danger);padding:24px;border-color:#FECACA;background:#FEF2F2">
        Could not load dashboard data: ${msg}
        <br><button class="btn btn-secondary" style="margin-top:16px"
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

  window.loadDashboard = loadDashboard;

  /* ── Wire to router & login visibility ───────────────────── */
  window.addEventListener('hashchange', () => {
    if (location.hash === '#dashboard' || location.hash === '') {
      loadDashboard();
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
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
