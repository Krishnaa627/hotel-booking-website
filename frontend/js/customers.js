/**
 * customers.js — Customer Management Page
 *
 * Features:
 *  - List all customers (search by name / email / phone)
 *  - Add a new customer (modal form #modal-customer / #customer-form)
 *  - Edit a customer (same modal, pre-filled)
 *  - Delete a customer (confirmation prompt)
 */

(function () {

  let allCustomers = [];
  let isWired = false;

  /* ── Helpers ─────────────────────────────────────────────── */

  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  }

  function getInitials(name) {
    const parts = String(name || 'G').trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return parts[0].slice(0, 2).toUpperCase();
  }

  function avatarTintClass(name) {
    const tints = ['avatar-indigo', 'avatar-gold', 'avatar-emerald', 'avatar-slate'];
    const str = String(name || '');
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
    }
    return tints[hash % tints.length];
  }

  /* ── Ensure markup exists if missing ─────────────────────── */

  function ensureScaffold() {
    const section = document.getElementById('page-customers');
    if (!section) return false;

    if (!document.getElementById('modal-customer') || !document.getElementById('btnAddCustomer')) {
      section.innerHTML = `
        <div class="page-header">
          <div class="page-header-text">
            <h1>Customers</h1>
            <p class="page-subtitle">View registered guests, contact details, and verification records.</p>
          </div>
          <button type="button" class="btn btn-primary btn-action-add" id="btnAddCustomer">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            <span>Add Customer</span>
          </button>
        </div>

        <div class="filter-bar card">
          <input class="form-input" id="customerSearch" placeholder="Search by name, email or phone…" style="flex:1" />
          <button type="button" class="btn btn-secondary" id="searchBtn">Search</button>
          <button type="button" class="btn btn-ghost"     id="clearSearchBtn">Clear</button>
        </div>

        <div class="card table-card">
          <div class="table-wrapper" id="customersTableWrap">
            <p style="padding:var(--space-4);color:var(--ink-muted)">Loading…</p>
          </div>
        </div>

        <div class="modal-backdrop" id="modal-customer" style="display:none">
          <div class="modal">
            <div class="modal-header">
              <h2 id="customerModalTitle">Add Customer</h2>
              <button type="button" class="btn btn-ghost close-modal" id="closeCustomerModal" data-close aria-label="Close modal">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true">
                  <line x1="18" y1="6" x2="6" y2="18"/>
                  <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            <form id="customer-form" style="padding:var(--space-5) var(--space-6) 0 var(--space-6)">
              <input type="hidden" id="customerId" />
              <div class="form-group">
                <label class="form-label">Full Name *</label>
                <input class="form-input" id="custName" placeholder="Ravi Kumar" required />
              </div>
              <div class="form-group">
                <label class="form-label">Email *</label>
                <input class="form-input" id="custEmail" type="email" placeholder="ravi@example.com" required />
              </div>
              <div class="form-group">
                <label class="form-label">Phone</label>
                <input class="form-input" id="custPhone" placeholder="+91 98765 43210" />
              </div>
              <div class="form-group">
                <label class="form-label">ID Proof</label>
                <input class="form-input" id="custId" placeholder="Aadhaar / PAN / Passport number" />
              </div>
              <div id="customerFormError" class="auth-error" style="display:none"></div>
              <div class="modal-footer" style="margin:20px -24px 0 -24px">
                <button type="button" class="btn btn-ghost close-modal" id="cancelCustomerModal" data-close>Cancel</button>
                <button type="submit" class="btn btn-primary" id="customerSubmitBtn">Save</button>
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

    const btnAdd     = document.getElementById('btnAddCustomer');
    const searchBtn  = document.getElementById('searchBtn');
    const clearBtn   = document.getElementById('clearSearchBtn');
    const searchInp  = document.getElementById('customerSearch');
    const form       = document.getElementById('customer-form');
    const modal      = document.getElementById('modal-customer');

    if (btnAdd)    btnAdd.addEventListener('click', () => openModal());
    if (searchBtn) searchBtn.addEventListener('click', doSearch);
    if (clearBtn)  clearBtn.addEventListener('click', clearSearch);
    if (searchInp) {
      searchInp.addEventListener('keydown', e => {
        if (e.key === 'Enter') doSearch();
      });
    }
    if (form) form.addEventListener('submit', handleSave);

    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal || e.target.closest('.close-modal, [data-close]')) {
          closeModal();
        }
      });
    }

    isWired = true;
  }

  /* ── Fetch & render ──────────────────────────────────────── */

  async function fetchCustomers(search = '') {
    const wrap = document.getElementById('customersTableWrap');
    if (!wrap) return;
    wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--ink-muted)">Loading…</p>';

    try {
      const qs = search ? '?search=' + encodeURIComponent(search) : '';
      const res = await api.get('/api/customers' + qs);
      allCustomers = Array.isArray(res?.data) ? res.data : [];
      renderTable(allCustomers);
    } catch (err) {
      wrap.innerHTML = `<p style="color:var(--danger);padding:var(--space-4)">Error: ${err.message}</p>`;
    }
  }

  function renderTable(customers) {
    const wrap = document.getElementById('customersTableWrap');
    if (!wrap) return;

    if (!customers.length) {
      wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--ink-muted)">No customers found.</p>';
      return;
    }

    const editSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`;
    const trashSvg = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>`;

    const rows = customers.map((c, idx) => {
      const name     = c.full_name || 'Guest';
      const safeName = String(name).replace(/'/g, "\\'");
      const initials = getInitials(name);
      const tintCls  = avatarTintClass(name);
      const idProof  = c.id_proof ? `<span class="id-proof-tag">${c.id_proof}</span>` : '—';

      return `
        <tr style="--row-index:${idx}">
          <td>
            <div class="guest-cell">
              <span class="guest-avatar ${tintCls}" aria-hidden="true">${initials}</span>
              <span style="font-weight:600">${name}</span>
            </div>
          </td>
          <td style="color:var(--ink-secondary)">${c.email || '—'}</td>
          <td>${c.phone || '—'}</td>
          <td>${idProof}</td>
          <td>${fmtDate(c.created_at)}</td>
          <td>
            <div class="table-actions">
              <button type="button" class="btn-tbl btn-tbl-view" onclick="editCustomer(${c.id})">${editSvg}<span>Edit</span></button>
              <button type="button" class="btn-tbl btn-tbl-danger" onclick="deleteCustomer(${c.id},'${safeName}')">${trashSvg}<span>Delete</span></button>
            </div>
          </td>
        </tr>
      `;
    }).join('');

    wrap.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Name</th><th>Email</th><th>Phone</th>
            <th>ID Proof</th><th>Registered</th><th>Actions</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `;
  }

  /* ── Search ──────────────────────────────────────────────── */

  function doSearch() {
    const inp = document.getElementById('customerSearch');
    fetchCustomers(inp ? inp.value.trim() : '');
  }

  function clearSearch() {
    const inp = document.getElementById('customerSearch');
    if (inp) inp.value = '';
    fetchCustomers();
  }

  /* ── Modal ───────────────────────────────────────────────── */

  function openModal(customer = null) {
    ensureScaffold();
    const modal = document.getElementById('modal-customer');
    if (!modal) return;

    document.getElementById('customerModalTitle').textContent = customer ? 'Edit Customer' : 'Add Customer';
    document.getElementById('customerId').value  = customer ? customer.id : '';
    document.getElementById('custName').value    = customer ? (customer.full_name || '') : '';
    document.getElementById('custEmail').value   = customer ? (customer.email || '') : '';
    document.getElementById('custPhone').value   = customer ? (customer.phone || '') : '';
    document.getElementById('custId').value      = customer ? (customer.id_proof || '') : '';

    const errBox = document.getElementById('customerFormError');
    if (errBox) errBox.style.display = 'none';

    modal.style.display = 'flex';
    modal.classList.add('show');
  }

  function closeModal() {
    const modal = document.getElementById('modal-customer');
    if (!modal) return;
    modal.classList.remove('show');
    modal.style.display = 'none';
  }

  /* ── Save ────────────────────────────────────────────────── */

  async function handleSave(e) {
    e.preventDefault();
    const errBox = document.getElementById('customerFormError');
    if (errBox) errBox.style.display = 'none';

    const id = document.getElementById('customerId').value;
    const payload = {
      full_name: document.getElementById('custName').value.trim(),
      email:     document.getElementById('custEmail').value.trim(),
      phone:     document.getElementById('custPhone').value.trim(),
      id_proof:  document.getElementById('custId').value.trim(),
    };

    const btn = document.getElementById('customerSubmitBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Saving…';
    }

    try {
      if (id) {
        await api.put('/api/customers/' + id, payload);
        showToast('Customer updated.');
      } else {
        await api.post('/api/customers', payload);
        showToast('Customer added.');
      }
      closeModal();
      fetchCustomers();
    } catch (err) {
      if (errBox) {
        errBox.textContent = err.message;
        errBox.style.display = 'block';
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Save';
      }
    }
  }

  /* ── Edit / Delete ───────────────────────────────────────── */

  window.editCustomer = function (id) {
    const c = allCustomers.find(x => x.id === id);
    if (c) openModal(c);
  };

  window.deleteCustomer = async function (id, name) {
    if (!confirm(`Delete customer "${name}"? This cannot be undone.`)) return;
    try {
      await api.del('/api/customers/' + id);
      showToast('Customer deleted.');
      fetchCustomers();
    } catch (err) {
      showToast(err.message, true);
    }
  };

  /* ── Router hook ─────────────────────────────────────────── */

  function onCustomersRoute() {
    wireEvents();
    fetchCustomers();
  }

  window.addEventListener('hashchange', () => {
    if (location.hash === '#customers') onCustomersRoute();
  });

  document.addEventListener('DOMContentLoaded', () => {
    wireEvents();
    const mainEl = document.getElementById('mainContent');
    if (mainEl && typeof MutationObserver !== 'undefined') {
      let wasHidden = mainEl.style.display === 'none';
      const observer = new MutationObserver(() => {
        const isHidden = mainEl.style.display === 'none';
        if (wasHidden && !isHidden && location.hash === '#customers') {
          onCustomersRoute();
        }
        wasHidden = isHidden;
      });
      observer.observe(mainEl, { attributes: true, attributeFilter: ['style'] });
    }
    if (location.hash === '#customers') fetchCustomers();
  });

})();
