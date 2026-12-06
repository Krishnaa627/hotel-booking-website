/**
 * guest.js — The Zayra Guest Booking & Self-Service Portal
 */

(function () {
  'use strict';

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ── State ───────────────────────────────────────────────── */
  const state = {
    checkIn: '',
    checkOut: '',
    guests: 1,
    roomType: '',
    availableRooms: [],
    priceFilter: '',
    sort: 'recommended',
    searchSequence: 0,
    selectedRoom: null,
    pricing: { nights: 1, rate: 0, subtotal: 0, tax: 0, total: 0 },
    guestDetails: { fullName: '', email: '', phone: '', idProof: '' },
    paymentMethod: 'upi',
    currentReservation: null,
    lookupReservation: null,
    hasRevealedToolbar: false,
    hasRevealedGridOnce: false,
  };

  /* ── DOM Cache ───────────────────────────────────────────── */
  const DOM = {
    tabBookBtn: document.getElementById('tabBookBtn'),
    tabManageBtn: document.getElementById('tabManageBtn'),
    viewBook: document.getElementById('viewBook'),
    viewManage: document.getElementById('viewManage'),

    searchForm: document.getElementById('searchForm'),
    searchCheckIn: document.getElementById('searchCheckIn'),
    searchCheckOut: document.getElementById('searchCheckOut'),
    searchGuests: document.getElementById('searchGuests'),
    searchType: document.getElementById('searchType'),
    searchAlert: document.getElementById('searchAlert'),

    resultsToolbar: document.getElementById('resultsToolbar'),
    resultsCountPill: document.getElementById('resultsCountPill'),
    resultsSummary: document.getElementById('resultsSummary'),
    quickTypeFilters: document.getElementById('quickTypeFilters'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    roomsGrid: document.getElementById('roomsGrid'),
    emptyRoomsState: document.getElementById('emptyRoomsState'),
    emptyStateTitle: document.getElementById('emptyStateTitle'),
    emptyStateBody: document.getElementById('emptyStateBody'),
    emptySwitchToOneBtn: document.getElementById('emptySwitchToOneBtn'),
    emptyStateResetBtn: document.getElementById('emptyStateResetBtn'),

    roomDetailsModal: document.getElementById('roomDetailsModal'),
    roomModalTitle: document.getElementById('roomModalTitle'),
    roomModalImageWrap: document.getElementById('roomModalImageWrap'),
    roomModalBadge: document.getElementById('roomModalBadge'),
    roomModalCapacity: document.getElementById('roomModalCapacity'),
    roomModalDesc: document.getElementById('roomModalDesc'),
    breakdownCheckIn: document.getElementById('breakdownCheckIn'),
    breakdownCheckOut: document.getElementById('breakdownCheckOut'),
    breakdownNights: document.getElementById('breakdownNights'),
    calcRate: document.getElementById('calcRate'),
    calcNightsCount: document.getElementById('calcNightsCount'),
    breakdownSubtotal: document.getElementById('breakdownSubtotal'),
    breakdownTax: document.getElementById('breakdownTax'),
    breakdownTotal: document.getElementById('breakdownTotal'),
    continueToCheckoutBtn: document.getElementById('continueToCheckoutBtn'),

    checkoutModal: document.getElementById('checkoutModal'),
    stepIndicator1: document.getElementById('stepIndicator1'),
    stepIndicator2: document.getElementById('stepIndicator2'),
    stepIndicator3: document.getElementById('stepIndicator3'),
    checkoutStep1: document.getElementById('checkoutStep1'),
    checkoutStep2: document.getElementById('checkoutStep2'),
    checkoutStep3: document.getElementById('checkoutStep3'),

    step1Form: document.getElementById('step1Form'),
    step1RoomTitle: document.getElementById('step1RoomTitle'),
    step1DatesSub: document.getElementById('step1DatesSub'),
    step1TotalSub: document.getElementById('step1TotalSub'),
    guestFullName: document.getElementById('guestFullName'),
    guestEmail: document.getElementById('guestEmail'),
    guestPhone: document.getElementById('guestPhone'),
    guestIdType: document.getElementById('guestIdType'),
    guestIdNumber: document.getElementById('guestIdNumber'),
    step1Alert: document.getElementById('step1Alert'),

    step2GuestName: document.getElementById('step2GuestName'),
    step2RoomDates: document.getElementById('step2RoomDates'),
    step2TotalAmount: document.getElementById('step2TotalAmount'),
    payDetailUpi: document.getElementById('payDetailUpi'),
    payDetailCard: document.getElementById('payDetailCard'),
    payDetailCash: document.getElementById('payDetailCash'),
    cashAmountNotice: document.getElementById('cashAmountNotice'),
    step2BackBtn: document.getElementById('step2BackBtn'),
    confirmPaymentBtn: document.getElementById('confirmPaymentBtn'),
    confirmPayBtnLabel: document.getElementById('confirmPayBtnLabel'),
    step2Alert: document.getElementById('step2Alert'),

    receiptBookingCode: document.getElementById('receiptBookingCode'),
    receiptCopyCodeBtn: document.getElementById('receiptCopyCodeBtn'),
    receiptGuestName: document.getElementById('receiptGuestName'),
    receiptGuestContact: document.getElementById('receiptGuestContact'),
    receiptRoom: document.getElementById('receiptRoom'),
    receiptDates: document.getElementById('receiptDates'),
    receiptNights: document.getElementById('receiptNights'),
    receiptPaymentBadge: document.getElementById('receiptPaymentBadge'),
    receiptMethod: document.getElementById('receiptMethod'),
    receiptTotal: document.getElementById('receiptTotal'),
    receiptPrintBtn: document.getElementById('receiptPrintBtn'),
    receiptDoneBtn: document.getElementById('receiptDoneBtn'),

    lookupForm: document.getElementById('lookupForm'),
    lookupCodeInput: document.getElementById('lookupCodeInput'),
    lookupAlert: document.getElementById('lookupAlert'),
    bookingDetailsCard: document.getElementById('bookingDetailsCard'),
    detailBookingCode: document.getElementById('detailBookingCode'),
    detailStatusBadge: document.getElementById('detailStatusBadge'),
    detailRoom: document.getElementById('detailRoom'),
    detailGuests: document.getElementById('detailGuests'),
    detailCheckIn: document.getElementById('detailCheckIn'),
    detailCheckOut: document.getElementById('detailCheckOut'),
    detailGuestName: document.getElementById('detailGuestName'),
    detailGuestContact: document.getElementById('detailGuestContact'),
    detailIdProof: document.getElementById('detailIdProof'),
    detailTotal: document.getElementById('detailTotal'),
    detailPaymentStatus: document.getElementById('detailPaymentStatus'),
    cancelPolicyBox: document.getElementById('cancelPolicyBox'),
    cancelEligibilityText: document.getElementById('cancelEligibilityText'),
    cancelRefundEst: document.getElementById('cancelRefundEst'),
    cancellationNote: document.getElementById('cancellationNote'),
    cancelBookingBtn: document.getElementById('cancelBookingBtn'),
    detailPrintBtn: document.getElementById('detailPrintBtn'),

    cancelConfirmModal: document.getElementById('cancelConfirmModal'),
    confirmCancelCode: document.getElementById('confirmCancelCode'),
    confirmCancelCheckIn: document.getElementById('confirmCancelCheckIn'),
    confirmCancelPolicyTier: document.getElementById('confirmCancelPolicyTier'),
    confirmCancelPaid: document.getElementById('confirmCancelPaid'),
    confirmCancelRefund: document.getElementById('confirmCancelRefund'),
    executeCancelBtn: document.getElementById('executeCancelBtn'),
  };

  /* ── Helpers ─────────────────────────────────────────────── */
  function formatINR(val) {
    const num = Number(val) || 0;
    return '₹' + num.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function formatWholeRupee(amount) {
    const val = Number(amount) || 0;
    if (Number.isInteger(val) || Math.abs(val - Math.round(val)) < 0.001) {
      return '₹' + Math.round(val).toLocaleString('en-IN');
    }
    return '₹' + val.toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function formatDateIso(dateObj) {
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatHumanDate(dateStr) {
    if (!dateStr) return '—';
    const parts = String(dateStr).split('T')[0].split('-');
    if (parts.length < 3) return dateStr;
    const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return d.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  function calculateNights(inStr, outStr) {
    if (!inStr || !outStr) return 1;
    const dIn = new Date(inStr);
    const dOut = new Date(outStr);
    const diff = (dOut - dIn) / (1000 * 60 * 60 * 24);
    return Math.max(1, Math.round(diff));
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

  function typePillClass(type) {
    const k = String(type || '').toLowerCase();
    if (k === 'double') return 'z-pill-type-double';
    if (k === 'deluxe') return 'z-pill-type-deluxe';
    if (k === 'suite')  return 'z-pill-type-suite';
    return 'z-pill-type-single';
  }

  function fallbackMediaMarkup(roomNum) {
    return `
      <div class="z-room-fallback">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M2 4v16"/><path d="M2 8h18a2 2 0 0 1 2 2v10"/><path d="M2 17h20"/><path d="M6 8v4"/>
        </svg>
        <span>Suite ${escapeHtml(roomNum || '')}</span>
      </div>
    `;
  }

  /* ── First-Appearance IntersectionObserver Reveal ────────── */
  function revealElement(el, delayMs = 0) {
    if (!el) return;
    if (prefersReducedMotion()) {
      el.classList.remove('reveal-pending', 'reveal-in');
      el.style.transitionDelay = '';
      return;
    }

    el.style.transitionDelay = delayMs ? `${delayMs}ms` : '';
    requestAnimationFrame(() => {
      el.classList.add('reveal-in');
      el.classList.remove('reveal-pending');
    });

    const cleanupMs = 700 + delayMs;
    setTimeout(() => {
      el.classList.remove('reveal-in', 'reveal-pending');
      el.style.transitionDelay = '';
    }, cleanupMs);
  }

  function setupRevealObserver(elements, isToolbar = false) {
    if (!elements || !elements.length) return;

    if (prefersReducedMotion() || typeof IntersectionObserver === 'undefined') {
      elements.forEach(el => el.classList.remove('reveal-pending', 'reveal-in'));
      return;
    }

    const observer = new IntersectionObserver((entries, obs) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const delay = Number(el.dataset.revealDelay || 0);
        revealElement(el, delay);
        obs.unobserve(el);
        if (isToolbar) state.hasRevealedToolbar = true;
      });
    }, { threshold: 0.1 });

    elements.forEach(el => observer.observe(el));
  }

  /* ── Date Initialization ─────────────────────────────────── */
  function initDates() {
    const today = new Date();
    const tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);

    const todayStr = formatDateIso(today);
    const tomorrowStr = formatDateIso(tomorrow);

    DOM.searchCheckIn.value = todayStr;
    DOM.searchCheckIn.min = todayStr;
    DOM.searchCheckOut.value = tomorrowStr;
    DOM.searchCheckOut.min = tomorrowStr;

    state.checkIn = todayStr;
    state.checkOut = tomorrowStr;

    updateDateHints();
    DOM.searchCheckIn.addEventListener('change', () => {
      const selectedIn = DOM.searchCheckIn.value;
      if (!selectedIn) return;
      const nextDay = new Date(`${selectedIn}T00:00:00`);
      nextDay.setDate(nextDay.getDate() + 1);
      const nextDayStr = formatDateIso(nextDay);
      DOM.searchCheckOut.min = nextDayStr;
      if (DOM.searchCheckOut.value <= selectedIn) {
        DOM.searchCheckOut.value = nextDayStr;
      }
      updateDateHints();
    });

    DOM.searchCheckOut.addEventListener('change', () => {
      updateDateHints();
    });

    DOM.searchType.addEventListener('change', () => {
      syncQuickFilterPills(DOM.searchType.value);
    });
  }

  function updateDateHints() {
    const weekday = value => value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long' }) : '';
    document.getElementById('checkInDay').textContent = weekday(DOM.searchCheckIn.value);
    const nights = calculateNights(DOM.searchCheckIn.value, DOM.searchCheckOut.value);
    document.getElementById('checkOutDay').textContent = `${weekday(DOM.searchCheckOut.value)} · ${nights} night${nights === 1 ? '' : 's'}`;
  }

  function syncQuickFilterPills(selectedType) {
    if (!DOM.quickTypeFilters) return;
    DOM.quickTypeFilters.querySelectorAll('.z-filter-pill').forEach(pill => {
      pill.classList.toggle('active', (pill.dataset.type || '') === (selectedType || ''));
    });
  }

  /* ── Tab Navigation ──────────────────────────────────────── */
  function switchTab(targetViewId, updateHash = true) {
    if (targetViewId === 'viewBook') {
      DOM.tabBookBtn.classList.add('active');
      DOM.tabManageBtn.classList.remove('active');
      DOM.viewBook.classList.add('active');
      DOM.viewManage.classList.remove('active');
      if (updateHash) window.location.hash = 'book';
    } else {
      DOM.tabManageBtn.classList.add('active');
      DOM.tabBookBtn.classList.remove('active');
      DOM.viewManage.classList.add('active');
      DOM.viewBook.classList.remove('active');
      if (updateHash) window.location.hash = 'manage';
      DOM.lookupCodeInput.focus();
    }
  }

  /* ── Search & Rooms Grid ─────────────────────────────────── */
  async function performSearch() {
    hideAlert(DOM.searchAlert);

    const checkIn = DOM.searchCheckIn.value;
    const checkOut = DOM.searchCheckOut.value;
    const guests = DOM.searchGuests.value;
    const roomType = DOM.searchType.value;

    if (!checkIn || !checkOut) {
      showAlert(DOM.searchAlert, 'Please select both check-in and check-out dates.', true);
      return;
    }

    const todayStr = formatDateIso(new Date());
    if (checkIn < todayStr) {
      showAlert(DOM.searchAlert, 'Check-in date cannot be in the past.', true);
      return;
    }

    if (checkOut <= checkIn) {
      showAlert(DOM.searchAlert, 'Check-out date must be at least one day after check-in.', true);
      return;
    }

    state.checkIn = checkIn;
    state.checkOut = checkOut;
    state.guests = parseInt(guests, 10) || 1;
    state.roomType = roomType;
    syncQuickFilterPills(roomType);
    state.availableRooms = [];
    DOM.roomsGrid.innerHTML = '';
    DOM.emptyRoomsState.style.display = 'none';
    DOM.resultsSummary.textContent = 'Checking availability…';

    const sequence = ++state.searchSequence;
    DOM.searchSubmitBtn = document.getElementById('searchSubmitBtn');
    DOM.searchSubmitBtn.disabled = true;
    try {
      let url = `/api/rooms/available?check_in=${encodeURIComponent(checkIn)}&check_out=${encodeURIComponent(checkOut)}&guests=${encodeURIComponent(guests)}`;

      const res = await api.get(url);
      if (sequence !== state.searchSequence) return;
      if (!Array.isArray(res.data)) throw new Error('Invalid availability response.');
      const rooms = res.data;
      state.availableRooms = rooms;

      const nights = calculateNights(checkIn, checkOut);
      const guestsNum = parseInt(guests, 10) || 1;
      DOM.resultsSummary.textContent = `${formatHumanDate(checkIn)} – ${formatHumanDate(checkOut)} · ${nights} night${nights > 1 ? 's' : ''} · ${guestsNum} guest${guestsNum > 1 ? 's' : ''}`;
      updateCategories(rooms);
      applyRoomFilters();
    } catch (err) {
      if (sequence !== state.searchSequence) return;
      showAlert(DOM.searchAlert, err.message || 'Unable to check room availability.', true);
      state.availableRooms = [];
      DOM.resultsCountPill.textContent = 'Unavailable';
      DOM.resultsSummary.textContent = 'Availability could not be loaded';
      document.querySelectorAll('[data-category-info]').forEach(el => { el.textContent = 'Availability unavailable'; });
      renderRoomsGrid([]);
      DOM.emptyRoomsState.style.display = 'none';
    } finally {
      if (sequence === state.searchSequence) DOM.searchSubmitBtn.disabled = false;
    }
  }

  function updateCategories(rooms) {
    ['Single', 'Double', 'Deluxe', 'Suite'].forEach(type => {
      const matches = rooms.filter(room => room.type === type);
      const min = matches.length ? Math.min(...matches.map(room => Number(room.price_per_night))) : null;
      const formattedMin = min !== null ? formatWholeRupee(min) : null;
      const label = matches.length ? `From ${formattedMin} / night · ${matches.length} available` : 'No rooms available for this search';
      document.querySelector(`[data-category-info="${type}"]`).textContent = label;
      const option = DOM.searchType.querySelector(`option[value="${type}"]`);
      option.textContent = matches.length ? `${type} · from ${formattedMin}` : type;
    });
  }

  function applyRoomFilters() {
    const activeGuests = parseInt(DOM.searchGuests.value, 10) || state.guests || 1;
    let rooms = state.availableRooms.filter(room => {
      const price = Number(room.price_per_night);
      const capacity = Number(room.capacity) || 1;
      return capacity >= activeGuests &&
        (!state.roomType || room.type === state.roomType) &&
        (!state.priceFilter || (state.priceFilter === 'low' && price < 1500) ||
          (state.priceFilter === 'mid' && price >= 1500 && price < 3500) ||
          (state.priceFilter === 'high' && price >= 3500));
    });
    if (state.sort !== 'recommended') {
      rooms = rooms.slice().sort((a, b) => (Number(a.price_per_night) - Number(b.price_per_night)) * (state.sort === 'asc' ? 1 : -1));
    }
    DOM.resultsCountPill.textContent = `${rooms.length} room${rooms.length === 1 ? '' : 's'}`;
    renderRoomsGrid(rooms);

    const isSingleForGroup = rooms.length === 0 && state.roomType === 'Single' && activeGuests > 1;
    if (DOM.emptyStateTitle && DOM.emptyStateBody && DOM.emptySwitchToOneBtn) {
      if (isSingleForGroup) {
        DOM.emptyStateTitle.textContent = 'Single Rooms Accommodate 1 Guest';
        DOM.emptyStateBody.textContent = `Your current search is set to ${activeGuests} guests. Switch to 1 guest to view available Solo Executive rooms, or explore Double, Deluxe, and Suite options.`;
        DOM.emptySwitchToOneBtn.style.display = 'inline-flex';
      } else {
        DOM.emptyStateTitle.textContent = 'No Rooms Available';
        DOM.emptyStateBody.textContent = 'No rooms match your selected dates or filters. Try adjusting your dates or clearing the room type filter.';
        DOM.emptySwitchToOneBtn.style.display = 'none';
      }
    }

    DOM.emptyRoomsState.style.display = rooms.length ? 'none' : 'block';
    DOM.roomsGrid.style.display = rooms.length ? 'grid' : 'none';
  }

  function renderRoomsGrid(rooms) {
    if (!rooms || rooms.length === 0) {
      DOM.roomsGrid.innerHTML = '';
      return;
    }

    const shouldRevealGrid = !state.hasRevealedGridOnce && !prefersReducedMotion();

    const html = rooms.map((room, idx) => {
      const price = Number(room.price_per_night) || 0;
      const formattedPrice = '₹' + price.toLocaleString('en-IN');
      const revealCls = shouldRevealGrid ? 'reveal-pending' : '';
      const delay = shouldRevealGrid ? Math.min(idx * 75, 450) : 0;

      return `
        <article class="z-room-card ${revealCls}" data-room-id="${room.id}" data-reveal-delay="${delay}">
          <div class="z-room-media">
            ${room.image_url
              ? `<img src="${escapeHtml(room.image_url)}" alt="Room ${escapeHtml(room.room_number)}" loading="lazy" />`
              : fallbackMediaMarkup(room.room_number)}
            <span class="z-pill ${typePillClass(room.type)} z-badge-top-left">${escapeHtml(room.type)}</span>
            <span class="z-pill z-pill-emerald z-badge-top-right"><span class="z-dot"></span>Available</span>
          </div>

          <div class="z-room-body">
            <div class="z-room-head">
              <h3 class="z-room-title">Room ${escapeHtml(room.room_number)}</h3>
              <span class="z-capacity-badge">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                </svg>
                ${room.capacity} ${room.capacity === 1 ? 'Guest' : 'Guests'}
              </span>
            </div>

            <p class="z-room-desc">${escapeHtml(room.description || 'Thoughtfully appointed room with crisp linens, private bath, and dedicated workspace.')}</p>
            <p class="z-room-benefits">Free cancellation &gt;48h · Instant confirmation</p>

            <div class="z-amenity-row">
              <span class="z-amenity-chip">Free Wi-Fi</span>
              <span class="z-amenity-chip">AC</span>
              <span class="z-amenity-chip">Smart TV</span>
            </div>

            <div class="z-room-footer">
              <div class="z-price-block">
                <span class="z-price-reference">Illustrative comparison: ${formatINR(price * 1.12)}</span>
                <span class="z-price-num">${formattedPrice}</span>
                <span class="z-price-sub">per night · excl. 12% GST</span>
              </div>
              <button type="button" class="z-btn z-btn-primary z-btn-sm btn-book-room" data-room-id="${room.id}">
                View &amp; Book
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    DOM.roomsGrid.innerHTML = html;

    // Graceful image error fallback
    DOM.roomsGrid.querySelectorAll('.z-room-media img').forEach(img => {
      img.addEventListener('error', function () {
        const card = this.closest('.z-room-card');
        const roomId = card ? parseInt(card.dataset.roomId, 10) : null;
        const room = state.availableRooms.find(r => r.id === roomId);
        const media = this.parentElement;
        if (media) {
          this.remove();
          media.insertAdjacentHTML('afterbegin', fallbackMediaMarkup(room ? room.room_number : ''));
        }
      });
    });

    // Attach card reveal observer only on first appearance
    if (shouldRevealGrid) {
      state.hasRevealedGridOnce = true;
      setupRevealObserver(Array.from(DOM.roomsGrid.querySelectorAll('.z-room-card')));
    }

    DOM.roomsGrid.querySelectorAll('.btn-book-room').forEach(btn => {
      btn.addEventListener('click', function () {
        const roomId = parseInt(this.getAttribute('data-room-id'), 10);
        const room = state.availableRooms.find(r => r.id === roomId);
        if (room) openRoomDetailsModal(room);
      });
    });
  }

  /* ── Room Details Modal ──────────────────────────────────── */
  function openRoomDetailsModal(room) {
    state.selectedRoom = room;

    const checkIn = state.checkIn || DOM.searchCheckIn.value;
    const checkOut = state.checkOut || DOM.searchCheckOut.value;
    const nights = calculateNights(checkIn, checkOut);
    const rate = Number(room.price_per_night) || 0;
    const subtotal = Math.round(nights * rate * 100) / 100;
    const tax = Math.round(subtotal * 0.12 * 100) / 100;
    const total = Math.round((subtotal + tax) * 100) / 100;

    state.pricing = { nights, rate, subtotal, tax, total };

    DOM.roomModalTitle.textContent = `Room ${room.room_number} — ${room.type}`;
    DOM.roomModalBadge.className = `z-pill ${typePillClass(room.type)}`;
    DOM.roomModalBadge.textContent = room.type;
    DOM.roomModalCapacity.textContent = `Up to ${room.capacity} guest${room.capacity > 1 ? 's' : ''}`;
    DOM.roomModalDesc.textContent = room.description || 'Enjoy a quiet stay with personalised concierge support and modern comforts.';

    if (room.image_url) {
      DOM.roomModalImageWrap.innerHTML = `<img src="${escapeHtml(room.image_url)}" alt="Room ${escapeHtml(room.room_number)}" />`;
      const img = DOM.roomModalImageWrap.querySelector('img');
      if (img) {
        img.addEventListener('error', () => {
          DOM.roomModalImageWrap.innerHTML = fallbackMediaMarkup(room.room_number);
        });
      }
    } else {
      DOM.roomModalImageWrap.innerHTML = fallbackMediaMarkup(room.room_number);
    }

    DOM.breakdownCheckIn.textContent = formatHumanDate(checkIn);
    DOM.breakdownCheckOut.textContent = formatHumanDate(checkOut);
    DOM.breakdownNights.textContent = `${nights} night${nights > 1 ? 's' : ''}`;
    DOM.calcRate.textContent = formatINR(rate);
    DOM.calcNightsCount.textContent = nights;
    DOM.breakdownSubtotal.textContent = formatINR(subtotal);
    DOM.breakdownTax.textContent = formatINR(tax);
    DOM.breakdownTotal.textContent = formatINR(total);

    openModal(DOM.roomDetailsModal);
  }

  /* ── 3-Step Checkout Flow ────────────────────────────────── */
  function startCheckoutFlow() {
    closeModal(DOM.roomDetailsModal);

    state.currentReservation = null;
    const room = state.selectedRoom;
    const pricing = state.pricing;

    DOM.step1RoomTitle.textContent = `Room ${room.room_number} (${room.type})`;
    DOM.step1DatesSub.textContent = `${formatHumanDate(state.checkIn)} – ${formatHumanDate(state.checkOut)} · ${pricing.nights} night${pricing.nights > 1 ? 's' : ''} · ${state.guests} guest${state.guests > 1 ? 's' : ''}`;
    DOM.step1TotalSub.textContent = formatINR(pricing.total);

    goToStep(1);
    hideAlert(DOM.step1Alert);
    hideAlert(DOM.step2Alert);

    openModal(DOM.checkoutModal);
    DOM.guestFullName.focus();
  }

  function goToStep(stepNum) {
    [DOM.stepIndicator1, DOM.stepIndicator2, DOM.stepIndicator3].forEach((el, idx) => {
      el.classList.remove('active', 'completed');
      if (idx + 1 < stepNum) el.classList.add('completed');
      else if (idx + 1 === stepNum) el.classList.add('active');
    });

    DOM.checkoutStep1.style.display = stepNum === 1 ? 'block' : 'none';
    DOM.checkoutStep2.style.display = stepNum === 2 ? 'block' : 'none';
    DOM.checkoutStep3.style.display = stepNum === 3 ? 'block' : 'none';
  }

  DOM.step1Form.addEventListener('submit', e => {
    e.preventDefault();
    hideAlert(DOM.step1Alert);

    const fullName = DOM.guestFullName.value.trim();
    const email = DOM.guestEmail.value.trim();
    const phone = DOM.guestPhone.value.trim();
    const idType = DOM.guestIdType.value;
    const idNumber = DOM.guestIdNumber.value.trim();

    if (!fullName) {
      showAlert(DOM.step1Alert, 'Please enter the primary guest full legal name.', true);
      DOM.guestFullName.focus();
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRegex.test(email)) {
      showAlert(DOM.step1Alert, 'Please provide a valid email address.', true);
      DOM.guestEmail.focus();
      return;
    }

    if (!phone || phone.length < 8) {
      showAlert(DOM.step1Alert, 'Please enter a valid contact phone number.', true);
      DOM.guestPhone.focus();
      return;
    }

    if (!idNumber) {
      showAlert(DOM.step1Alert, `Please enter your ${idType} document number.`, true);
      DOM.guestIdNumber.focus();
      return;
    }

    state.guestDetails = {
      fullName,
      email,
      phone,
      idProof: `${idType}: ${idNumber}`,
    };

    DOM.step2GuestName.textContent = fullName;
    DOM.step2RoomDates.textContent = `Room ${state.selectedRoom.room_number} · ${formatHumanDate(state.checkIn)} to ${formatHumanDate(state.checkOut)} (${state.pricing.nights} night${state.pricing.nights > 1 ? 's' : ''})`;
    DOM.step2TotalAmount.textContent = formatINR(state.pricing.total);
    DOM.cashAmountNotice.textContent = formatINR(state.pricing.total);
    DOM.confirmPayBtnLabel.textContent = 'Confirm Reservation (Demo)';

    goToStep(2);
  });

  DOM.step2BackBtn.addEventListener('click', () => goToStep(1));

  document.querySelectorAll('.z-pay-card').forEach(card => {
    card.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        card.click();
      }
    });
    card.addEventListener('click', function () {
      document.querySelectorAll('.z-pay-card').forEach(c => {
        c.classList.remove('selected');
        c.setAttribute('aria-pressed', 'false');
      });
      this.classList.add('selected');
      this.setAttribute('aria-pressed', 'true');

      const method = this.getAttribute('data-method');
      state.paymentMethod = method;

      DOM.payDetailUpi.style.display = method === 'upi' ? 'block' : 'none';
      DOM.payDetailCard.style.display = method === 'card' ? 'block' : 'none';
      DOM.payDetailCash.style.display = method === 'cash' ? 'block' : 'none';

      DOM.confirmPayBtnLabel.textContent = 'Confirm Reservation (Demo)';
    });
  });

  DOM.confirmPaymentBtn.addEventListener('click', async () => {
    hideAlert(DOM.step2Alert);
    DOM.confirmPaymentBtn.disabled = true;
    const origLabel = DOM.confirmPayBtnLabel.textContent;
    DOM.confirmPayBtnLabel.textContent = 'Processing reservation…';

    try {
      const resPayload = {
        room_id: state.selectedRoom.id,
        check_in: state.checkIn,
        check_out: state.checkOut,
        guests: state.guests,
        full_name: state.guestDetails.fullName,
        email: state.guestDetails.email,
        phone: state.guestDetails.phone,
        id_proof: state.guestDetails.idProof,
      };

      const resData = state.currentReservation || (await api.post('/api/reservations', resPayload)).data;
      if (!resData || !resData.id) throw new Error('Could not create reservation record.');

      state.currentReservation = resData;

      const confirmPayload = {
        method: state.paymentMethod,
        amount: resData.total_amount || state.pricing.total,
      };

      await api.post(`/api/reservations/${resData.id}/confirm`, confirmPayload);

      populateConfirmationReceipt(resData, state.paymentMethod);
      goToStep(3);

      if (typeof showToast === 'function') {
        showToast(`Reservation ${resData.booking_code} confirmed!`, false);
      }
    } catch (err) {
      showAlert(DOM.step2Alert, err.message || 'Payment or reservation could not be completed.', true);
    } finally {
      DOM.confirmPaymentBtn.disabled = false;
      DOM.confirmPayBtnLabel.textContent = origLabel;
    }
  });

  function populateConfirmationReceipt(resData, method) {
    const pricing = state.pricing;
    const room = state.selectedRoom;

    DOM.receiptBookingCode.textContent = resData.booking_code || 'HB-2026-0001';
    DOM.receiptGuestName.textContent = state.guestDetails.fullName;
    DOM.receiptGuestContact.textContent = `${state.guestDetails.email} · ${state.guestDetails.phone}`;
    DOM.receiptRoom.textContent = `Room ${room.room_number} (${room.type})`;
    DOM.receiptDates.textContent = `${formatHumanDate(state.checkIn)} to ${formatHumanDate(state.checkOut)}`;
    DOM.receiptNights.textContent = `${pricing.nights} night${pricing.nights > 1 ? 's' : ''} · ${state.guests} guest${state.guests > 1 ? 's' : ''}`;
    DOM.receiptMethod.textContent = method.toUpperCase();
    DOM.receiptTotal.textContent = formatINR(resData.total_amount || pricing.total);
    DOM.receiptPaymentBadge.innerHTML = '<span class="z-dot"></span>Confirmed · payment recorded (demo)';
  }

  DOM.receiptCopyCodeBtn.addEventListener('click', () => {
    const code = DOM.receiptBookingCode.textContent;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).then(() => {
        if (typeof showToast === 'function') showToast('Booking code copied!', false);
      }).catch(() => showToast('Unable to copy the booking code. Please copy it manually.', true));
    } else {
      showToast('Unable to copy the booking code. Please copy it manually.', true);
    }
  });

  function printView(view) {
    document.body.classList.add(view === 'receipt' ? 'z-print-receipt' : 'z-print-manage');
    window.print();
  }
  window.addEventListener('afterprint', () => document.body.classList.remove('z-print-receipt', 'z-print-manage'));
  DOM.receiptPrintBtn.addEventListener('click', () => printView('receipt'));

  DOM.receiptDoneBtn.addEventListener('click', () => {
    closeModal(DOM.checkoutModal);
    performSearch();
  });

  /* ── Manage / Cancel Booking View ────────────────────────── */
  DOM.lookupForm.addEventListener('submit', async e => {
    e.preventDefault();
    hideAlert(DOM.lookupAlert);
    DOM.bookingDetailsCard.style.display = 'none';

    const code = DOM.lookupCodeInput.value.trim().toUpperCase();
    if (!code) {
      showAlert(DOM.lookupAlert, 'Please enter a booking code (e.g. HB-2026-0001).', true);
      return;
    }

    try {
      const res = await api.get(`/api/reservations/${encodeURIComponent(code)}`);
      const booking = res.data;
      if (!booking) throw new Error(`No reservation found matching "${code}".`);
      state.lookupReservation = booking;
      renderManageBooking(booking);
    } catch (err) {
      showAlert(DOM.lookupAlert, err.message || `No reservation found for code ${code}.`, true);
    }
  });

  function renderManageBooking(b) {
    DOM.bookingDetailsCard.style.display = 'block';
    DOM.detailBookingCode.textContent = b.booking_code;

    DOM.detailStatusBadge.className = 'z-pill';
    if (b.status === 'confirmed' || b.status === 'completed') {
      DOM.detailStatusBadge.classList.add('z-pill-emerald');
      DOM.detailStatusBadge.innerHTML = `<span class="z-dot"></span>${b.status === 'completed' ? 'Completed' : 'Confirmed'}`;
    } else if (b.status === 'pending') {
      DOM.detailStatusBadge.classList.add('z-pill-amber');
      DOM.detailStatusBadge.innerHTML = '<span class="z-dot"></span>Pending Payment';
    } else if (b.status === 'cancelled') {
      DOM.detailStatusBadge.classList.add('z-pill-rose');
      DOM.detailStatusBadge.innerHTML = '<span class="z-dot"></span>Cancelled';
    } else {
      DOM.detailStatusBadge.classList.add('z-pill-slate');
      DOM.detailStatusBadge.innerHTML = `<span class="z-dot"></span>${escapeHtml(b.status || 'Unknown')}`;
    }

    DOM.detailRoom.textContent = `Room ${b.room_number || '—'} (${b.room_type || 'Standard'})`;
    DOM.detailGuests.textContent = `${b.guests || 1} Guest${(b.guests || 1) > 1 ? 's' : ''}`;
    DOM.detailCheckIn.textContent = formatHumanDate(b.check_in);
    DOM.detailCheckOut.textContent = formatHumanDate(b.check_out);
    DOM.detailGuestName.textContent = b.customer_name || '—';
    DOM.detailGuestContact.textContent = `${b.customer_email || '—'} · ${b.customer_phone || '—'}`;
    DOM.detailIdProof.textContent = b.id_proof || 'Verified';

    const total = Number(b.total_amount) || 0;
    DOM.detailTotal.textContent = formatINR(total);

    const payments = b.payments || [];
    const paidSum = payments
      .filter(p => p.status === 'paid')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const refundedSum = payments
      .filter(p => p.status === 'refunded')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    DOM.detailPaymentStatus.textContent = payments.length > 0
      ? `Recorded: ${formatINR(paidSum || refundedSum)} (${payments[0].method ? payments[0].method.toUpperCase() : 'Card'})`
      : 'No payments recorded';

    const checkInDate = new Date(`${String(b.check_in).split('T')[0]}T12:00:00`);
    const diffHours = (checkInDate - new Date()) / (1000 * 60 * 60);

    DOM.cancelPolicyBox.classList.remove('z-policy-emerald', 'z-policy-amber', 'z-policy-rose');

    if (b.status === 'cancelled') {
      DOM.cancelPolicyBox.classList.add('z-policy-rose');
      DOM.cancelBookingBtn.style.display = 'none';
      DOM.cancellationNote.textContent = 'This reservation has already been cancelled.';
      DOM.cancelEligibilityText.textContent = 'Reservation cancelled';
      DOM.cancelRefundEst.textContent = refundedSum > 0 ? 'Payment marked refunded; check cancellation confirmation for the amount' : 'No paid payment recorded';
    } else if (b.status === 'completed') {
      DOM.cancelPolicyBox.classList.add('z-policy-emerald');
      DOM.cancelBookingBtn.style.display = 'none';
      DOM.cancellationNote.textContent = 'This stay has been completed.';
      DOM.cancelEligibilityText.textContent = 'Completed Stay';
      DOM.cancelRefundEst.textContent = 'Not applicable';
    } else if (diffHours > 48) {
      const est = paidSum;
      DOM.cancelPolicyBox.classList.add('z-policy-emerald');
      DOM.cancelBookingBtn.style.display = 'inline-flex';
      DOM.cancellationNote.textContent = 'Eligible for free cancellation.';
      DOM.cancelEligibilityText.textContent = 'Eligible for 100% Full Refund (> 48h prior to check-in)';
      DOM.cancelRefundEst.textContent = `Estimated Refund: ${formatINR(est)}`;
    } else {
      const est = Math.round(paidSum * 0.5 * 100) / 100;
      DOM.cancelPolicyBox.classList.add('z-policy-amber');
      DOM.cancelBookingBtn.style.display = 'inline-flex';
      DOM.cancellationNote.textContent = 'Within 48 hours of check-in.';
      DOM.cancelEligibilityText.textContent = 'Eligible for 50% Partial Refund (<= 48h prior to check-in)';
      DOM.cancelRefundEst.textContent = `Estimated Refund: ${formatINR(est)}`;
    }
  }

  DOM.cancelBookingBtn.addEventListener('click', () => {
    const b = state.lookupReservation;
    if (!b) return;

    const checkInDate = new Date(`${String(b.check_in).split('T')[0]}T12:00:00`);
    const diffHours = (checkInDate - new Date()) / (1000 * 60 * 60);

    const paidSum = (b.payments || [])
      .filter(p => p.status === 'paid')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const baseAmount = paidSum;

    const isFull = diffHours > 48;
    const tierText = isFull ? '100% Full Refund (> 48h before check-in)' : '50% Partial Refund (within 48h)';
    const refundVal = isFull ? baseAmount : Math.round(baseAmount * 0.5 * 100) / 100;

    DOM.confirmCancelCode.textContent = b.booking_code;
    DOM.confirmCancelCheckIn.textContent = formatHumanDate(b.check_in);
    DOM.confirmCancelPolicyTier.textContent = tierText;
    DOM.confirmCancelPaid.textContent = formatINR(baseAmount);
    DOM.confirmCancelRefund.textContent = formatINR(refundVal);

    openModal(DOM.cancelConfirmModal);
  });

  DOM.executeCancelBtn.addEventListener('click', async () => {
    const b = state.lookupReservation;
    if (!b) return;

    DOM.executeCancelBtn.disabled = true;
    DOM.executeCancelBtn.textContent = 'Processing Cancellation…';

    try {
      const res = await api.post(`/api/reservations/${encodeURIComponent(b.booking_code)}/cancel`);
      const data = res.data;

      closeModal(DOM.cancelConfirmModal);

      if (typeof showToast === 'function') {
        showToast(`Reservation ${b.booking_code} cancelled. Refund: ${formatINR(data.refund_amount)}`, false);
      }

      const updated = await api.get(`/api/reservations/${encodeURIComponent(b.booking_code)}`);
      state.lookupReservation = updated.data;
      renderManageBooking(updated.data);
    } catch (err) {
      if (typeof showToast === 'function') showToast(err.message || 'Unable to cancel reservation.', true);
    } finally {
      DOM.executeCancelBtn.disabled = false;
      DOM.executeCancelBtn.textContent = 'Yes, Cancel Reservation';
    }
  });

  DOM.detailPrintBtn.addEventListener('click', () => printView('manage'));

  /* ── Modal Helpers ───────────────────────────────────────── */
  function openModal(overlayEl) {
    if (!overlayEl) return;
    overlayEl.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal(overlayEl) {
    if (!overlayEl) return;
    overlayEl.classList.remove('active');
    document.body.style.overflow = '';
  }

  function closeAllModals() {
    document.querySelectorAll('.z-modal-overlay.active').forEach(closeModal);
  }

  document.querySelectorAll('[data-close-modal]').forEach(btn => {
    btn.addEventListener('click', function () {
      closeModal(this.closest('.z-modal-overlay'));
    });
  });

  document.querySelectorAll('.z-modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', function (e) {
      if (e.target === this) closeModal(this);
    });
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeAllModals();
  });

  DOM.continueToCheckoutBtn.addEventListener('click', startCheckoutFlow);

  /* ── Alert Helpers ───────────────────────────────────────── */
  function showAlert(el, msg, isError = false) {
    if (!el) return;
    el.innerHTML = `
      <div class="z-alert ${isError ? 'z-alert-error' : 'z-alert-success'}">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <span>${escapeHtml(msg)}</span>
      </div>
    `;
    el.style.display = 'block';
  }

  function hideAlert(el) {
    if (!el) return;
    el.innerHTML = '';
    el.style.display = 'none';
  }

  /* ── Init ────────────────────────────────────────────────── */
  function init() {
    initDates();
    const guestButton = document.getElementById('guestPopoverBtn');
    const popover = document.getElementById('guestPopover');
    const setGuests = count => {
      const normalized = Math.max(1, Math.min(4, Number(count) || 1));
      const val = String(normalized);
      DOM.searchGuests.value = val;
      state.guests = normalized;
      document.getElementById('guestCount').textContent = val;
      guestButton.textContent = `${val} Guest${normalized === 1 ? '' : 's'}, 1 Room`;
      document.getElementById('guestMinus').disabled = normalized === 1;
      document.getElementById('guestPlus').disabled = normalized === 4;
      document.querySelectorAll('[data-preset]').forEach(btn => {
        const isActive = Number(btn.dataset.preset) === normalized;
        btn.classList.toggle('active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      });
    };
    const closePopover = () => { popover.hidden = true; guestButton.setAttribute('aria-expanded', 'false'); };
    guestButton.addEventListener('click', () => {
      popover.hidden = !popover.hidden;
      guestButton.setAttribute('aria-expanded', String(!popover.hidden));
    });
    document.getElementById('guestMinus').addEventListener('click', () => setGuests(Number(DOM.searchGuests.value) - 1));
    document.getElementById('guestPlus').addEventListener('click', () => setGuests(Number(DOM.searchGuests.value) + 1));
    document.querySelectorAll('[data-preset]').forEach(btn => btn.addEventListener('click', () => setGuests(Number(btn.dataset.preset))));
    document.querySelectorAll('[data-purpose]').forEach(btn => btn.addEventListener('click', () => {
      document.querySelectorAll('[data-purpose]').forEach(item => {
        item.classList.toggle('active', item === btn);
        item.setAttribute('aria-pressed', String(item === btn));
      });
    }));
    document.getElementById('guestDone').addEventListener('click', closePopover);
    document.addEventListener('click', e => { if (!e.target.closest('.z-guest-field')) closePopover(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closePopover(); });
    setGuests(1);

    document.querySelectorAll('[data-book-section]').forEach(link => link.addEventListener('click', () => switchTab('viewBook', false)));
    window.addEventListener('hashchange', () => {
      if (location.hash === '#manage') switchTab('viewManage', false);
      else if (location.hash === '#book' || location.hash.startsWith('#section-')) switchTab('viewBook', false);
    });
    document.querySelectorAll('[data-offer-filter]').forEach(btn => btn.addEventListener('click', () => {
      document.querySelectorAll('[data-offer-filter]').forEach(item => {
        item.classList.toggle('active', item === btn);
        item.setAttribute('aria-pressed', String(item === btn));
      });
      document.querySelectorAll('[data-offer]').forEach(card => { card.hidden = btn.dataset.offerFilter !== 'all' && card.dataset.offer !== btn.dataset.offerFilter; });
    }));
    document.querySelectorAll('[data-copy-code]').forEach(btn => btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copyCode);
        showToast('Offer code copied. Contact the desk to confirm any offer.', 'info');
      } catch (err) {
        showToast('Unable to copy the code. Please copy it manually.', true);
      }
    }));
    document.querySelectorAll('[data-category]').forEach(btn => btn.addEventListener('click', () => {
      DOM.searchType.value = btn.dataset.category;
      state.roomType = btn.dataset.category;
      syncQuickFilterPills(state.roomType);
      applyRoomFilters();
      DOM.resultsToolbar.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    }));
    document.getElementById('priceFilter').addEventListener('change', e => { state.priceFilter = e.target.value; applyRoomFilters(); });
    document.getElementById('sortRooms').addEventListener('change', e => { state.sort = e.target.value; applyRoomFilters(); });

    // First-appearance reveal for Available Accommodations toolbar
    if (DOM.resultsToolbar && !state.hasRevealedToolbar && !prefersReducedMotion()) {
      DOM.resultsToolbar.classList.add('reveal-pending');
      setupRevealObserver([DOM.resultsToolbar], true);
    }

    DOM.tabBookBtn.addEventListener('click', () => switchTab('viewBook'));
    DOM.tabManageBtn.addEventListener('click', () => switchTab('viewManage'));

    DOM.searchForm.addEventListener('submit', e => {
      e.preventDefault();
      performSearch().then(() => DOM.resultsToolbar.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth' }));
    });

    if (DOM.quickTypeFilters) {
      DOM.quickTypeFilters.querySelectorAll('.z-filter-pill').forEach(pill => {
        pill.addEventListener('click', function () {
          const type = this.dataset.type || '';
          DOM.searchType.value = type;
          state.roomType = type;
          syncQuickFilterPills(type);
          applyRoomFilters();
        });
      });
    }

    const resetAll = () => {
      DOM.searchType.value = '';
      state.roomType = '';
      state.priceFilter = '';
      state.sort = 'recommended';
      document.getElementById('priceFilter').value = '';
      document.getElementById('sortRooms').value = 'recommended';
      syncQuickFilterPills('');
      applyRoomFilters();
    };

    DOM.resetFiltersBtn.addEventListener('click', resetAll);
    DOM.emptyStateResetBtn.addEventListener('click', resetAll);
    if (DOM.emptySwitchToOneBtn) {
      DOM.emptySwitchToOneBtn.addEventListener('click', () => {
        setGuests(1);
        DOM.searchType.value = 'Single';
        state.roomType = 'Single';
        syncQuickFilterPills('Single');
        performSearch();
      });
    }

    const hash = window.location.hash;
    const codeParam = new URLSearchParams(window.location.search).get('code');

    if (hash === '#manage' || codeParam) {
      switchTab('viewManage', false);
      if (codeParam) {
        DOM.lookupCodeInput.value = codeParam;
        DOM.lookupForm.dispatchEvent(new Event('submit'));
      }
    }
    performSearch();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
