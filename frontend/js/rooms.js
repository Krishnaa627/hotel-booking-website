/**
 * rooms.js — Room Management Page
 *
 * Features:
 *  - List all rooms with optional filters (type, status)
 *  - Add a new room (modal form)
 *  - Edit an existing room (same modal, pre-filled)
 *  - Delete a room (confirmation prompt)
 */

(function () {

  /* ── State ───────────────────────────────────────────────── */
  let allRooms = [];   // cache from last fetch

  /* ── Helpers ─────────────────────────────────────────────── */

  function statusBadge(status) {
    return status === 'available'
      ? '<span class="badge badge-success">Available</span>'
      : '<span class="badge badge-warning">Maintenance</span>';
  }

  function rupees(n) {
    return '₹' + Number(n).toLocaleString('en-IN');
  }

  /* ── Render page scaffold ────────────────────────────────── */

  function renderScaffold() {
    const section = document.getElementById('page-rooms');
    if (!section) return;
    section.innerHTML = `
      <div class="page-header">
        <h1>Rooms</h1>
        <button class="btn btn-primary" id="addRoomBtn">+ Add Room</button>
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
        <button class="btn btn-secondary" id="applyFiltersBtn">Filter</button>
        <button class="btn btn-ghost"     id="clearFiltersBtn">Clear</button>
      </div>

      <!-- Table -->
      <div class="card" style="margin-top:var(--space-4)">
        <div class="table-wrapper" id="roomsTableWrap">
          <p style="padding:var(--space-4);color:var(--color-text-muted)">Loading…</p>
        </div>
      </div>

      <!-- Modal -->
      <div class="modal-backdrop" id="roomModal" style="display:none">
        <div class="modal room-modal">
          <div class="modal-header">
            <h2 id="roomModalTitle">Add Room</h2>
            <button type="button" class="btn btn-ghost" id="closeRoomModal" aria-label="Close modal">✕</button>
          </div>
          <form id="roomForm">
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
              <button type="button" class="btn btn-ghost" id="cancelRoomModal">Cancel</button>
              <button type="submit" class="btn btn-primary" id="roomSubmitBtn">Save Room</button>
            </div>
          </form>
        </div>
      </div>
    `;

    // Wire events
    document.getElementById('addRoomBtn').addEventListener('click', () => openModal());
    document.getElementById('applyFiltersBtn').addEventListener('click', applyFilters);
    document.getElementById('clearFiltersBtn').addEventListener('click', clearFilters);
    document.getElementById('closeRoomModal').addEventListener('click', closeModal);
    document.getElementById('cancelRoomModal').addEventListener('click', closeModal);
    document.getElementById('roomForm').addEventListener('submit', handleSave);
    document.getElementById('roomModal').addEventListener('click', e => {
      if (e.target.id === 'roomModal') closeModal();
    });

    fetchRooms();
  }

  /* ── Fetch & render rooms ────────────────────────────────── */

  async function fetchRooms(params = '') {
    const wrap = document.getElementById('roomsTableWrap');
    if (!wrap) return;
    wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--color-text-muted)">Loading…</p>';

    try {
      const res = await api.get('/api/rooms' + params);
      allRooms = res.data || [];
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

    const rows = rooms.map(r => `
      <tr>
        <td><strong>${r.room_number}</strong></td>
        <td>${r.type}</td>
        <td>${rupees(r.price_per_night)}</td>
        <td>${r.capacity}</td>
        <td>${statusBadge(r.status)}</td>
        <td style="max-width:200px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.description || '—'}</td>
        <td>
          <button class="btn btn-secondary btn-sm" onclick="editRoom(${r.id})">Edit</button>
          <button class="btn btn-danger   btn-sm" onclick="deleteRoom(${r.id},'${r.room_number}')">Delete</button>
        </td>
      </tr>
    `).join('');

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
    const type   = document.getElementById('filterType').value;
    const status = document.getElementById('filterStatus').value;
    const qs = new URLSearchParams();
    if (type)   qs.set('type', type);
    if (status) qs.set('status', status);
    fetchRooms(qs.toString() ? '?' + qs.toString() : '');
  }

  function clearFilters() {
    document.getElementById('filterType').value   = '';
    document.getElementById('filterStatus').value = '';
    fetchRooms();
  }

  /* ── Modal open / close ──────────────────────────────────── */

  function openModal(room = null) {
    document.getElementById('roomModalTitle').textContent = room ? 'Edit Room' : 'Add Room';
    document.getElementById('roomId').value       = room ? room.id : '';
    document.getElementById('roomNumber').value   = room ? room.room_number : '';
    document.getElementById('roomType').value     = room ? room.type : '';
    document.getElementById('roomPrice').value    = room ? room.price_per_night : '';
    document.getElementById('roomCapacity').value = room ? room.capacity : '';
    document.getElementById('roomStatus').value   = room ? room.status : 'available';
    document.getElementById('roomDesc').value     = room ? (room.description || '') : '';
    document.getElementById('roomImage').value    = room ? (room.image_url || '') : '';
    document.getElementById('roomFormError').style.display = 'none';
    document.getElementById('roomModal').style.display = 'flex';
  }

  function closeModal() {
    document.getElementById('roomModal').style.display = 'none';
  }

  /* ── Save (create or update) ─────────────────────────────── */

  async function handleSave(e) {
    e.preventDefault();
    const errBox = document.getElementById('roomFormError');
    errBox.style.display = 'none';

    const id = document.getElementById('roomId').value;
    const payload = {
      room_number:    document.getElementById('roomNumber').value.trim(),
      type:           document.getElementById('roomType').value,
      price_per_night: parseFloat(document.getElementById('roomPrice').value),
      capacity:       parseInt(document.getElementById('roomCapacity').value),
      status:         document.getElementById('roomStatus').value,
      description:    document.getElementById('roomDesc').value.trim(),
      image_url:      document.getElementById('roomImage').value.trim(),
    };

    const btn = document.getElementById('roomSubmitBtn');
    btn.disabled = true;
    btn.textContent = 'Saving…';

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
      errBox.textContent = err.message;
      errBox.style.display = 'block';
    } finally {
      btn.disabled = false;
      btn.textContent = 'Save Room';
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

  window.addEventListener('hashchange', () => {
    if (location.hash === '#rooms') renderScaffold();
  });

  document.addEventListener('DOMContentLoaded', () => {
    if (location.hash === '#rooms') renderScaffold();
  });

})();
