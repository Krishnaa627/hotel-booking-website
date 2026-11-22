/**
 * bookings.js — Bookings Management Page
 *
 * Features:
 *  - List all reservations with status filter
 *  - Create a new booking: pick dates → pick available room → guest info → confirm
 *  - Confirm a pending booking (record payment)
 *  - Cancel a booking (shows refund amount)
 *  - View booking details by booking code
 */

(function () {

  /* ── Helpers ─────────────────────────────────────────────── */

  function rupees(n) {
    return '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    return new Date(iso).toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  }

  function statusBadge(status) {
    const map = {
      pending:   'badge-warning',
      confirmed: 'badge-success',
      cancelled: 'badge-danger',
      completed: 'badge-neutral',
    };
    return `<span class="badge ${map[status] || 'badge-neutral'}">${status}</span>`;
  }

  /* ── Render page scaffold ────────────────────────────────── */

  function renderScaffold() {
    const section = document.getElementById('page-bookings');
    if (!section) return;

    section.innerHTML = `
      <div class="page-header">
        <h1>Bookings</h1>
        <button class="btn btn-primary" id="newBookingBtn">+ New Booking</button>
      </div>

      <!-- Filters -->
      <div class="filter-bar card">
        <select class="form-select" id="filterStatus">
          <option value="">All Statuses</option>
          <option value="pending">Pending</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
          <option value="completed">Completed</option>
        </select>
        <input class="form-input" id="filterCode" placeholder="Booking code HB-…" style="max-width:220px" />
        <button class="btn btn-secondary" id="applyBFilter">Filter</button>
        <button class="btn btn-ghost"     id="clearBFilter">Clear</button>
      </div>

      <!-- Table -->
      <div class="card" style="margin-top:var(--space-4)">
        <div class="table-wrapper" id="bookingsTableWrap">
          <p style="padding:var(--space-4);color:var(--color-text-muted)">Loading…</p>
        </div>
      </div>

      <!-- New booking modal (multi-step) -->
      <div class="modal-backdrop" id="bookingModal" style="display:none">
        <div class="modal modal-lg">
          <div class="modal-header">
            <h2 id="bookingModalTitle">New Booking — Step 1: Dates &amp; Room</h2>
            <button class="btn btn-ghost" id="closeBookingModal">✕</button>
          </div>
          <div id="bookingModalBody"></div>
        </div>
      </div>

      <!-- Detail modal -->
      <div class="modal-backdrop" id="detailModal" style="display:none">
        <div class="modal">
          <div class="modal-header">
            <h2>Booking Detail</h2>
            <button class="btn btn-ghost" id="closeDetailModal">✕</button>
          </div>
          <div id="detailModalBody"></div>
        </div>
      </div>
    `;

    document.getElementById('newBookingBtn').addEventListener('click', startNewBooking);
    document.getElementById('applyBFilter').addEventListener('click', applyFilters);
    document.getElementById('clearBFilter').addEventListener('click', clearFilters);
    document.getElementById('closeBookingModal').addEventListener('click', closeBookingModal);
    document.getElementById('closeDetailModal').addEventListener('click', () => {
      document.getElementById('detailModal').style.display = 'none';
    });
    document.getElementById('bookingModal').addEventListener('click', e => {
      if (e.target.id === 'bookingModal') closeBookingModal();
    });
    document.getElementById('detailModal').addEventListener('click', e => {
      if (e.target.id === 'detailModal') document.getElementById('detailModal').style.display = 'none';
    });

    fetchBookings();
  }

  /* ── Fetch & render bookings table ──────────────────────── */

  async function fetchBookings(params = '') {
    const wrap = document.getElementById('bookingsTableWrap');
    if (!wrap) return;
    wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--color-text-muted)">Loading…</p>';

    try {
      const res = await api.get('/api/reservations' + params);
      renderTable(res.data || []);
    } catch (err) {
      wrap.innerHTML = `<p style="color:var(--color-danger);padding:var(--space-4)">Error: ${err.message}</p>`;
    }
  }

  function renderTable(bookings) {
    const wrap = document.getElementById('bookingsTableWrap');
    if (!wrap) return;

    if (!bookings.length) {
      wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--color-text-muted)">No bookings found.</p>';
      return;
    }

    const rows = bookings.map(b => `
      <tr>
        <td><code>${b.booking_code}</code></td>
        <td>${b.customer_name || b.customer_id}</td>
        <td>Room ${b.room_number || b.room_id}</td>
        <td>${fmtDate(b.check_in)}</td>
        <td>${fmtDate(b.check_out)}</td>
        <td>${rupees(b.total_amount)}</td>
        <td>${statusBadge(b.status)}</td>
        <td>
          <button class="btn btn-secondary btn-sm"
                  onclick="viewBooking('${b.booking_code}')">View</button>
          ${b.status === 'pending'
            ? `<button class="btn btn-primary btn-sm" onclick="confirmBooking(${b.id},'${b.booking_code}')">Confirm</button>`
            : ''}
          ${(b.status === 'pending' || b.status === 'confirmed')
            ? `<button class="btn btn-danger btn-sm" onclick="cancelBooking(${b.id},'${b.booking_code}')">Cancel</button>`
            : ''}
        </td>
      </tr>
    `).join('');

    wrap.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Code</th><th>Guest</th><th>Room</th>
            <th>Check-in</th><th>Check-out</th><th>Amount</th>
            <th>Status</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  /* ── Filters ─────────────────────────────────────────────── */

  function applyFilters() {
    const status = document.getElementById('filterStatus').value;
    const code   = document.getElementById('filterCode').value.trim();
    const qs = new URLSearchParams();
    if (status) qs.set('status', status);
    if (code)   qs.set('booking_code', code);
    fetchBookings(qs.toString() ? '?' + qs.toString() : '');
  }

  function clearFilters() {
    document.getElementById('filterStatus').value = '';
    document.getElementById('filterCode').value   = '';
    fetchBookings();
  }

  /* ── New booking — multi-step ────────────────────────────── */

  let bookingDraft = {};  // accumulates form data across steps

  function startNewBooking() {
    bookingDraft = {};
    document.getElementById('bookingModal').style.display = 'flex';
    renderStep1();
  }

  function closeBookingModal() {
    document.getElementById('bookingModal').style.display = 'none';
    bookingDraft = {};
  }

  /* Step 1: pick check-in, check-out, guests → show available rooms */
  function renderStep1() {
    document.getElementById('bookingModalTitle').textContent = 'New Booking — Step 1: Dates & Room';
    const today = new Date().toISOString().split('T')[0];

    document.getElementById('bookingModalBody').innerHTML = `
      <form id="step1Form" style="padding:var(--space-5) var(--space-6)">
        <div class="form-group">
          <label class="form-label">Check-in Date *</label>
          <input class="form-input" id="s1CheckIn"  type="date" min="${today}" required value="${bookingDraft.check_in || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Check-out Date *</label>
          <input class="form-input" id="s1CheckOut" type="date" min="${today}" required value="${bookingDraft.check_out || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Number of Guests *</label>
          <input class="form-input" id="s1Guests" type="number" min="1" max="10" required value="${bookingDraft.guests || 1}" />
        </div>
        <div id="availableRooms" style="margin-top:var(--space-4)"></div>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" onclick="closeBookingModal()">Cancel</button>
          <button type="submit" class="btn btn-secondary">Search Available Rooms</button>
        </div>
      </form>
    `;

    document.getElementById('step1Form').addEventListener('submit', async e => {
      e.preventDefault();
      bookingDraft.check_in  = document.getElementById('s1CheckIn').value;
      bookingDraft.check_out = document.getElementById('s1CheckOut').value;
      bookingDraft.guests    = parseInt(document.getElementById('s1Guests').value);

      const qs = `?check_in=${bookingDraft.check_in}&check_out=${bookingDraft.check_out}&guests=${bookingDraft.guests}`;
      const availDiv = document.getElementById('availableRooms');
      availDiv.innerHTML = '<p style="color:var(--color-text-muted)">Searching…</p>';

      try {
        const res = await api.get('/api/rooms/available' + qs);
        const rooms = res.data || [];
        if (!rooms.length) {
          availDiv.innerHTML = '<p style="color:var(--color-warning)">No rooms available for those dates.</p>';
          return;
        }

        availDiv.innerHTML = `
          <p style="margin-bottom:var(--space-3);font-weight:600">Select a room:</p>
          ${rooms.map(r => `
            <label class="room-option" style="display:flex;align-items:center;gap:var(--space-3);
                   padding:var(--space-3);border:1px solid var(--color-border);
                   border-radius:var(--radius);margin-bottom:var(--space-2);cursor:pointer">
              <input type="radio" name="availRoom" value="${r.id}"
                     data-price="${r.price_per_night}" data-num="${r.room_number}" />
              <span>
                <strong>Room ${r.room_number}</strong> — ${r.type}
                &nbsp;<span class="badge badge-neutral">${r.capacity} guests max</span>
                <br><small style="color:var(--color-text-muted)">₹${Number(r.price_per_night).toLocaleString('en-IN')}/night</small>
              </span>
            </label>
          `).join('')}
          <div class="modal-footer" style="border-top:1px solid var(--color-border);margin-top:var(--space-4)">
            <button type="button" class="btn btn-ghost" onclick="closeBookingModal()">Cancel</button>
            <button type="button" class="btn btn-primary" id="goStep2Btn">Next: Guest Info →</button>
          </div>
        `;

        document.getElementById('goStep2Btn').addEventListener('click', () => {
          const sel = document.querySelector('input[name="availRoom"]:checked');
          if (!sel) { showToast('Please select a room.', true); return; }
          bookingDraft.room_id      = parseInt(sel.value);
          bookingDraft.room_number  = sel.dataset.num;
          bookingDraft.price        = parseFloat(sel.dataset.price);
          renderStep2();
        });

      } catch (err) {
        availDiv.innerHTML = `<p style="color:var(--color-danger)">Error: ${err.message}</p>`;
      }
    });
  }

  /* Step 2: guest information */
  function renderStep2() {
    const nights = Math.round(
      (new Date(bookingDraft.check_out) - new Date(bookingDraft.check_in)) / 86400000
    );
    const subtotal = nights * bookingDraft.price;
    const tax      = subtotal * 0.12;
    const total    = subtotal + tax;
    bookingDraft.total_amount = total;

    document.getElementById('bookingModalTitle').textContent = 'New Booking — Step 2: Guest Info';
    document.getElementById('bookingModalBody').innerHTML = `
      <!-- Price summary -->
      <div style="background:var(--color-bg);padding:var(--space-4) var(--space-6);
                  border-bottom:1px solid var(--color-border);font-size:var(--text-sm)">
        Room ${bookingDraft.room_number} &nbsp;·&nbsp;
        ${fmtDate(bookingDraft.check_in)} → ${fmtDate(bookingDraft.check_out)}
        &nbsp;·&nbsp; ${nights} night${nights !== 1 ? 's' : ''}
        &nbsp;·&nbsp; <strong>${rupees(total)}</strong> (incl. 12% tax)
      </div>

      <form id="step2Form" style="padding:var(--space-5) var(--space-6)">
        <p style="margin-bottom:var(--space-4);color:var(--color-text-muted);font-size:var(--text-sm)">
          Enter guest email — if already a customer, their details will be reused.
        </p>
        <div class="form-group">
          <label class="form-label">Email *</label>
          <input class="form-input" id="s2Email" type="email" placeholder="guest@example.com" required value="${bookingDraft.email || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Full Name *</label>
          <input class="form-input" id="s2Name" placeholder="Ravi Kumar" required value="${bookingDraft.full_name || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Phone</label>
          <input class="form-input" id="s2Phone" placeholder="+91 98765 43210" value="${bookingDraft.phone || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label">Payment Method</label>
          <select class="form-select" id="s2Method">
            <option value="card">Card</option>
            <option value="upi">UPI</option>
            <option value="cash">Cash</option>
          </select>
        </div>
        <div id="step2Error" class="auth-error" style="display:none"></div>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" onclick="renderStep1()">← Back</button>
          <button type="submit" class="btn btn-primary" id="confirmBookingBtn">Confirm Booking</button>
        </div>
      </form>
    `;

    document.getElementById('step2Form').addEventListener('submit', submitBooking);
  }

  /* Final submit */
  async function submitBooking(e) {
    e.preventDefault();
    const errBox = document.getElementById('step2Error');
    errBox.style.display = 'none';

    const payload = {
      check_in:    bookingDraft.check_in,
      check_out:   bookingDraft.check_out,
      guests:      bookingDraft.guests,
      room_id:     bookingDraft.room_id,
      email:       document.getElementById('s2Email').value.trim(),
      full_name:   document.getElementById('s2Name').value.trim(),
      phone:       document.getElementById('s2Phone').value.trim(),
      payment_method: document.getElementById('s2Method').value,
    };

    const btn = document.getElementById('confirmBookingBtn');
    btn.disabled = true;
    btn.textContent = 'Saving…';

    try {
      const res = await api.post('/api/reservations', payload);
      closeBookingModal();
      showToast(`Booking created: ${res.data.booking_code}`);
      fetchBookings();
    } catch (err) {
      errBox.textContent = err.message;
      errBox.style.display = 'block';
      btn.disabled = false;
      btn.textContent = 'Confirm Booking';
    }
  }

  /* Expose step1 for "Back" button */
  window.renderStep1 = renderStep1;

  /* ── View booking detail ─────────────────────────────────── */

  window.viewBooking = async function (code) {
    try {
      const res = await api.get('/api/reservations/' + code);
      const b   = res.data;
      const nights = Math.round(
        (new Date(b.check_out) - new Date(b.check_in)) / 86400000
      );
      document.getElementById('detailModalBody').innerHTML = `
        <div style="padding:var(--space-5) var(--space-6)">
          <dl class="detail-dl">
            <dt>Booking Code</dt>  <dd><code>${b.booking_code}</code></dd>
            <dt>Status</dt>        <dd>${statusBadge(b.status)}</dd>
            <dt>Guest</dt>         <dd>${b.customer_name || b.customer_id}</dd>
            <dt>Room</dt>          <dd>Room ${b.room_number || b.room_id} (${b.room_type || ''})</dd>
            <dt>Check-in</dt>      <dd>${fmtDate(b.check_in)}</dd>
            <dt>Check-out</dt>     <dd>${fmtDate(b.check_out)}</dd>
            <dt>Nights</dt>        <dd>${nights}</dd>
            <dt>Guests</dt>        <dd>${b.guests}</dd>
            <dt>Total</dt>         <dd>${rupees(b.total_amount)}</dd>
            <dt>Created</dt>       <dd>${fmtDate(b.created_at)}</dd>
          </dl>
        </div>
      `;
      document.getElementById('detailModal').style.display = 'flex';
    } catch (err) {
      showToast(err.message, true);
    }
  };

  /* ── Confirm booking ─────────────────────────────────────── */

  window.confirmBooking = async function (id, code) {
    const method = prompt('Payment method (card / upi / cash):', 'card');
    if (!method) return;
    try {
      await api.post(`/api/reservations/${id}/confirm`, { payment_method: method });
      showToast(`Booking ${code} confirmed.`);
      fetchBookings();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  /* ── Cancel booking ──────────────────────────────────────── */

  window.cancelBooking = async function (id, code) {
    if (!confirm(`Cancel booking ${code}?\n\nRefund: >48h before check-in = 100%, else 50%.`)) return;
    try {
      const res = await api.post(`/api/reservations/${id}/cancel`, {});
      showToast(`Cancelled. Refund: ₹${res.data.refund_amount?.toFixed(2) || '—'}`);
      fetchBookings();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  /* ── Router hook ─────────────────────────────────────────── */

  window.addEventListener('hashchange', () => {
    if (location.hash === '#bookings') renderScaffold();
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (location.hash === '#bookings') renderScaffold();
  });

})();
