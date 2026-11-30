/**
 * rooms.js — Room Management Page
 *
 * Features:
 *  - List all rooms with optional filters (type, status)
 *  - Add a new room (modal form #modal-room / #room-form)
 *  - Edit an existing room (same modal, pre-filled)
 *  - Delete a room (confirmation prompt)
 */

(function () {

  let allRooms = [];
  let isWired = false;

  /* ── Helpers ─────────────────────────────────────────────── */

  function statusPill(status) {
    return status === 'available'
      ? '<span class="status-pill status-emerald"><span class="status-dot"></span>Available</span>'
      : '<span class="status-pill status-amber"><span class="status-dot"></span>Maintenance</span>';
  }

  function typePill(type) {
    const key = String(type || '').toLowerCase();
    const cls =
      key === 'single' ? 'type-pill-single' :
      key === 'double' ? 'type-pill-double' :
      key === 'deluxe' ? 'type-pill-deluxe' :
      key === 'suite'  ? 'type-pill-suite'  : 'type-pill-single';
    return `<span class="type-pill ${cls}">${type || '—'}</span>`;
  }

  function rupees(n) {
    const num = Number(n ?? 0);
    if (!Number.isFinite(num)) return '₹0';
    return '₹' + num.toLocaleString('en-IN');
  }

  /* ── Ensure markup exists if missing ─────────────────────── */

  function ensureScaffold() {
    const section = document.getElementById('page-rooms');
    if (!section) return false;

    if (!document.getElementById('modal-room') || !document.getElementById('btnAddRoom')) {
      section.innerHTML = `
        <div class="page-header">
          <div class="page-header-text">
            <h1>Rooms</h1>
            <p class="page-subtitle">Manage room inventory, pricing, capacity, and maintenance status.</p>
          </div>
          <button type="button" class="btn btn-primary btn-action-add" id="btnAddRoom">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            <span>Add Room</span>
          </button>
        </div>

        <div class="filter-bar card">
          <select class="form-select" id="filterType">
            <option value="">All Types</option>
            <option>Single</option><option>Double</option>
            <option>Deluxe</option><option>Suite</option>
          </select>
          <select class="form-select" id="filterStatus">
            <option value="">All Statuses</option>
            <option value="available">Available</option>
            <option value="maintenance">Maintenance</option>
          </select>
          <button type="button" class="btn btn-secondary" id="applyFiltersBtn">Filter</button>
          <button type="button" class="btn btn-ghost"     id="clearFiltersBtn">Clear</button>
        </div>

        <div class="card table-card">
          <div class="table-wrapper" id="roomsTableWrap">
            <p style="padding:var(--space-4);color:var(--ink-muted)">Loading…</p>
          </div>
        </div>

        <div class="modal-backdrop" id="modal-room" style="display:none">
          <div class="modal room-modal">
            <div class="modal-header">
              <h2 id="roomModalTitle">Add Room</h2>
              <button type="button" class="btn btn-ghost close-modal" id="closeRoomModal" data-close aria-label="Close modal">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <form id="room-form">
              <input type="hidden" id="roomId" />
              <div class="form-grid-2">
                <div class="form-group">
                  <label class="form-label">Room Number *</label>
                  <input class="form-input" id="roomNumber" placeholder="101" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Type *</label>
                  <select class="form-select" id="roomType" required>
                    <option value="">— select —</option>
                    <option>Single</option><option>Double</option>
                    <option>Deluxe</option><option>Suite</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Price per Night (₹) *</label>
                  <input class="form-input" id="roomPrice" type="number" min="0" step="0.01" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Capacity (guests) *</label>
                  <input class="form-input" id="roomCapacity" type="number" min="1" required />
                </div>
                <div class="form-group">
                  <label class="form-label">Status</label>
                  <select class="form-select" id="roomStatus">
                    <option value="available">Available</option>
                    <option value="maintenance">Maintenance</option>
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label">Image URL</label>
                  <input class="form-input" id="roomImage" type="url" placeholder="https://…" />
                </div>
                <div class="form-group form-col-full">
                  <label class="form-label">Description</label>
                  <textarea class="form-textarea" id="roomDesc" rows="3"></textarea>
                </div>
              </div>
              <div id="roomFormError" class="auth-error" style="display:none;margin-top:12px"></div>
              <div class="modal-footer">
                <button type="button" class="btn btn-ghost close-modal" id="cancelRoomModal" data-close>Cancel</button>
                <button type="submit" class="btn btn-primary" id="roomSubmitBtn">Save Room</button>
              </div>
            </form>
          </div>
        </div>
      `;
    }

    return true;
  }

  /* ── Wire events once ────────────────────────────────────── */

  function wireEvents() {
    if (isWired || !ensureScaffold()) return;

    const btnAdd   = document.getElementById('btnAddRoom');
    const applyBtn = document.getElementById('applyFiltersBtn');
    const clearBtn = document.getElementById('clearFiltersBtn');
    const form     = document.getElementById('room-form');
    const modal    = document.getElementById('modal-room');

    if (btnAdd)   btnAdd.addEventListener('click', () => openModal());
    if (applyBtn) applyBtn.addEventListener('click', applyFilters);
    if (clearBtn) clearBtn.addEventListener('click', clearFilters);
    if (form)     form.addEventListener('submit', handleSave);

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.closest('.close-modal, [data-close]')) {
          closeModal();
        }
      });
    }

    isWired = true;
  }

  /* ── Fetch & render rooms ────────────────────────────────── */

  async function fetchRooms(params = '') {
    const wrap = document.getElementById('roomsTableWrap');
    if (!wrap) return;
    wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--ink-muted)">Loading…</p>';

    try {
      const res = await api.get('/api/rooms' + params);
      allRooms = Array.isArray(res?.data) ? res.data : [];
      renderTable(allRooms);
    } catch (err) {
      wrap.innerHTML = `<p style="color:var(--danger);padding:var(--space-4)">Error: ${err.message}</p>`;
    }
  }

  function renderTable(rooms) {
    const wrap = document.getElementById('roomsTableWrap');
    if (!wrap) return;

    if (!rooms.length) {
      wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--ink-muted)">No rooms found.</p>';
      return;
    }

    const editSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
    const trashSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;

    const rows = rooms.map((r, idx) => {
      const safeNum = String(r.room_number || '').replace(/'/g, "\\'");
      return `
        <tr style="--row-index:${idx}">
          <td><span class="room-num-mono">${r.room_number || '—'}</span></td>
          <td>${typePill(r.type)}</td>
          <td><span class="price-tabular">${rupees(r.price_per_night)}</span></td>
          <td>${r.capacity ?? 1}</td>
          <td>${statusPill(r.status)}</td>
          <td style="max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--ink-secondary)">${r.description || '—'}</td>
          <td>
            <div class="table-actions">
              <button type="button" class="btn-tbl btn-tbl-view" onclick="editRoom(${r.id})">${editSvg}<span>Edit</span></button>
              <button type="button" class="btn-tbl btn-tbl-danger" onclick="deleteRoom(${r.id},'${safeNum}')">${trashSvg}<span>Delete</span></button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    wrap.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Room #</th><th>Type</th><th>Price/Night</th>
            <th>Capacity</th><th>Status</th><th>Description</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  /* ── Filters ─────────────────────────────────────────────── */

  function applyFilters() {
    const typeEl   = document.getElementById('filterType');
    const statusEl = document.getElementById('filterStatus');
    const qs = new URLSearchParams();
    if (typeEl && typeEl.value)     qs.set('type', typeEl.value);
    if (statusEl && statusEl.value) qs.set('status', statusEl.value);
    fetchRooms(qs.toString() ? '?' + qs.toString() : '');
  }

  function clearFilters() {
    const typeEl   = document.getElementById('filterType');
    const statusEl = document.getElementById('filterStatus');
    if (typeEl)   typeEl.value   = '';
    if (statusEl) statusEl.value = '';
    fetchRooms();
  }

  /* ── Modal open / close ──────────────────────────────────── */

  function openModal(room = null) {
    ensureScaffold();
    const modal = document.getElementById('modal-room');
    if (!modal) return;

    document.getElementById('roomModalTitle').textContent = room ? 'Edit Room' : 'Add Room';
    document.getElementById('roomId').value       = room ? room.id : '';
    document.getElementById('roomNumber').value   = room ? room.room_number : '';
    document.getElementById('roomType').value     = room ? room.type : '';
    document.getElementById('roomPrice').value    = room ? room.price_per_night : '';
    document.getElementById('roomCapacity').value = room ? room.capacity : '';
    document.getElementById('roomStatus').value   = room ? room.status : 'available';
    document.getElementById('roomDesc').value     = room ? (room.description || '') : '';
    document.getElementById('roomImage').value    = room ? (room.image_url || '') : '';

    const errBox = document.getElementById('roomFormError');
    if (errBox) errBox.style.display = 'none';

    modal.style.display = 'flex';
    modal.classList.add('show');
  }

  function closeModal() {
    const modal = document.getElementById('modal-room');
    if (!modal) return;
    modal.classList.remove('show');
    modal.style.display = 'none';
  }

  /* ── Save (create or update) ─────────────────────────────── */

  async function handleSave(e) {
    e.preventDefault();
    const errBox = document.getElementById('roomFormError');
    if (errBox) errBox.style.display = 'none';

    const priceVal = parseFloat(document.getElementById('roomPrice').value);
    const capVal   = parseInt(document.getElementById('roomCapacity').value, 10);

    if (!Number.isFinite(priceVal) || priceVal < 0) {
      if (errBox) {
        errBox.textContent = 'Please enter a valid non-negative price per night.';
        errBox.style.display = 'block';
      }
      return;
    }
    if (!Number.isFinite(capVal) || capVal < 1) {
      if (errBox) {
        errBox.textContent = 'Capacity must be at least 1 guest.';
        errBox.style.display = 'block';
      }
      return;
    }

    const id = document.getElementById('roomId').value;
    const payload = {
      room_number:     document.getElementById('roomNumber').value.trim(),
      type:            document.getElementById('roomType').value,
      price_per_night: priceVal,
      capacity:        capVal,
      status:          document.getElementById('roomStatus').value,
      description:     document.getElementById('roomDesc').value.trim(),
      image_url:       document.getElementById('roomImage').value.trim(),
    };

    const btn = document.getElementById('roomSubmitBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Saving…';
    }

    try {
      if (id) {
        await api.put('/api/rooms/' + id, payload);
        showToast('Room updated.');
      } else {
        await api.post('/api/rooms', payload);
        showToast('Room added.');
      }
      closeModal();
      fetchRooms();
    } catch (err) {
      if (errBox) {
        errBox.textContent = err.message;
        errBox.style.display = 'block';
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Save Room';
      }
    }
  }

  /* ── Edit / Delete ───────────────────────────────────────── */

  window.editRoom = function (id) {
    const room = allRooms.find(r => r.id === id);
    if (room) openModal(room);
  };

  window.deleteRoom = async function (id, number) {
    if (!confirm(`Delete Room ${number}? This cannot be undone.`)) return;
    try {
      await api.del('/api/rooms/' + id);
      showToast('Room deleted.');
      fetchRooms();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  /* ── Router hook ─────────────────────────────────────────── */

  function onRoomsRoute() {
    wireEvents();
    fetchRooms();
  }

  window.addEventListener('hashchange', () => {
    if (location.hash === '#rooms') onRoomsRoute();
  });

  document.addEventListener('DOMContentLoaded', () => {
    wireEvents();
    if (location.hash === '#rooms') fetchRooms();
  });

})();
