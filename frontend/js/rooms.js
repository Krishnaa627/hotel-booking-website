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

  /* ── State ───────────────────────────────────────────────── */
  let allRooms = [];   // cache from last fetch
  let isWired = false;

  /* ── Helpers ─────────────────────────────────────────────── */

  function statusBadge(status) {
    return status === 'available'
      ? '<span class="badge badge-success">Available</span>'
      : '<span class="badge badge-warning">Maintenance</span>';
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
          <h1>Rooms</h1>
          <button type="button" class="btn btn-primary" id="btnAddRoom">+ Add Room</button>
        </div>

        <!-- Filters -->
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

        <!-- Table -->
        <div class="card" style="margin-top:var(--space-4)">
          <div class="table-wrapper" id="roomsTableWrap">
            <p style="padding:var(--space-4);color:var(--color-text-muted)">Loading…</p>
          </div>
        </div>

        <!-- Modal -->
        <div class="modal-backdrop" id="modal-room" style="display:none">
          <div class="modal room-modal">
            <div class="modal-header">
              <h2 id="roomModalTitle">Add Room</h2>
              <button type="button" class="btn btn-ghost close-modal" id="closeRoomModal" data-close aria-label="Close modal">✕</button>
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
    wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--color-text-muted)">Loading…</p>';

    try {
      const res = await api.get('/api/rooms' + params);
      allRooms = Array.isArray(res?.data) ? res.data : [];
      renderTable(allRooms);
    } catch (err) {
      wrap.innerHTML = `<p style="color:var(--color-danger);padding:var(--space-4)">Error: ${err.message}</p>`;
    }
  }

  function renderTable(rooms) {
    const wrap = document.getElementById('roomsTableWrap');
    if (!wrap) return;

    if (!rooms.length) {
      wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--color-text-muted)">No rooms found.</p>';
      return;
    }

    const rows = rooms.map(r => {
      const safeNum = String(r.room_number || '').replace(/'/g, "\\'");
      return `
        <tr>
          <td><strong>${r.room_number || '—'}</strong></td>
          <td>${r.type || '—'}</td>
          <td>${rupees(r.price_per_night)}</td>
          <td>${r.capacity ?? 1}</td>
          <td>${statusBadge(r.status)}</td>
          <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.description || '—'}</td>
          <td>
            <button type="button" class="btn btn-secondary btn-sm" onclick="editRoom(${r.id})">Edit</button>
            <button type="button" class="btn btn-danger   btn-sm" onclick="deleteRoom(${r.id},'${safeNum}')">Delete</button>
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

  /* ── Edit / Delete (called from inline onclick) ──────────── */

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

  /* ── Wire to router ──────────────────────────────────────── */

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
