/**
 * payments.js — The Zayra Payments Analytics & Ledger
 *
 * Features:
 *  - Skeleton shimmer placeholders while fetching /api/payments
 *  - Top 4 KPI cards with 450ms ease-out count-up animation
 *  - Left 62% Pure-SVG Isometric 3D Pillars + 3D Extruded Gold Net Revenue Ribbon
 *    (By Room Tier / By Month, Net Labels toggle, Sync with Filters toggle, interactive hover popover)
 *  - Right 38% Pure-SVG 3D Extruded Tilted Ring ("Payment Method Mix") with slice lift & live center readout
 *  - Filter toolbar (search, status, method) & upgraded Payments ledger table
 */

(function () {
  'use strict';

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── State ───────────────────────────────────────────────── */
  const state = {
    allPayments: [],
    filteredPayments: [],
    mode: 'tier',          // 'tier' | 'month'
    showNetLabels: false,
    syncWithFilters: true,
    searchQuery: '',
    statusFilter: '',
    methodFilter: '',
    isWired: false,
  };

  /* ── Helpers ─────────────────────────────────────────────── */
  function safeNum(val) {
    if (val === null || val === undefined || val === '') return 0;
    const num = Number(val);
    return Number.isFinite(num) ? num : 0;
  }

  function rupees(n, decimals = 0) {
    return '₹' + safeNum(n).toLocaleString('en-IN', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  }

  function compactRupees(n) {
    const val = safeNum(n);
    if (val >= 100000) return '₹' + (val / 100000).toFixed(1).replace(/\.0$/, '') + 'L';
    if (val >= 1000)   return '₹' + (val / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return '₹' + Math.round(val);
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

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function statusPill(status) {
    const map = {
      paid:     'status-emerald',
      pending:  'status-amber',
      refunded: 'status-rose',
    };
    const cls = map[status] || 'status-slate';
    return `<span class="status-pill ${cls}"><span class="status-dot"></span>${escapeHtml(status || 'unknown')}</span>`;
  }

  function methodPill(method) {
    const key = String(method || '').toLowerCase();
    const icons = {
      card: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>`,
      upi:  `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="2" width="14" height="20" rx="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>`,
      cash: `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="2"/></svg>`,
    };
    const labels = { card: 'Card', upi: 'UPI', cash: 'Cash' };
    return `<span class="method-pill">${icons[key] || ''}<span>${labels[key] || escapeHtml(method || '—')}</span></span>`;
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
      const eased = 1 - Math.pow(1 - progress, 3);
      el.innerHTML = formatter(Math.round(end * eased));
      if (progress < 1) {
        requestAnimationFrame(frame);
      } else {
        el.innerHTML = formatter(end);
      }
    }

    requestAnimationFrame(frame);
  }

  /* ── Render Page Scaffold ────────────────────────────────── */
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

      <!-- KPI Strip -->
      <div class="stats-grid" id="paymentSummary"></div>

      <!-- Two-Column Pure-SVG Isometric 3D Analytics Grid -->
      <div class="payments-charts-grid">
        <!-- Left Card (~62%): Isometric 3D Pillars + 3D Extruded Gold Net Revenue Ribbon -->
        <div class="analytics-card" id="trendAnalyticsCard">
          <div class="analytics-card-head">
            <div>
              <h2 class="analytics-card-title">Revenue, Refunds &amp; Net Trend</h2>
              <p class="analytics-card-sub">Isometric 3D breakdown with extruded gold net revenue ribbon</p>
            </div>
            <div class="analytics-controls">
              <div class="seg-toggle" role="group" aria-label="Chart Grouping">
                <button type="button" class="seg-btn ${state.mode === 'tier' ? 'active' : ''}" data-mode="tier">By Room Tier</button>
                <button type="button" class="seg-btn ${state.mode === 'month' ? 'active' : ''}" data-mode="month">By Month</button>
              </div>
              <label class="chart-check-toggle">
                <input type="checkbox" id="toggleNetLabels" ${state.showNetLabels ? 'checked' : ''} />
                <span>Net Labels</span>
              </label>
              <label class="chart-check-toggle">
                <input type="checkbox" id="toggleSyncFilters" ${state.syncWithFilters ? 'checked' : ''} />
                <span>Sync with Filters</span>
              </label>
            </div>
          </div>

          <div class="chart-svg-stage" id="isoTrendStage">
            <div class="skeleton-shimmer" style="width:100%;height:260px;"></div>
          </div>

          <div class="chart-legend-inline">
            <span class="legend-swatch"><span class="swatch-dot" style="background:#4F46E5"></span>Collected</span>
            <span class="legend-swatch"><span class="swatch-dot" style="background:#E11D48"></span>Refunded</span>
            <span class="legend-swatch"><span class="swatch-dot" style="background:#F59E0B"></span>Net Revenue (3D Ribbon)</span>
          </div>
        </div>

        <!-- Right Card (~38%): Payment Method Mix (3D Extruded Tilted Ring) -->
        <div class="analytics-card" id="mixAnalyticsCard">
          <div class="analytics-card-head">
            <div>
              <h2 class="analytics-card-title">Payment Method Mix</h2>
              <p class="analytics-card-sub">Hover slice or legend row to inspect method share</p>
            </div>
          </div>

          <div id="methodMixStage">
            <div class="skeleton-shimmer" style="width:100%;height:260px;"></div>
          </div>
        </div>
      </div>

      <!-- Filter Toolbar -->
      <div class="filter-bar card">
        <input class="form-input" id="pSearch" placeholder="Search booking code, guest, or room…" style="flex:1;min-width:200px;" />
        <select class="form-select" id="pFilterStatus">
          <option value="">All Statuses</option>
          <option value="paid">Paid</option>
          <option value="pending">Pending</option>
          <option value="refunded">Refunded</option>
        </select>
        <select class="form-select" id="pFilterMethod">
          <option value="">All Methods</option>
          <option value="upi">UPI</option>
          <option value="card">Card</option>
          <option value="cash">Cash</option>
        </select>
        <button type="button" class="btn btn-secondary" id="pApply">Filter</button>
        <button type="button" class="btn btn-ghost"     id="pClear">Clear</button>
      </div>

      <!-- Ledger Table -->
      <div class="card table-card">
        <div class="table-wrapper" id="paymentsTableWrap"></div>
      </div>
    `;

    wireControls();
    renderSkeletons();
    fetchPayments();
  }

  function renderSkeletons() {
    const summaryDiv = document.getElementById('paymentSummary');
    if (summaryDiv) {
      summaryDiv.innerHTML = ['kpi-indigo', 'kpi-rose', 'kpi-gold', 'kpi-emerald'].map(cls => `
        <div class="stat-card ${cls}">
          <div class="skeleton-shimmer" style="height:14px;width:55%;margin-bottom:8px;"></div>
          <div class="skeleton-shimmer" style="height:28px;width:45%;"></div>
        </div>
      `).join('');
    }

    const trendStage = document.getElementById('isoTrendStage');
    if (trendStage) {
      trendStage.innerHTML = `<div class="skeleton-shimmer" style="width:100%;height:260px;"></div>`;
    }

    const mixStage = document.getElementById('methodMixStage');
    if (mixStage) {
      mixStage.innerHTML = `<div class="skeleton-shimmer" style="width:100%;height:260px;"></div>`;
    }

    const wrap = document.getElementById('paymentsTableWrap');
    if (wrap) {
      wrap.innerHTML = `
        <div style="padding:18px;display:flex;flex-direction:column;gap:12px;">
          ${[1, 2, 3, 4].map(() => `<div class="skeleton-shimmer" style="height:36px;width:100%;"></div>`).join('')}
        </div>
      `;
    }
  }

  function wireControls() {
    const pApply  = document.getElementById('pApply');
    const pClear  = document.getElementById('pClear');
    const pSearch = document.getElementById('pSearch');
    const netChk  = document.getElementById('toggleNetLabels');
    const syncChk = document.getElementById('toggleSyncFilters');

    if (pApply) pApply.addEventListener('click', applyFilters);
    if (pClear) pClear.addEventListener('click', clearFilters);
    if (pSearch) {
      pSearch.addEventListener('keydown', e => {
        if (e.key === 'Enter') applyFilters();
      });
    }

    document.querySelectorAll('.seg-btn[data-mode]').forEach(btn => {
      btn.addEventListener('click', function () {
        state.mode = this.dataset.mode || 'tier';
        document.querySelectorAll('.seg-btn[data-mode]').forEach(b => {
          b.classList.toggle('active', b === this);
        });
        renderCharts();
      });
    });

    if (netChk) {
      netChk.addEventListener('change', function () {
        state.showNetLabels = this.checked;
        renderCharts();
      });
    }

    if (syncChk) {
      syncChk.addEventListener('change', function () {
        state.syncWithFilters = this.checked;
        renderSummary(getAnalyticsDataset());
        renderCharts();
      });
    }
  }

  /* ── Data Fetch & Client Filter Sync ─────────────────────── */
  async function fetchPayments() {
    try {
      const res = await api.get('/api/payments');
      state.allPayments = Array.isArray(res?.data) ? res.data : [];
      applyLocalFilter();
    } catch (err) {
      const wrap = document.getElementById('paymentsTableWrap');
      if (wrap) {
        wrap.innerHTML = `<p style="color:var(--danger);padding:20px;">Error: ${escapeHtml(err.message)}</p>`;
      }
      if (typeof showToast === 'function') {
        showToast(err.message || 'Unable to load payments.', true);
      }
    }
  }

  function applyFilters() {
    state.searchQuery  = (document.getElementById('pSearch')?.value || '').trim().toLowerCase();
    state.statusFilter = document.getElementById('pFilterStatus')?.value || '';
    state.methodFilter = document.getElementById('pFilterMethod')?.value || '';
    applyLocalFilter();
  }

  function clearFilters() {
    const s = document.getElementById('pSearch');
    const st = document.getElementById('pFilterStatus');
    const mt = document.getElementById('pFilterMethod');
    if (s) s.value = '';
    if (st) st.value = '';
    if (mt) mt.value = '';
    state.searchQuery = '';
    state.statusFilter = '';
    state.methodFilter = '';
    applyLocalFilter();
  }

  function applyLocalFilter() {
    const q = state.searchQuery;
    state.filteredPayments = state.allPayments.filter(p => {
      if (state.statusFilter && p.status !== state.statusFilter) return false;
      if (state.methodFilter && p.method !== state.methodFilter) return false;
      if (q) {
        const hay = [
          p.booking_code,
          p.customer_name,
          p.customer_email,
          p.room_number,
          p.room_type,
          String(p.reservation_id || ''),
        ].join(' ').toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    renderSummary(getAnalyticsDataset());
    renderCharts();
    renderTable(state.filteredPayments);
  }

  function getAnalyticsDataset() {
    return state.syncWithFilters ? state.filteredPayments : state.allPayments;
  }

  /* ── 1. Top 4 KPI Cards ──────────────────────────────────── */
  function renderSummary(payments) {
    const summaryDiv = document.getElementById('paymentSummary');
    if (!summaryDiv) return;

    const paidList     = payments.filter(p => p.status === 'paid');
    const refundedList = payments.filter(p => p.status === 'refunded');

    const totalCollected = paidList.reduce((s, p) => s + safeNum(p.amount), 0);
    const totalRefunded  = refundedList.reduce((s, p) => s + safeNum(p.amount), 0);
    const netRevenue     = Math.max(0, totalCollected - totalRefunded);
    const paidCount      = paidList.length;

    const cards = [
      {
        id: 'pay-kpi-collected',
        cls: 'kpi-indigo',
        label: 'Total Collected',
        target: totalCollected,
        fmt: v => rupees(v, 0),
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>`,
      },
      {
        id: 'pay-kpi-refunded',
        cls: 'kpi-rose',
        label: 'Total Refunded',
        target: totalRefunded,
        fmt: v => rupees(v, 0),
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg>`,
      },
      {
        id: 'pay-kpi-net',
        cls: 'kpi-gold',
        label: 'Net Revenue',
        target: netRevenue,
        fmt: v => rupees(v, 0),
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>`,
      },
      {
        id: 'pay-kpi-count',
        cls: 'kpi-emerald',
        label: 'Paid Payments',
        target: paidCount,
        fmt: v => String(v),
        icon: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
      },
    ];

    summaryDiv.innerHTML = cards.map(c => `
      <div class="stat-card ${c.cls}">
        <div class="stat-card-top">
          <span class="stat-label">${c.label}</span>
          <span class="stat-icon-badge">${c.icon}</span>
        </div>
        <div class="stat-value" id="${c.id}">${c.fmt(c.target)}</div>
      </div>
    `).join('');

    cards.forEach(c => animateValue(document.getElementById(c.id), c.target, c.fmt));
  }

  /* ── 2. Isometric 3D Bar + Gold Net Ribbon Chart ─────────── */
  function buildGroupedSeries(payments, mode) {
    const map = new Map();

    if (mode === 'tier') {
      const order = ['Single', 'Double', 'Deluxe', 'Suite'];
      order.forEach(t => map.set(t, { key: t, label: t, collected: 0, refunded: 0, net: 0 }));

      payments.forEach(p => {
        const tier = p.room_type || 'Standard';
        if (!map.has(tier)) {
          map.set(tier, { key: tier, label: tier, collected: 0, refunded: 0, net: 0 });
        }
        const bucket = map.get(tier);
        const amt = safeNum(p.amount);
        if (p.status === 'paid') bucket.collected += amt;
        else if (p.status === 'refunded') bucket.refunded += amt;
      });
    } else {
      payments.forEach(p => {
        const rawDate = p.paid_at || p.check_in;
        let ym = 'Unknown';
        let label = 'Pending';
        if (rawDate) {
          const d = new Date(rawDate);
          if (!isNaN(d.getTime())) {
            ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
            label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
          }
        }
        if (!map.has(ym)) {
          map.set(ym, { key: ym, label, collected: 0, refunded: 0, net: 0 });
        }
        const bucket = map.get(ym);
        const amt = safeNum(p.amount);
        if (p.status === 'paid') bucket.collected += amt;
        else if (p.status === 'refunded') bucket.refunded += amt;
      });
    }

    let items = Array.from(map.values());
    if (mode === 'month') {
      items.sort((a, b) => a.key.localeCompare(b.key));
    }

    // Filter out empty months; keep standard 4 tiers unless all empty
    if (mode === 'month') {
      items = items.filter(it => it.collected > 0 || it.refunded > 0);
    } else {
      const hasAny = items.some(it => it.collected > 0 || it.refunded > 0);
      if (!hasAny) return [];
    }

    items.forEach(it => {
      it.net = it.collected - it.refunded;
      it.netPlot = Math.max(0, it.net);
    });

    return items;
  }

  function renderCharts() {
    const dataset = getAnalyticsDataset();
    renderIsoBarChart(dataset);
    renderMethodMixRing(dataset);
  }

  function renderIsoBarChart(payments) {
    const stage = document.getElementById('isoTrendStage');
    if (!stage) return;

    const series = buildGroupedSeries(payments, state.mode);
    if (!series.length) {
      stage.innerHTML = `<p style="padding:48px 16px;color:var(--ink-muted);text-align:center;">No payment analytics data for the selected filters.</p>`;
      return;
    }

    const W = 640;
    const H = 300;
    const padL = 62;
    const padR = 28;
    const padT = 36;
    const baseY = 248;
    const plotH = baseY - padT;
    const plotW = W - padL - padR;

    // Clean round Y-axis intervals (multiples of ₹5k / ₹10k / ₹15k)
    const rawMax = Math.max(
      1000,
      ...series.map(s => Math.max(s.collected, s.refunded, s.netPlot))
    );
    const stepUnit = rawMax <= 16000 ? 5000 : rawMax <= 40000 ? 10000 : 15000;
    const stepVal  = Math.max(stepUnit, Math.ceil((rawMax * 1.1) / (4 * stepUnit)) * stepUnit);
    const maxVal   = stepVal * 4;

    function valueToY(val) {
      const clamped = Math.max(0, Number(val) || 0);
      return baseY - (clamped / maxVal) * plotH;
    }

    // 5 clean Y-axis ticks (0, 1*step, 2*step, 3*step, 4*step)
    const gridHtml = [0, 1, 2, 3, 4].map(i => {
      const val = stepVal * i;
      const y = valueToY(val);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${padL + plotW}" y2="${y.toFixed(1)}"
              stroke="#E2E8F0" stroke-width="1" stroke-dasharray="${i === 0 ? '' : '3 3'}" />
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${padL + 10}" y2="${(y - 7).toFixed(1)}"
              stroke="#E2E8F0" stroke-width="1" />
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end"
              fill="#64748B" font-size="11" font-family="Plus Jakarta Sans, sans-serif">${compactRupees(val)}</text>
      `;
    }).join('');

    // Perspective floor slab
    const floorSvg = `
      <polygon points="${padL},${baseY} ${padL + 12},${baseY - 8} ${padL + plotW + 12},${baseY - 8} ${padL + plotW},${baseY}"
               fill="#F8FAFC" stroke="#E2E8F0" stroke-width="1" />
    `;

    const colW = plotW / series.length;
    const barW = Math.min(26, Math.max(14, Math.floor(colW * 0.24)));
    const barGap = 8;
    const dx = 10;
    const dy = -7;

    // Pre-compute category geometry using exact shared valueToY() scale
    const nodes = series.map((item, idx) => {
      const cx = padL + colW * idx + colW / 2;
      const colLeft = cx - barW - barGap / 2;
      const refLeft = cx + barGap / 2;

      const colTopY = valueToY(item.collected);
      const refTopY = valueToY(item.refunded);
      const hCol = Math.max(2, baseY - colTopY);
      const hRef = Math.max(2, baseY - refTopY);

      return { item, idx, cx, colLeft, refLeft, hCol, hRef };
    });

    // Single shared vertex array centered between each category's pillars
    const netPoints = nodes.map(n => ({
      idx: n.idx,
      item: n.item,
      x: n.cx,
      y: valueToY(Math.max(0, n.item.collected - n.item.refunded)),
    }));

    function pillarMarkup(x, h, colors, cls) {
      const safeH = Math.max(2, h);
      const topY = baseY - safeH;
      return `
        <g class="${cls}" data-target-h="${safeH.toFixed(2)}" data-x="${x.toFixed(2)}">
          <rect class="iso-front" x="${x.toFixed(2)}" y="${topY.toFixed(2)}" width="${barW}" height="${safeH.toFixed(2)}" fill="${colors.front}" rx="1" />
          <polygon class="iso-top" points="${x.toFixed(2)},${topY.toFixed(2)} ${(x + dx).toFixed(2)},${(topY + dy).toFixed(2)} ${(x + barW + dx).toFixed(2)},${(topY + dy).toFixed(2)} ${(x + barW).toFixed(2)},${topY.toFixed(2)}" fill="${colors.top}" />
          <polygon class="iso-side" points="${(x + barW).toFixed(2)},${topY.toFixed(2)} ${(x + barW + dx).toFixed(2)},${(topY + dy).toFixed(2)} ${(x + barW + dx).toFixed(2)},${(baseY + dy).toFixed(2)} ${(x + barW).toFixed(2)},${baseY.toFixed(2)}" fill="${colors.side}" />
        </g>
      `;
    }

    const colGroupsHtml = nodes.map(n => `
      <g class="iso-col-group" data-idx="${n.idx}" style="cursor:pointer;">
        ${pillarMarkup(n.colLeft, n.hCol, { front: '#4F46E5', top: '#6366F1', side: '#3730A3' }, 'iso-pillar-col')}
        ${pillarMarkup(n.refLeft, n.hRef, { front: '#E11D48', top: '#FB7185', side: '#9F1239' }, 'iso-pillar-ref')}
        <text x="${n.cx.toFixed(1)}" y="${baseY + 22}" text-anchor="middle"
              fill="#334155" font-size="12" font-weight="600" font-family="Plus Jakarta Sans, sans-serif">${escapeHtml(n.item.label)}</text>
      </g>
    `).join('');

    // 3D Extruded Gold Net Revenue Ribbon (dx = 7, dy = -4 bevel) + single dead-center diamond per point
    let ribbonHtml = '';
    if (netPoints.length >= 1) {
      const ribDx = 7;
      const ribDy = -4;
      const lineD = netPoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(2)} ${p.y.toFixed(2)}`).join(' ');

      let bevelPolys = '';
      if (netPoints.length > 1) {
        for (let i = 0; i < netPoints.length - 1; i++) {
          const a = netPoints[i];
          const b = netPoints[i + 1];
          bevelPolys += `
            <polygon points="${a.x.toFixed(2)},${a.y.toFixed(2)} ${b.x.toFixed(2)},${b.y.toFixed(2)} ${(b.x + ribDx).toFixed(2)},${(b.y + ribDy).toFixed(2)} ${(a.x + ribDx).toFixed(2)},${(a.y + ribDy).toFixed(2)}"
                     fill="url(#goldBevelGrad)" stroke="#F59E0B" stroke-width="0.5" stroke-linejoin="round" />
          `;
        }
      }

      const diamondsHtml = netPoints.map(p => {
        const px = p.x;
        const py = p.y;
        const r = 6.5;
        const labelPill = state.showNetLabels ? `
          <g class="iso-net-pill" pointer-events="none">
            <rect x="${(px - 30).toFixed(1)}" y="${(py - 32).toFixed(1)}" width="60" height="20" rx="6" fill="#0F172A" stroke="#F59E0B" stroke-width="1" />
            <text x="${px.toFixed(1)}" y="${(py - 18).toFixed(1)}" text-anchor="middle" fill="#FFFFFF" font-size="10.5" font-weight="700" font-family="Plus Jakarta Sans, sans-serif">${compactRupees(p.item.net)}</text>
          </g>
        ` : '';

        return `
          <g class="iso-col-group" data-idx="${p.idx}">
            <g class="iso-diamond" style="cursor:pointer;">
              <polygon points="${px.toFixed(2)},${(py - r).toFixed(2)} ${(px + r).toFixed(2)},${py.toFixed(2)} ${px.toFixed(2)},${(py + r).toFixed(2)} ${(px - r).toFixed(2)},${py.toFixed(2)}"
                       fill="#F59E0B" stroke="#FFFFFF" stroke-width="2" />
              <circle cx="${px.toFixed(2)}" cy="${py.toFixed(2)}" r="1.8" fill="#FFFBEB" />
            </g>
            ${labelPill}
          </g>
        `;
      }).join('');

      ribbonHtml = `
        <g clip-path="url(#ribbonRevealClip)" pointer-events="none">
          ${netPoints.length > 1 ? `<path d="${lineD}" fill="none" stroke="rgba(255,255,255,0.92)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round" />` : ''}
          ${bevelPolys}
          ${netPoints.length > 1 ? `<path d="${lineD}" fill="none" stroke="#D97706" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />` : ''}
        </g>
        ${diamondsHtml}
      `;
    }

    const hitboxesHtml = nodes.map((n, i) => `
      <rect class="iso-hitbox" data-idx="${i}"
            x="${(padL + colW * i).toFixed(1)}" y="${padT}" width="${colW.toFixed(1)}" height="${plotH + 32}"
            fill="transparent" style="cursor:pointer;" />
    `).join('');

    stage.innerHTML = `
      <svg class="iso-bar-chart-svg" id="isoBarSvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Revenue, Refunds and Net Trend 3D Chart">
        <defs>
          <linearGradient id="goldBevelGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stop-color="#FDE68A" />
            <stop offset="100%" stop-color="#F59E0B" />
          </linearGradient>
          <clipPath id="ribbonRevealClip">
            <rect id="ribbonClipRect" x="${padL}" y="0" width="${prefersReducedMotion() ? W : 0}" height="${H}" />
          </clipPath>
        </defs>
        ${floorSvg}
        ${gridHtml}
        ${colGroupsHtml}
        ${ribbonHtml}
        ${hitboxesHtml}
      </svg>
      <div class="iso-tooltip" id="isoTooltip"></div>
    `;

    // Animate pillars upward, then sweep gold ribbon left-to-right
    const svg = document.getElementById('isoBarSvg');
    const tooltip = document.getElementById('isoTooltip');
    const clipRect = document.getElementById('ribbonClipRect');

    if (!prefersReducedMotion() && svg) {
      const pillarGroups = Array.from(svg.querySelectorAll('.iso-pillar-col, .iso-pillar-ref'));
      const animStart = performance.now();
      const pillarDur = 450;

      function updatePillarScale(t) {
        pillarGroups.forEach(g => {
          const targetH = parseFloat(g.dataset.targetH) || 2;
          const x = parseFloat(g.dataset.x) || 0;
          const h = Math.max(1.5, targetH * t);
          const topY = baseY - h;

          const rect = g.querySelector('.iso-front');
          const top  = g.querySelector('.iso-top');
          const side = g.querySelector('.iso-side');
          if (rect) {
            rect.setAttribute('y', topY.toFixed(2));
            rect.setAttribute('height', h.toFixed(2));
          }
          if (top) {
            top.setAttribute('points', `${x.toFixed(2)},${topY.toFixed(2)} ${(x + dx).toFixed(2)},${(topY + dy).toFixed(2)} ${(x + barW + dx).toFixed(2)},${(topY + dy).toFixed(2)} ${(x + barW).toFixed(2)},${topY.toFixed(2)}`);
          }
          if (side) {
            side.setAttribute('points', `${(x + barW).toFixed(2)},${topY.toFixed(2)} ${(x + barW + dx).toFixed(2)},${(topY + dy).toFixed(2)} ${(x + barW + dx).toFixed(2)},${(baseY + dy).toFixed(2)} ${(x + barW).toFixed(2)},${baseY.toFixed(2)}`);
          }
        });
      }

      function stepChartAnim(now) {
        const p = Math.min(1, (now - animStart) / pillarDur);
        const eased = 1 - Math.pow(1 - p, 3);
        updatePillarScale(eased);

        if (p < 1) {
          requestAnimationFrame(stepChartAnim);
        } else if (clipRect) {
          const ribStart = performance.now();
          const ribDur = 420;
          function stepRibbon(rNow) {
            const rp = Math.min(1, (rNow - ribStart) / ribDur);
            const rEased = 1 - Math.pow(1 - rp, 2);
            clipRect.setAttribute('width', (W * rEased).toFixed(1));
            if (rp < 1) requestAnimationFrame(stepRibbon);
          }
          requestAnimationFrame(stepRibbon);
        }
      }

      updatePillarScale(0.02);
      requestAnimationFrame(stepChartAnim);
    }

    // Wire interactive hover popover
    if (svg && tooltip) {
      svg.querySelectorAll('.iso-hitbox').forEach(hb => {
        hb.addEventListener('mouseenter', function () {
          const idx = parseInt(this.dataset.idx, 10);
          const n = nodes[idx];
          const np = netPoints[idx];
          if (!n || !np) return;

          svg.classList.add('has-hover');
          svg.querySelectorAll('.iso-col-group').forEach(g => {
            g.classList.toggle('hovered', parseInt(g.dataset.idx, 10) === idx);
          });

          tooltip.innerHTML = `
            <div class="iso-tooltip-title">${escapeHtml(n.item.label)}</div>
            <div class="iso-tooltip-row"><span>Collected</span><strong>${rupees(n.item.collected, 0)}</strong></div>
            <div class="iso-tooltip-row"><span>Refunded</span><strong style="color:#FB7185">${rupees(n.item.refunded, 0)}</strong></div>
            <div class="iso-tooltip-row"><span>Net Revenue</span><strong style="color:#F59E0B">${rupees(n.item.net, 0)}</strong></div>
          `;

          const pctX = (np.x / W) * 100;
          const topY = Math.max(18, Math.min(np.y, baseY - n.hCol) - 8);
          const pctY = (topY / H) * 100;
          tooltip.style.left = `${Math.max(18, Math.min(82, pctX))}%`;
          tooltip.style.top = `${Math.max(12, pctY)}%`;
          tooltip.classList.add('visible');
        });
      });

      svg.addEventListener('mouseleave', () => {
        svg.classList.remove('has-hover');
        svg.querySelectorAll('.iso-col-group').forEach(g => g.classList.remove('hovered'));
        tooltip.classList.remove('visible');
      });
    }
  }

  /* ── 3. Payment Method Mix (3D Extruded Tilted Ring) ────── */
  function renderMethodMixRing(payments) {
    const stage = document.getElementById('methodMixStage');
    if (!stage) return;

    const palette = {
      upi:   { label: 'UPI',   top: '#4F46E5', wall: '#3730A3' },
      card:  { label: 'Card',  top: '#D97706', wall: '#92400E' },
      cash:  { label: 'Cash',  top: '#059669', wall: '#065F46' },
      other: { label: 'Other', top: '#64748B', wall: '#334155' },
    };

    const grouped = new Map();
    let totalAmount = 0;
    let totalTx = 0;

    payments.forEach(p => {
      const mKey = ['upi', 'card', 'cash'].includes(String(p.method || '').toLowerCase())
        ? String(p.method).toLowerCase()
        : 'other';
      if (!grouped.has(mKey)) {
        grouped.set(mKey, { key: mKey, ...palette[mKey], amount: 0, count: 0 });
      }
      const entry = grouped.get(mKey);
      const amt = safeNum(p.amount);
      entry.amount += amt;
      entry.count += 1;
      totalAmount += amt;
      totalTx += 1;
    });

    const slices = Array.from(grouped.values()).filter(s => s.amount > 0);
    if (!slices.length || totalAmount <= 0) {
      stage.innerHTML = `<p style="padding:48px 16px;color:var(--ink-muted);text-align:center;">No payment transactions to summarize.</p>`;
      return;
    }

    const cx = 190;
    const cy = 122;
    const ryRatio = 0.76;
    const R = 136;
    const r = 96;
    const depth = 14;

    function arcPath(startDeg, endDeg, outerR, innerR) {
      const span = endDeg - startDeg;
      if (span >= 359.9) {
        return `
          M ${cx - outerR} ${cy}
          A ${outerR} ${outerR} 0 1 0 ${cx + outerR} ${cy}
          A ${outerR} ${outerR} 0 1 0 ${cx - outerR} ${cy}
          M ${cx - innerR} ${cy}
          A ${innerR} ${innerR} 0 1 1 ${cx + innerR} ${cy}
          A ${innerR} ${innerR} 0 1 1 ${cx - innerR} ${cy} Z
        `;
      }
      const rad = d => (d - 90) * (Math.PI / 180);
      const x1 = cx + outerR * Math.cos(rad(startDeg));
      const y1 = cy + outerR * Math.sin(rad(startDeg));
      const x2 = cx + outerR * Math.cos(rad(endDeg));
      const y2 = cy + outerR * Math.sin(rad(endDeg));
      const x3 = cx + innerR * Math.cos(rad(endDeg));
      const y3 = cy + innerR * Math.sin(rad(endDeg));
      const x4 = cx + innerR * Math.cos(rad(startDeg));
      const y4 = cy + innerR * Math.sin(rad(startDeg));
      const large = span > 180 ? 1 : 0;

      return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${outerR} ${outerR} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} L ${x3.toFixed(2)} ${y3.toFixed(2)} A ${innerR} ${innerR} 0 ${large} 0 ${x4.toFixed(2)} ${y4.toFixed(2)} Z`;
    }

    let angle = 0;
    const sliceMarkup = slices.map((s, idx) => {
      const share = (s.amount / totalAmount) * 100;
      const sweep = (s.amount / totalAmount) * 360;
      const startDeg = angle;
      const endDeg = angle + sweep - (slices.length > 1 ? 1.8 : 0);
      angle += sweep;

      s.share = share;
      const d = arcPath(startDeg, Math.max(startDeg + 1, endDeg), R, r);

      let wallLayers = '';
      for (let dz = depth; dz >= 2; dz -= 2) {
        wallLayers += `<path d="${d}" fill="${s.wall}" transform="translate(0, ${dz})" />`;
      }

      return `
        <g class="ring-slice-group" data-slice-idx="${idx}">
          ${wallLayers}
          <path d="${d}" fill="${s.top}" stroke="#FFFFFF" stroke-width="1.2" />
        </g>
      `;
    }).join('');

    const legendHtml = slices.map((s, idx) => `
      <div class="ring-legend-item" data-slice-idx="${idx}">
        <div class="ring-legend-left">
          <span class="swatch-dot" style="background:${s.top};border-radius:50%;"></span>
          <span>${s.label}</span>
          <span style="font-size:0.75rem;color:#64748B;font-weight:500;">(${s.count})</span>
        </div>
        <div class="ring-legend-right">
          <span class="ring-legend-amt">${rupees(s.amount, 0)}</span>
          <span style="min-width:38px;text-align:right;">${s.share.toFixed(0)}%</span>
        </div>
      </div>
    `).join('');

    const defaultAmtStr = rupees(totalAmount, 0);
    const defaultFontSize = defaultAmtStr.length > 10 ? '17' : '20';

    stage.innerHTML = `
      <div class="ring-svg-wrap">
        <svg class="iso-ring-svg" viewBox="0 0 380 260" role="img" aria-label="Payment Method Mix 3D Ring">
          <g transform="translate(${cx}, ${cy}) scale(1, ${ryRatio}) translate(${-cx}, ${-cy})">
            ${sliceMarkup}
          </g>
          <ellipse cx="190" cy="129" rx="88" ry="62" fill="#FFFFFF" pointer-events="none" />
          <g pointer-events="none" text-anchor="middle">
            <text id="ringCenterTitle" x="190" y="110" fill="#64748B" font-size="10" font-weight="700" letter-spacing="0.08em" font-family="'Plus Jakarta Sans', sans-serif">TOTAL VOLUME</text>
            <text id="ringCenterVal"   x="190" y="134" fill="#0F172A" font-size="${defaultFontSize}" font-weight="700" style="font-variant-numeric:tabular-nums;" font-family="'Plus Jakarta Sans', sans-serif">${defaultAmtStr}</text>
            <text id="ringCenterSub"   x="190" y="153" fill="#475569" font-size="11.5" font-weight="500" font-family="'Plus Jakarta Sans', sans-serif">${totalTx} transaction${totalTx === 1 ? '' : 's'}</text>
          </g>
        </svg>
      </div>
      <div class="ring-legend-list" id="ringLegendList">
        ${legendHtml}
      </div>
    `;

    const cTitle = document.getElementById('ringCenterTitle');
    const cVal   = document.getElementById('ringCenterVal');
    const cSub   = document.getElementById('ringCenterSub');

    function highlightSlice(activeIdx) {
      stage.querySelectorAll('.ring-slice-group').forEach(g => {
        g.classList.toggle('active-lift', parseInt(g.dataset.sliceIdx, 10) === activeIdx);
      });
      stage.querySelectorAll('.ring-legend-item').forEach(row => {
        row.classList.toggle('active', parseInt(row.dataset.sliceIdx, 10) === activeIdx);
      });

      if (activeIdx === null || !slices[activeIdx]) {
        const amtStr = rupees(totalAmount, 0);
        if (cTitle) cTitle.textContent = 'TOTAL VOLUME';
        if (cVal) {
          cVal.textContent = amtStr;
          cVal.setAttribute('font-size', amtStr.length > 10 ? '17' : '20');
        }
        if (cSub) cSub.textContent = `${totalTx} transaction${totalTx === 1 ? '' : 's'}`;
        return;
      }

      const s = slices[activeIdx];
      const amtStr = rupees(s.amount, 0);
      if (cTitle) cTitle.textContent = s.label.toUpperCase();
      if (cVal) {
        cVal.textContent = amtStr;
        cVal.setAttribute('font-size', amtStr.length > 10 ? '17' : '20');
      }
      if (cSub) cSub.textContent = `${s.count} txns · ${s.share.toFixed(0)}%`;
    }

    stage.querySelectorAll('[data-slice-idx]').forEach(el => {
      const idx = parseInt(el.dataset.sliceIdx, 10);
      el.addEventListener('mouseenter', () => highlightSlice(idx));
      el.addEventListener('mouseleave', () => highlightSlice(null));
    });
  }

  /* ── 4. Ledger Table ─────────────────────────────────────── */
  function renderTable(payments) {
    const wrap = document.getElementById('paymentsTableWrap');
    if (!wrap) return;

    if (!payments.length) {
      wrap.innerHTML = '<p style="padding:20px;color:var(--ink-muted);">No payments found.</p>';
      return;
    }

    const rows = payments.map((p, idx) => `
      <tr style="--row-index:${idx}">
        <td><span class="room-num-mono">#${p.id}</span></td>
        <td><span class="booking-code-badge">${escapeHtml(p.booking_code || ('#' + p.reservation_id))}</span></td>
        <td style="font-weight:600">${escapeHtml(p.customer_name || '—')}</td>
        <td>${p.room_type ? `<span class="type-pill type-pill-${String(p.room_type).toLowerCase()}">${escapeHtml(p.room_type)}</span>` : '—'}</td>
        <td><span class="price-tabular">${rupees(p.amount, 2)}</span></td>
        <td>${methodPill(p.method)}</td>
        <td>${statusPill(p.status)}</td>
        <td>${fmtDate(p.paid_at)}</td>
      </tr>
    `).join('');

    wrap.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>ID</th><th>Booking / Ref</th><th>Guest</th><th>Room Tier</th>
            <th>Amount</th><th>Method</th><th>Status</th><th>Paid At</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  /* ── Router Hook ─────────────────────────────────────────── */
  window.addEventListener('hashchange', () => {
    if (location.hash === '#payments') renderScaffold();
  });

  document.addEventListener('DOMContentLoaded', () => {
    const mainEl = document.getElementById('mainContent');
    if (mainEl && typeof MutationObserver !== 'undefined') {
      let wasHidden = mainEl.style.display === 'none';
      const observer = new MutationObserver(() => {
        const isHidden = mainEl.style.display === 'none';
        if (wasHidden && !isHidden && location.hash === '#payments') {
          renderScaffold();
        }
        wasHidden = isHidden;
      });
      observer.observe(mainEl, { attributes: true, attributeFilter: ['style'] });
    }
    if (location.hash === '#payments') renderScaffold();
  });

})();
