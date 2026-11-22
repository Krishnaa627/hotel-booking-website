/**
 * payments.js — Payments page
 *
 * Shows all payment records with filters for status and method.
 * Read-only: payments are created by the backend when a booking is confirmed.
 */

(function () {

  /* ── Helpers ─────────────────────────────────────────────── */

  function rupees(n) {
    return '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  }

  function statusBadge(status) {
    const map = { paid: 'badge-success', pending: 'badge-warning', refunded: 'badge-neutral' };
    return `<span class="badge ${map[status] || 'badge-neutral'}">${status}</span>`;
  }

  function methodBadge(method) {
    const labels = { card: '💳 Card', upi: '📱 UPI', cash: '💵 Cash' };
    return labels[method] || method;
  }

  /* ── Render page scaffold ────────────────────────────────── */

  function renderScaffold() {
    const section = document.getElementById('page-payments');
    if (!section) return;

    section.innerHTML = `
      <div class="page-header">
        <h1>Payments</h1>
      </div>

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
        <button class="btn btn-secondary" id="pApply">Filter</button>
        <button class="btn btn-ghost"     id="pClear">Clear</button>
      </div>

      <!-- Summary cards -->
      <div class="stats-grid" id="paymentSummary" style="margin-top:var(--space-4)"></div>

      <!-- Table -->
      <div class="card" style="margin-top:var(--space-4)">
        <div class="table-wrapper" id="paymentsTableWrap">
          <p style="padding:var(--space-4);color:var(--color-text-muted)">Loading…</p>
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
    wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--color-text-muted)">Loading…</p>';

    try {
      const res = await api.get('/api/payments' + params);
      const payments = res.data || [];
      renderSummary(payments);
      renderTable(payments);
    } catch (err) {
      wrap.innerHTML = `<p style="color:var(--color-danger);padding:var(--space-4)">Error: ${err.message}</p>`;
    }
  }

  function renderSummary(payments) {
    const summaryDiv = document.getElementById('paymentSummary');
    if (!summaryDiv) return;

    const paid     = payments.filter(p => p.status === 'paid');
    const refunded = payments.filter(p => p.status === 'refunded');
    const totalRev = paid.reduce((s, p) => s + parseFloat(p.amount), 0);
    const totalRef = refunded.reduce((s, p) => s + parseFloat(p.amount), 0);

    summaryDiv.innerHTML = [
      { icon: '💰', label: 'Total Collected', value: rupees(totalRev) },
      { icon: '🔄', label: 'Total Refunded',  value: rupees(totalRef) },
      { icon: '✅', label: 'Paid Payments',   value: paid.length },
      { icon: '📋', label: 'All Payments',    value: payments.length },
    ].map(c => `
      <div class="stat-card card">
        <div class="stat-icon">${c.icon}</div>
        <div class="stat-label">${c.label}</div>
        <div class="stat-value">${c.value}</div>
      </div>
    `).join('');
  }

  function renderTable(payments) {
    const wrap = document.getElementById('paymentsTableWrap');
    if (!wrap) return;

    if (!payments.length) {
      wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--color-text-muted)">No payments found.</p>';
      return;
    }

    const rows = payments.map(p => `
      <tr>
        <td>${p.id}</td>
        <td><code>#${p.reservation_id}</code></td>
        <td>${rupees(p.amount)}</td>
        <td>${methodBadge(p.method)}</td>
        <td>${statusBadge(p.status)}</td>
        <td>${fmtDate(p.paid_at)}</td>
      </tr>
    `).join('');

    wrap.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>ID</th><th>Reservation</th><th>Amount</th>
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
