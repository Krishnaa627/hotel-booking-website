/**
 * payments.js — Payments Ledger Page
 *
 * Shows all payment records with filters for status and method,
 * plus a clean summary strip (Total Collected, Total Refunded, Net Revenue, Paid Payments).
 */

(function () {

  /* ── Helpers ─────────────────────────────────────────────── */

  function rupees(n) {
    const num = Number(n ?? 0);
    if (!Number.isFinite(num)) return '₹0';
    return '₹' + num.toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  function statusPill(status) {
    const map = {
      paid:     'status-emerald',
      pending:  'status-amber',
      refunded: 'status-rose',
    };
    const cls = map[status] || 'status-slate';
    return `<span class="status-pill ${cls}"><span class="status-dot"></span>${status || 'unknown'}</span>`;
  }

  function methodPill(method) {
    const key = String(method || '').toLowerCase();
    const icons = {
      card: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`,
      upi:  `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>`,
      cash: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/></svg>`,
    };
    const labels = { card: 'Card', upi: 'UPI', cash: 'Cash' };
    return `<span class="method-pill">${icons[key] || ''}<span>${labels[key] || method || '—'}</span></span>`;
  }

  /* ── Render page scaffold ────────────────────────────────── */

  function renderScaffold() {
    const section = document.getElementById('page-payments');
    if (!section) return;

    section.innerHTML = `
      <div class="page-header">
        <div class="page-header-text">
          <h1>Payments</h1>
          <p class="page-subtitle">Monitor collected revenue, payment methods, and processed refunds.</p>
        </div>
      </div>

      <!-- Summary strip -->
      <div class="stats-grid" id="paymentSummary"></div>

      <!-- Filters -->
      <div class="filter-bar card">
        <select class="form-select" id="pFilterStatus">
          <option value="">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
        </select>
        <select class="form-select" id="pFilterMethod">
          <option value="">All Methods</option>
          <option value="card">Card</option>
          <option value="upi">UPI</option>
          <option value="cash">Cash</option>
        </select>
        <button type="button" class="btn btn-secondary" id="pApply">Filter</button>
        <button type="button" class="btn btn-ghost"     id="pClear">Clear</button>
      </div>

      <!-- Table -->
      <div class="card table-card">
        <div class="table-wrapper" id="paymentsTableWrap">
          <p style="padding:var(--space-4);color:var(--ink-muted)">Loading…</p>
        </div>
      </div>
    `;

    document.getElementById('pApply').addEventListener('click', applyFilters);
    document.getElementById('pClear').addEventListener('click', clearFilters);

    fetchPayments();
  }

  /* ── Fetch & render ──────────────────────────────────────── */

  async function fetchPayments(params = '') {
    const wrap = document.getElementById('paymentsTableWrap');
    if (!wrap) return;
    wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--ink-muted)">Loading…</p>';

    try {
      const res = await api.get('/api/payments' + params);
      const payments = Array.isArray(res?.data) ? res.data : [];
      renderSummary(payments);
      renderTable(payments);
    } catch (err) {
      wrap.innerHTML = `<p style="color:var(--danger);padding:var(--space-4)">Error: ${err.message}</p>`;
    }
  }

  function renderSummary(payments) {
    const summaryDiv = document.getElementById('paymentSummary');
    if (!summaryDiv) return;

    const paid     = payments.filter(p => p.status === 'paid');
    const refunded = payments.filter(p => p.status === 'refunded');
    const totalRev = paid.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const totalRef = refunded.reduce((s, p) => s + (Number(p.amount) || 0), 0);
    const netRev   = Math.max(0, totalRev - totalRef);

    const cards = [
      {
        cls: 'kpi-emerald',
        label: 'Total Collected',
        value: rupees(totalRev),
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`
      },
      {
        cls: 'kpi-gold',
        label: 'Total Refunded',
        value: rupees(totalRef),
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>`
      },
      {
        cls: 'kpi-indigo',
        label: 'Net Revenue',
        value: rupees(netRev),
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`
      },
      {
        cls: 'kpi-sky',
        label: 'Paid Payments',
        value: paid.length,
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`
      },
    ];

    summaryDiv.innerHTML = cards.map(c => `
      <div class="stat-card ${c.cls}">
        <div class="stat-card-top">
          <span class="stat-label">${c.label}</span>
          <span class="stat-icon-badge">${c.icon}</span>
        </div>
        <div class="stat-value">${c.value}</div>
      </div>
    `).join('');
  }

  function renderTable(payments) {
    const wrap = document.getElementById('paymentsTableWrap');
    if (!wrap) return;

    if (!payments.length) {
      wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--ink-muted)">No payments found.</p>';
      return;
    }

    const rows = payments.map((p, idx) => `
      <tr style="--row-index:${idx}">
        <td><span class="room-num-mono">#${p.id}</span></td>
        <td><span class="booking-code-badge">${p.booking_code || ('#' + p.reservation_id)}</span></td>
        <td><span class="price-tabular">${rupees(p.amount)}</span></td>
        <td>${methodPill(p.method)}</td>
        <td>${statusPill(p.status)}</td>
        <td>${fmtDate(p.paid_at)}</td>
      </tr>
    `).join('');

    wrap.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>ID</th><th>Booking / Ref</th><th>Amount</th>
            <th>Method</th><th>Status</th><th>Paid At</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  /* ── Filters ─────────────────────────────────────────────── */

  function applyFilters() {
    const status = document.getElementById('pFilterStatus').value;
    const method = document.getElementById('pFilterMethod').value;
    const qs = new URLSearchParams();
    if (status) qs.set('status', status);
    if (method) qs.set('method', method);
    fetchPayments(qs.toString() ? '?' + qs.toString() : '');
  }

  function clearFilters() {
    document.getElementById('pFilterStatus').value = '';
    document.getElementById('pFilterMethod').value = '';
    fetchPayments();
  }

  /* ── Router hook ─────────────────────────────────────────── */

  window.addEventListener('hashchange', () => {
    if (location.hash === '#payments') renderScaffold();
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (location.hash === '#payments') renderScaffold();
  });

})();
