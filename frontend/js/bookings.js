/**
 * bookings.js — Bookings Management Page
 *
 * Features:
 *  - List all reservations with status & booking code filter
 *  - Create a new booking (#modal-booking / #booking-form): pick dates → pick available room → guest info → save
 *  - Confirm a pending booking (record payment)
 *  - Cancel a booking (shows refund amount)
 *  - View booking details by booking code
 */

(function () {

  let isWired = false;
  let bookingDraft = {};
  let currentStep = 1;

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
    return d.toLocaleDateString('en-IN', {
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
    return `<span class="badge ${map[status] || 'badge-neutral'}">${status || 'unknown'}</span>`;
  }

  /* ── Ensure markup exists if missing ─────────────────────── */

  function ensureScaffold() {
    const section = document.getElementById('page-bookings');
    if (!section) return false;

    if (!document.getElementById('modal-booking') || !document.getElementById('btnAddBooking')) {
      section.innerHTML = `
        <div class="page-header">
          <h1>Bookings</h1>
          <button type="button" class="btn btn-primary" id="btnAddBooking">+ New Booking</button>
        </div>

        <!-- Filters -->
        <div class="filter-bar card">
          <select class="form-select" id="filterBStatus">
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="confirmed">Confirmed</option>
            <option value="cancelled">Cancelled</option>
            <option value="completed">Completed</option>
          </select>
          <input class="form-input" id="filterCode" placeholder="Booking code HB-…" style="max-width:220px" />
          <button type="button" class="btn btn-secondary" id="applyBFilter">Filter</button>
          <button type="button" class="btn btn-ghost"     id="clearBFilter">Clear</button>
        </div>

        <!-- Table -->
        <div class="card" style="margin-top:var(--space-4)">
          <div class="table-wrapper" id="bookingsTableWrap">
            <p style="padding:var(--space-4);color:var(--color-text-muted)">Loading…</p>
          </div>
        </div>

        <!-- New booking modal (multi-step) -->
        <div class="modal-backdrop" id="modal-booking" style="display:none">
          <div class="modal modal-lg">
            <div class="modal-header">
              <h2 id="bookingModalTitle">New Booking — Step 1: Dates &amp; Room</h2>
              <button type="button" class="btn btn-ghost close-modal" id="closeBookingModal" data-close aria-label="Close modal">✕</button>
            </div>
            <form id="booking-form">
              <div id="bookingModalBody"></div>
            </form>
          </div>
        </div>

        <!-- Detail modal -->
        <div class="modal-backdrop" id="detailModal" style="display:none">
          <div class="modal">
            <div class="modal-header">
              <h2>Booking Detail</h2>
              <button type="button" class="btn btn-ghost close-modal" id="closeDetailModal" data-close aria-label="Close modal">✕</button>
            </div>
            <div id="detailModalBody"></div>
          </div>
        </div>
      `;
    }

    return true;
  }

  /* ── Wire events once ────────────────────────────────────── */

  function wireEvents() {
    if (isWired || !ensureScaffold()) return;

    const btnAdd     = document.getElementById('btnAddBooking');
    const applyBtn   = document.getElementById('applyBFilter');
    const clearBtn   = document.getElementById('clearBFilter');
    const modal      = document.getElementById('modal-booking');
    const detailMod  = document.getElementById('detailModal');
    const form       = document.getElementById('booking-form');

    if (btnAdd)   btnAdd.addEventListener('click', startNewBooking);
    if (applyBtn) applyBtn.addEventListener('click', applyFilters);
    if (clearBtn) clearBtn.addEventListener('click', clearFilters);

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.closest('.close-modal, [data-close]')) {
          closeBookingModal();
        }
      });
    }

    if (detailMod) {
      detailMod.addEventListener('click', (e) => {
        if (e.target === detailMod || e.target.closest('.close-modal, [data-close]')) {
          closeDetailModal();
        }
      });
    }

    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (currentStep === 1) {
          searchAvailableRooms();
        } else {
          submitBooking();
        }
      });
    }

    isWired = true;
  }

  /* ── Fetch & render bookings table ──────────────────────── */

  async function fetchBookings(params = '') {
    const wrap = document.getElementById('bookingsTableWrap');
    if (!wrap) return;
    wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--color-text-muted)">Loading…</p>';

    try {
      const res = await api.get('/api/reservations' + params);
      renderTable(Array.isArray(res?.data) ? res.data : []);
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

    const rows = bookings.map(b => {
      const safeCode = String(b.booking_code || '').replace(/'/g, "\\'");
      return `
        <tr>
          <td><code>${b.booking_code || '—'}</code></td>
          <td>${b.customer_name || b.customer_id || '—'}</td>
          <td>Room ${b.room_number || b.room_id || '—'}</td>
          <td>${fmtDate(b.check_in)}</td>
          <td>${fmtDate(b.check_out)}</td>
          <td>${rupees(b.total_amount)}</td>
          <td>${statusBadge(b.status)}</td>
          <td>
            <button type="button" class="btn btn-secondary btn-sm"
                    onclick="viewBooking('${safeCode}')">View</button>
            ${b.status === 'pending'
              ? `<button type="button" class="btn btn-primary btn-sm" onclick="confirmBooking(${b.id},'${safeCode}')">Confirm</button>`
              : ''}
            ${(b.status === 'pending' || b.status === 'confirmed')
              ? `<button type="button" class="btn btn-danger btn-sm" onclick="cancelBooking(${b.id},'${safeCode}')">Cancel</button>`
              : ''}
          </td>
        </tr>
      `;
    }).join('');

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
    const statusEl = document.getElementById('filterBStatus') || document.getElementById('filterStatus');
    const codeEl   = document.getElementById('filterCode');
    const status   = statusEl ? statusEl.value : '';
    const code     = codeEl ? codeEl.value.trim() : '';

    const qs = new URLSearchParams();
    if (status) qs.set('status', status);
    if (code)   qs.set('search', code);
    fetchBookings(qs.toString() ? '?' + qs.toString() : '');
  }

  function clearFilters() {
    const statusEl = document.getElementById('filterBStatus') || document.getElementById('filterStatus');
    const codeEl   = document.getElementById('filterCode');
    if (statusEl) statusEl.value = '';
    if (codeEl)   codeEl.value   = '';
    fetchBookings();
  }

  /* ── New booking — multi-step ────────────────────────────── */

  function startNewBooking() {
    ensureScaffold();
    bookingDraft = {};
    const modal = document.getElementById('modal-booking');
    if (!modal) return;
    modal.style.display = 'flex';
    modal.classList.add('show');
    renderStep1();
  }

  function closeBookingModal() {
    const modal = document.getElementById('modal-booking');
    if (modal) {
      modal.classList.remove('show');
      modal.style.display = 'none';
    }
    bookingDraft = {};
    currentStep = 1;
  }

  function closeDetailModal() {
    const modal = document.getElementById('detailModal');
    if (modal) {
      modal.classList.remove('show');
      modal.style.display = 'none';
    }
  }

  /* Step 1: pick check-in, check-out, guests → show available rooms */
  function renderStep1() {
    currentStep = 1;
    const titleEl = document.getElementById('bookingModalTitle');
    const bodyEl  = document.getElementById('bookingModalBody');
    if (!bodyEl) return;

    if (titleEl) titleEl.textContent = 'New Booking — Step 1: Dates & Room';
    const today = new Date().toISOString().split('T')[0];

    bodyEl.innerHTML = `
      <div style="padding:var(--space-5) var(--space-6)">
        <div class="form-group">
          <label class="form-label" for="s1CheckIn">Check-in Date *</label>
          <input class="form-input" id="s1CheckIn"  type="date" min="${today}" required value="${bookingDraft.check_in || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="s1CheckOut">Check-out Date *</label>
          <input class="form-input" id="s1CheckOut" type="date" min="${bookingDraft.check_in || today}" required value="${bookingDraft.check_out || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="s1Guests">Number of Guests *</label>
          <input class="form-input" id="s1Guests" type="number" min="1" max="10" required value="${bookingDraft.guests || 1}" />
        </div>
        <div id="step1Error" class="auth-error" style="display:none"></div>
        <div id="availableRooms" style="margin-top:var(--space-4)"></div>
        <div class="modal-footer" id="step1Footer">
          <button type="button" class="btn btn-ghost close-modal" data-close>Cancel</button>
          <button type="button" class="btn btn-secondary" id="searchAvailRoomsBtn">Search Available Rooms</button>
        </div>
      </div>
    `;

    const checkInInput  = document.getElementById('s1CheckIn');
    const checkOutInput = document.getElementById('s1CheckOut');
    const searchBtn     = document.getElementById('searchAvailRoomsBtn');

    if (checkInInput && checkOutInput) {
      checkInInput.addEventListener('change', () => {
        if (checkInInput.value) {
          const next = new Date(checkInInput.value);
          next.setDate(next.getDate() + 1);
          const nextIso = next.toISOString().split('T')[0];
          checkOutInput.min = nextIso;
          if (!checkOutInput.value || checkOutInput.value <= checkInInput.value) {
            checkOutInput.value = nextIso;
          }
        }
      });
    }

    if (searchBtn) {
      searchBtn.addEventListener('click', searchAvailableRooms);
    }
  }

  async function searchAvailableRooms() {
    const errBox   = document.getElementById('step1Error');
    const availDiv = document.getElementById('availableRooms');
    const s1Footer = document.getElementById('step1Footer');
    if (errBox) errBox.style.display = 'none';

    const checkIn  = document.getElementById('s1CheckIn')?.value || '';
    const checkOut = document.getElementById('s1CheckOut')?.value || '';
    const guests   = parseInt(document.getElementById('s1Guests')?.value, 10);

    if (!checkIn || !checkOut) {
      if (errBox) {
        errBox.textContent = 'Please select both check-in and check-out dates.';
        errBox.style.display = 'block';
      }
      return;
    }

    if (checkOut <= checkIn) {
      if (errBox) {
        errBox.textContent = 'Check-out date must be strictly after check-in date.';
        errBox.style.display = 'block';
      }
      return;
    }

    if (!Number.isFinite(guests) || guests < 1) {
      if (errBox) {
        errBox.textContent = 'Number of guests must be at least 1.';
        errBox.style.display = 'block';
      }
      return;
    }

    bookingDraft.check_in  = checkIn;
    bookingDraft.check_out = checkOut;
    bookingDraft.guests    = guests;

    if (!availDiv) return;
    availDiv.innerHTML = '<p style="color:var(--color-text-muted)">Searching…</p>';

    try {
      const qs = `?check_in=${encodeURIComponent(checkIn)}&check_out=${encodeURIComponent(checkOut)}&guests=${encodeURIComponent(guests)}`;
      const res = await api.get('/api/rooms/available' + qs);
      const rooms = Array.isArray(res?.data) ? res.data : [];

      if (!rooms.length) {
        availDiv.innerHTML = '<p style="color:var(--color-warning)">No rooms available for those dates.</p>';
        if (s1Footer) s1Footer.style.display = 'flex';
        return;
      }

      if (s1Footer) s1Footer.style.display = 'none';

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
              <br><small style="color:var(--color-text-muted)">₹${Number(r.price_per_night || 0).toLocaleString('en-IN')}/night</small>
            </span>
          </label>
        `).join('')}
        <div class="modal-footer" style="border-top:1px solid var(--color-border);margin-top:var(--space-4)">
          <button type="button" class="btn btn-ghost close-modal" data-close>Cancel</button>
          <button type="button" class="btn btn-primary" id="goStep2Btn">Next: Guest Info →</button>
        </div>
      `;

      const goBtn = document.getElementById('goStep2Btn');
      if (goBtn) {
        goBtn.addEventListener('click', () => {
          const sel = document.querySelector('input[name="availRoom"]:checked');
          if (!sel) { showToast('Please select a room.', true); return; }
          bookingDraft.room_id     = parseInt(sel.value, 10);
          bookingDraft.room_number = sel.dataset.num;
          bookingDraft.price       = parseFloat(sel.dataset.price) || 0;
          renderStep2();
        });
      }
    } catch (err) {
      availDiv.innerHTML = `<p style="color:var(--color-danger)">Error: ${err.message}</p>`;
    }
  }

  /* Step 2: guest information */
  function renderStep2() {
    currentStep = 2;
    const nights = Math.max(
      1,
      Math.round((new Date(bookingDraft.check_out) - new Date(bookingDraft.check_in)) / 86400000) || 1
    );
    const subtotal = nights * (Number(bookingDraft.price) || 0);
    const tax      = subtotal * 0.12;
    const total    = subtotal + tax;
    bookingDraft.total_amount = total;

    const titleEl = document.getElementById('bookingModalTitle');
    const bodyEl  = document.getElementById('bookingModalBody');
    if (titleEl) titleEl.textContent = 'New Booking — Step 2: Guest Info';
    if (!bodyEl) return;

    bodyEl.innerHTML = `
      <!-- Price summary -->
      <div style="background:var(--color-bg);padding:var(--space-4) var(--space-6);
                  border-bottom:1px solid var(--color-border);font-size:var(--text-sm)">
        Room ${bookingDraft.room_number} &nbsp;·&nbsp;
        ${fmtDate(bookingDraft.check_in)} → ${fmtDate(bookingDraft.check_out)}
        &nbsp;·&nbsp; ${nights} night${nights !== 1 ? 's' : ''}
        &nbsp;·&nbsp; <strong>${rupees(total)}</strong> (incl. 12% tax)
      </div>

      <div style="padding:var(--space-5) var(--space-6)">
        <p style="margin-bottom:var(--space-4);color:var(--color-text-muted);font-size:var(--text-sm)">
          Enter guest email — if already a customer, their details will be reused.
        </p>
        <div class="form-group">
          <label class="form-label" for="s2Email">Email *</label>
          <input class="form-input" id="s2Email" type="email" placeholder="guest@example.com" required value="${bookingDraft.email || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="s2Name">Full Name *</label>
          <input class="form-input" id="s2Name" placeholder="Ravi Kumar" required value="${bookingDraft.full_name || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="s2Phone">Phone</label>
          <input class="form-input" id="s2Phone" placeholder="+91 98765 43210" value="${bookingDraft.phone || ''}" />
        </div>
        <div class="form-group">
          <label class="form-label" for="s2Method">Payment Method</label>
          <select class="form-select" id="s2Method">
            <option value="card">Card</option>
            <option value="upi">UPI</option>
            <option value="cash">Cash</option>
          </select>
        </div>
        <div id="step2Error" class="auth-error" style="display:none"></div>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" id="backToStep1Btn">← Back</button>
          <button type="submit" class="btn btn-primary" id="confirmBookingBtn">Confirm Booking</button>
        </div>
      </div>
    `;

    const backBtn = document.getElementById('backToStep1Btn');
    if (backBtn) backBtn.addEventListener('click', renderStep1);
  }

  /* Final submit */
  async function submitBooking() {
    const errBox = document.getElementById('step2Error');
    if (errBox) errBox.style.display = 'none';

    const emailEl  = document.getElementById('s2Email');
    const nameEl   = document.getElementById('s2Name');
    const phoneEl  = document.getElementById('s2Phone');
    const methodEl = document.getElementById('s2Method');

    const payload = {
      check_in:       bookingDraft.check_in,
      check_out:      bookingDraft.check_out,
      guests:         bookingDraft.guests,
      room_id:        bookingDraft.room_id,
      email:          emailEl ? emailEl.value.trim() : '',
      full_name:      nameEl ? nameEl.value.trim() : '',
      phone:          phoneEl ? phoneEl.value.trim() : '',
      payment_method: methodEl ? methodEl.value : 'card',
    };

    const btn = document.getElementById('confirmBookingBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Saving…';
    }

    try {
      const res = await api.post('/api/reservations', payload);
      closeBookingModal();
      showToast(`Booking created: ${res.data.booking_code}`);
      fetchBookings();
    } catch (err) {
      if (errBox) {
        errBox.textContent = err.message;
        errBox.style.display = 'block';
      }
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Confirm Booking';
      }
    }
  }

  /* Expose helpers referenced globally */
  window.renderStep1       = renderStep1;
  window.closeBookingModal = closeBookingModal;

  /* ── View booking detail ─────────────────────────────────── */

  window.viewBooking = async function (code) {
    try {
      const res = await api.get('/api/reservations/' + encodeURIComponent(code));
      const b   = res.data || {};
      const nights = Math.max(
        1,
        Math.round((new Date(b.check_out) - new Date(b.check_in)) / 86400000) || 1
      );
      const bodyEl = document.getElementById('detailModalBody');
      if (bodyEl) {
        bodyEl.innerHTML = `
          <div style="padding:var(--space-5) var(--space-6)">
            <dl class="detail-dl">
              <dt>Booking Code</dt>  <dd><code>${b.booking_code || '—'}</code></dd>
              <dt>Status</dt>        <dd>${statusBadge(b.status)}</dd>
              <dt>Guest</dt>         <dd>${b.customer_name || b.customer_id || '—'}</dd>
              <dt>Room</dt>          <dd>Room ${b.room_number || b.room_id || '—'} (${b.room_type || ''})</dd>
              <dt>Check-in</dt>      <dd>${fmtDate(b.check_in)}</dd>
              <dt>Check-out</dt>     <dd>${fmtDate(b.check_out)}</dd>
              <dt>Nights</dt>        <dd>${nights}</dd>
              <dt>Guests</dt>        <dd>${b.guests ?? 1}</dd>
              <dt>Total</dt>         <dd>${rupees(b.total_amount)}</dd>
              <dt>Created</dt>       <dd>${fmtDate(b.created_at)}</dd>
            </dl>
          </div>
        `;
      }
      const detailMod = document.getElementById('detailModal');
      if (detailMod) {
        detailMod.style.display = 'flex';
        detailMod.classList.add('show');
      }
    } catch (err) {
      showToast(err.message, true);
    }
  };

  /* ── Confirm booking ─────────────────────────────────────── */

  window.confirmBooking = async function (id, code) {
    const raw = prompt('Payment method (card / upi / cash):', 'card');
    if (!raw) return;
    const method = raw.trim().toLowerCase();
    try {
      await api.post(`/api/reservations/${id}/confirm`, { method, payment_method: method });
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
      const refVal = res?.data?.refund_amount;
      const refStr = refVal !== null && refVal !== undefined && Number.isFinite(Number(refVal))
        ? Number(refVal).toFixed(2)
        : '0.00';
      showToast(`Cancelled. Refund: ₹${refStr}`);
      fetchBookings();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  /* ── Router hook ─────────────────────────────────────────── */

  function onBookingsRoute() {
    wireEvents();
    fetchBookings();
  }

  window.addEventListener('hashchange', () => {
    if (location.hash === '#bookings') onBookingsRoute();
  });

  document.addEventListener('DOMContentLoaded', () => {
    wireEvents();
    const mainEl = document.getElementById('mainContent');
    if (mainEl && typeof MutationObserver !== 'undefined') {
      let wasHidden = mainEl.style.display === 'none';
      const observer = new MutationObserver(() => {
        const isHidden = mainEl.style.display === 'none';
        if (wasHidden && !isHidden && location.hash === '#bookings') {
          onBookingsRoute();
        }
        wasHidden = isHidden;
      });
      observer.observe(mainEl, { attributes: true, attributeFilter: ['style'] });
    }
    if (location.hash === '#bookings') fetchBookings();
  });

})();
