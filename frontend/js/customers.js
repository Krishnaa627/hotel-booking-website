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

  /* ── Date helper ─────────────────────────────────────────── */
  function fmtDate(iso) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-IN', {
      day: '2-digit', month: 'short', year: 'numeric',
    });
  }

  /* ── Ensure markup exists if missing ─────────────────────── */

  function ensureScaffold() {
    const section = document.getElementById('page-customers');
    if (!section) return false;

    if (!document.getElementById('modal-customer') || !document.getElementById('btnAddCustomer')) {
      section.innerHTML = `
        <div class="page-header">
          <h1>Customers</h1>
          <button type="button" class="btn btn-primary" id="btnAddCustomer">+ Add Customer</button>
        </div>

        <!-- Search bar -->
        <div class="filter-bar card">
          <input class="form-input" id="customerSearch" placeholder="Search by name, email or phone…" style="flex:1" />
          <button type="button" class="btn btn-secondary" id="searchBtn">Search</button>
          <button type="button" class="btn btn-ghost"     id="clearSearchBtn">Clear</button>
        </div>

        <!-- Table -->
        <div class="card" style="margin-top:var(--space-4)">
          <div class="table-wrapper" id="customersTableWrap">
            <p style="padding:var(--space-4);color:var(--color-text-muted)">Loading…</p>
          </div>
        </div>

        <!-- Modal -->
        <div class="modal-backdrop" id="modal-customer" style="display:none">
          <div class="modal">
            <div class="modal-header">
              <h2 id="customerModalTitle">Add Customer</h2>
              <button type="button" class="btn btn-ghost close-modal" id="closeCustomerModal" data-close aria-label="Close modal">✕</button>
            </div>
            <form id="customer-form" style="padding:var(--space-5) var(--space-6)">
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
              <div class="modal-footer">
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
    wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--color-text-muted)">Loading…</p>';

    try {
      const qs = search ? '?search=' + encodeURIComponent(search) : '';
      const res = await api.get('/api/customers' + qs);
      allCustomers = Array.isArray(res?.data) ? res.data : [];
      renderTable(allCustomers);
    } catch (err) {
      wrap.innerHTML = `<p style="color:var(--color-danger);padding:var(--space-4)">Error: ${err.message}</p>`;
    }
  }

  function renderTable(customers) {
    const wrap = document.getElementById('customersTableWrap');
    if (!wrap) return;

    if (!customers.length) {
      wrap.innerHTML = '<p style="padding:var(--space-4);color:var(--color-text-muted)">No customers found.</p>';
      return;
    }

    const rows = customers.map(c => {
      const safeName = String(c.full_name || 'Guest').replace(/'/g, "\\'");
      return `
        <tr>
          <td>${c.full_name || '—'}</td>
          <td>${c.email || '—'}</td>
          <td>${c.phone || '—'}</td>
          <td>${c.id_proof || '—'}</td>
          <td>${fmtDate(c.created_at)}</td>
          <td>
            <button type="button" class="btn btn-secondary btn-sm" onclick="editCustomer(${c.id})">Edit</button>
            <button type="button" class="btn btn-danger   btn-sm" onclick="deleteCustomer(${c.id},'${safeName}')">Delete</button>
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

  /* ── Edit / Delete (inline onclick) ─────────────────────── */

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
