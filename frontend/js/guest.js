/**
 * guest.js — Hotel Grand Guest Booking Portal
 *
 * Implements:
 * 1. Date calculation & availability search
 * 2. Available room grid rendering with pricing
 * 3. Room details & pricing breakdown modal (nights × price + 12% tax)
 * 4. 3-Step Checkout Flow (Guest info -> Payment & auto-confirm -> Receipt)
 * 5. Manage / Cancel reservation lookup with dynamic 48-hour refund calculation
 */

(function () {
  'use strict';

  /* ── State ───────────────────────────────────────────────── */
  const state = {
    checkIn: '',
    checkOut: '',
    guests: 2,
    roomType: '',
    availableRooms: [],
    selectedRoom: null,
    pricing: {
      nights: 1,
      rate: 0,
      subtotal: 0,
      tax: 0,
      total: 0,
    },
    guestDetails: {
      fullName: '',
      email: '',
      phone: '',
      idProof: '',
    },
    paymentMethod: 'upi',
    currentReservation: null,
    lookupReservation: null,
  };

  /* ── DOM Element Cache ───────────────────────────────────── */
  const DOM = {
    // Tabs
    tabBookBtn: document.getElementById('tabBookBtn'),
    tabManageBtn: document.getElementById('tabManageBtn'),
    viewBook: document.getElementById('viewBook'),
    viewManage: document.getElementById('viewManage'),

    // Search Form
    searchForm: document.getElementById('searchForm'),
    searchCheckIn: document.getElementById('searchCheckIn'),
    searchCheckOut: document.getElementById('searchCheckOut'),
    searchGuests: document.getElementById('searchGuests'),
    searchType: document.getElementById('searchType'),
    searchAlert: document.getElementById('searchAlert'),
    resultsTitle: document.getElementById('resultsTitle'),
    resultsSummary: document.getElementById('resultsSummary'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    roomsGrid: document.getElementById('roomsGrid'),
    emptyRoomsState: document.getElementById('emptyRoomsState'),
    emptyStateResetBtn: document.getElementById('emptyStateResetBtn'),

    // Room Details Modal
    roomDetailsModal: document.getElementById('roomDetailsModal'),
    roomModalTitle: document.getElementById('roomModalTitle'),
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

    // Checkout Modal & Stepper
    checkoutModal: document.getElementById('checkoutModal'),
    stepIndicator1: document.getElementById('stepIndicator1'),
    stepIndicator2: document.getElementById('stepIndicator2'),
    stepIndicator3: document.getElementById('stepIndicator3'),
    checkoutStep1: document.getElementById('checkoutStep1'),
    checkoutStep2: document.getElementById('checkoutStep2'),
    checkoutStep3: document.getElementById('checkoutStep3'),

    // Step 1 Form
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

    // Step 2 Form
    step2GuestName: document.getElementById('step2GuestName'),
    step2RoomDates: document.getElementById('step2RoomDates'),
    step2TotalAmount: document.getElementById('step2TotalAmount'),
    payDetailUpi: document.getElementById('payDetailUpi'),
    payDetailCard: document.getElementById('payDetailCard'),
    payDetailCash: document.getElementById('payDetailCash'),
    cashAmountNotice: document.getElementById('cashAmountNotice'),
    upiIdInput: document.getElementById('upiIdInput'),
    cardNumInput: document.getElementById('cardNumInput'),
    cardExpiryInput: document.getElementById('cardExpiryInput'),
    cardCvvInput: document.getElementById('cardCvvInput'),
    cardHolderInput: document.getElementById('cardHolderInput'),
    step2BackBtn: document.getElementById('step2BackBtn'),
    confirmPaymentBtn: document.getElementById('confirmPaymentBtn'),
    confirmPayBtnLabel: document.getElementById('confirmPayBtnLabel'),
    step2Alert: document.getElementById('step2Alert'),

    // Step 3 Receipt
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

    // Manage View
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

    // Cancel Confirm Modal
    cancelConfirmModal: document.getElementById('cancelConfirmModal'),
    confirmCancelCode: document.getElementById('confirmCancelCode'),
    confirmCancelCheckIn: document.getElementById('confirmCancelCheckIn'),
    confirmCancelPolicyTier: document.getElementById('confirmCancelPolicyTier'),
    confirmCancelPaid: document.getElementById('confirmCancelPaid'),
    confirmCancelRefund: document.getElementById('confirmCancelRefund'),
    executeCancelBtn: document.getElementById('executeCancelBtn'),
  };

  /* ── Formatting Helpers ──────────────────────────────────── */
  function formatINR(val) {
    const num = Number(val) || 0;
    return '₹' + num.toLocaleString('en-IN', {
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

    // When check-in changes, adjust check-out min & value
    DOM.searchCheckIn.addEventListener('change', function () {
      const selectedIn = DOM.searchCheckIn.value;
      if (!selectedIn) return;

      const nextDay = new Date(selectedIn);
      nextDay.setDate(nextDay.getDate() + 1);
      const nextDayStr = formatDateIso(nextDay);

      DOM.searchCheckOut.min = nextDayStr;
      if (DOM.searchCheckOut.value <= selectedIn) {
        DOM.searchCheckOut.value = nextDayStr;
      }
      state.checkIn = DOM.searchCheckIn.value;
      state.checkOut = DOM.searchCheckOut.value;
    });

    DOM.searchCheckOut.addEventListener('change', function () {
      state.checkOut = DOM.searchCheckOut.value;
    });

    DOM.searchGuests.addEventListener('change', function () {
      state.guests = parseInt(DOM.searchGuests.value, 10) || 1;
    });

    DOM.searchType.addEventListener('change', function () {
      state.roomType = DOM.searchType.value;
    });
  }

  /* ── Tab Navigation ──────────────────────────────────────── */
  function switchTab(targetViewId) {
    if (targetViewId === 'viewBook') {
      DOM.tabBookBtn.classList.add('active');
      DOM.tabManageBtn.classList.remove('active');
      DOM.viewBook.classList.add('active');
      DOM.viewManage.classList.remove('active');
      window.location.hash = 'book';
    } else {
      DOM.tabManageBtn.classList.add('active');
      DOM.tabBookBtn.classList.remove('active');
      DOM.viewManage.classList.add('active');
      DOM.viewBook.classList.remove('active');
      window.location.hash = 'manage';
      DOM.lookupCodeInput.focus();
    }
  }

  /* ── Search & Availability Logic ─────────────────────────── */
  async function performSearch() {
    hideAlert(DOM.searchAlert);

    const checkIn = DOM.searchCheckIn.value;
    const checkOut = DOM.searchCheckOut.value;
    const guests = DOM.searchGuests.value;
    const roomType = DOM.searchType.value;

    // Client-side Validation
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

    // Show loading skeleton in grid
    renderSkeletonRooms();

    try {
      let url = `/api/rooms/available?check_in=${encodeURIComponent(checkIn)}&check_out=${encodeURIComponent(checkOut)}&guests=${encodeURIComponent(guests)}`;
      if (roomType) {
        url += `&type=${encodeURIComponent(roomType)}`;
      }

      const res = await api.get(url);
      const rooms = res.data || [];
      state.availableRooms = rooms;

      renderRoomsGrid(rooms);

      // Update summary banner
      const nights = calculateNights(checkIn, checkOut);
      DOM.resultsTitle.textContent = `Available Accommodations (${rooms.length})`;
      DOM.resultsSummary.textContent = `${formatHumanDate(checkIn)} – ${formatHumanDate(checkOut)} (${nights} night${nights > 1 ? 's' : ''}, ${guests} guest${guests > 1 ? 's' : ''})${roomType ? ' • ' + roomType : ''}`;
      DOM.resetFiltersBtn.style.display = 'inline-flex';

      if (rooms.length === 0) {
        DOM.emptyRoomsState.style.display = 'block';
        DOM.roomsGrid.style.display = 'none';
      } else {
        DOM.emptyRoomsState.style.display = 'none';
        DOM.roomsGrid.style.display = 'grid';
      }
    } catch (err) {
      showAlert(DOM.searchAlert, err.message || 'Unable to check room availability. Please try again.', true);
      renderRoomsGrid([]);
    }
  }

  function renderSkeletonRooms() {
    DOM.emptyRoomsState.style.display = 'none';
    DOM.roomsGrid.style.display = 'grid';
    let html = '';
    for (let i = 0; i < 3; i++) {
      html += `
        <div class="room-card" style="opacity: 0.7;">
          <div class="room-card-preview skeleton"></div>
          <div class="room-card-body">
            <div class="skeleton skeleton-title" style="margin-bottom: 12px;"></div>
            <div class="skeleton skeleton-text" style="margin-bottom: 8px;"></div>
            <div class="skeleton skeleton-text" style="width: 80%; margin-bottom: 16px;"></div>
            <div class="skeleton skeleton-btn" style="width: 100%;"></div>
          </div>
        </div>
      `;
    }
    DOM.roomsGrid.innerHTML = html;
  }

  function renderRoomsGrid(rooms) {
    if (!rooms || rooms.length === 0) {
      DOM.roomsGrid.innerHTML = '';
      return;
    }

    const html = rooms.map(function (room) {
      const typeBadgeClass =
        room.type === 'Suite' ? 'badge-success' :
        room.type === 'Deluxe' ? 'badge-warning' :
        room.type === 'Double' ? 'badge-neutral' : 'badge-neutral';

      const price = Number(room.price_per_night) || 0;
      const formattedPrice = '₹' + price.toLocaleString('en-IN');

      return `
        <article class="room-card" data-room-id="${room.id}">
          <div class="room-card-preview">
            ${room.image_url ? `<img src="${escapeHtml(room.image_url)}" alt="Room ${escapeHtml(room.room_number)}" loading="lazy" />` : `
              <svg class="room-placeholder-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M2 20h20"/>
                <path d="M7 20v-5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v5"/>
                <path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/>
                <circle cx="12" cy="7" r="1"/>
              </svg>
            `}
            <div class="room-card-top-badges">
              <span class="badge ${typeBadgeClass}">${escapeHtml(room.type)}</span>
              <span class="badge badge-success">Available</span>
            </div>
          </div>

          <div class="room-card-body">
            <div class="room-card-header">
              <h3 class="room-number-title">Room ${escapeHtml(room.room_number)}</h3>
              <span class="room-capacity-tag">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                  <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                </svg>
                Up to ${room.capacity} ${room.capacity === 1 ? 'guest' : 'guests'}
              </span>
            </div>

            <p class="room-description">${escapeHtml(room.description || 'Elegantly furnished with plush bedding, private bathroom, and modern guest amenities.')}</p>

            <div class="room-feature-chips">
              <span class="feature-chip">Free Wi-Fi</span>
              <span class="feature-chip">Air Conditioned</span>
              <span class="feature-chip">Work Desk</span>
            </div>

            <div class="room-card-footer">
              <div class="room-price-wrap">
                <span class="room-price-val">${formattedPrice}</span>
                <span class="room-price-unit">per night (excl. tax)</span>
              </div>
              <button type="button" class="btn btn-primary btn-book-room" data-room-id="${room.id}">
                View & Book
              </button>
            </div>
          </div>
        </article>
      `;
    }).join('');

    DOM.roomsGrid.innerHTML = html;

    // Attach click listeners to "View & Book" buttons
    DOM.roomsGrid.querySelectorAll('.btn-book-room').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const roomId = parseInt(this.getAttribute('data-room-id'), 10);
        const room = state.availableRooms.find(r => r.id === roomId);
        if (room) {
          openRoomDetailsModal(room);
        }
      });
    });
  }

  /* ── Room Details Modal & Pricing Breakdown ──────────────── */
  function openRoomDetailsModal(room) {
    state.selectedRoom = room;

    const checkIn = state.checkIn || DOM.searchCheckIn.value;
    const checkOut = state.checkOut || DOM.searchCheckOut.value;
    const nights = calculateNights(checkIn, checkOut);
    const rate = Number(room.price_per_night) || 0;
    const subtotal = Math.round(nights * rate * 100) / 100;
    const tax = Math.round(subtotal * 0.12 * 100) / 100;
    const total = Math.round((subtotal + tax) * 100) / 100;

    state.pricing = {
      nights,
      rate,
      subtotal,
      tax,
      total,
    };

    DOM.roomModalTitle.textContent = `Room ${room.room_number} — ${room.type}`;
    DOM.roomModalBadge.textContent = room.type;
    DOM.roomModalCapacity.textContent = `Capacity: ${room.capacity} guest${room.capacity > 1 ? 's' : ''}`;
    DOM.roomModalDesc.textContent = room.description || 'Enjoy a relaxing stay with personalized service, peaceful garden views, and bespoke furnishings.';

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

    const room = state.selectedRoom;
    const pricing = state.pricing;

    DOM.step1RoomTitle.textContent = `Room ${room.room_number} (${room.type})`;
    DOM.step1DatesSub.textContent = `${formatHumanDate(state.checkIn)} – ${formatHumanDate(state.checkOut)} (${pricing.nights} night${pricing.nights > 1 ? 's' : ''}, ${state.guests} guest${state.guests > 1 ? 's' : ''})`;
    DOM.step1TotalSub.textContent = formatINR(pricing.total);

    // Reset stepper to Step 1
    goToStep(1);
    hideAlert(DOM.step1Alert);
    hideAlert(DOM.step2Alert);

    openModal(DOM.checkoutModal);
    DOM.guestFullName.focus();
  }

  function goToStep(stepNum) {
    // Stepper header classes
    [DOM.stepIndicator1, DOM.stepIndicator2, DOM.stepIndicator3].forEach((el, idx) => {
      el.classList.remove('active', 'completed');
      if (idx + 1 < stepNum) {
        el.classList.add('completed');
      } else if (idx + 1 === stepNum) {
        el.classList.add('active');
      }
    });

    // Step views visibility
    DOM.checkoutStep1.style.display = stepNum === 1 ? 'block' : 'none';
    DOM.checkoutStep2.style.display = stepNum === 2 ? 'block' : 'none';
    DOM.checkoutStep3.style.display = stepNum === 3 ? 'block' : 'none';
  }

  // Handle Step 1 form submission
  DOM.step1Form.addEventListener('submit', function (e) {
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
      showAlert(DOM.step1Alert, 'Please provide a valid email address for booking confirmation.', true);
      DOM.guestEmail.focus();
      return;
    }

    if (!phone || phone.length < 8) {
      showAlert(DOM.step1Alert, 'Please enter a valid contact phone number.', true);
      DOM.guestPhone.focus();
      return;
    }

    if (!idNumber) {
      showAlert(DOM.step1Alert, `Please enter the ${idType} identification number.`, true);
      DOM.guestIdNumber.focus();
      return;
    }

    state.guestDetails = {
      fullName,
      email,
      phone,
      idProof: `${idType}: ${idNumber}`,
    };

    // Populate Step 2
    DOM.step2GuestName.textContent = fullName;
    DOM.step2RoomDates.textContent = `Room ${state.selectedRoom.room_number} • ${formatHumanDate(state.checkIn)} to ${formatHumanDate(state.checkOut)} (${state.pricing.nights} night${state.pricing.nights > 1 ? 's' : ''})`;
    DOM.step2TotalAmount.textContent = formatINR(state.pricing.total);
    DOM.cashAmountNotice.textContent = formatINR(state.pricing.total);
    DOM.confirmPayBtnLabel.textContent = `Confirm & Pay ${formatINR(state.pricing.total)}`;

    goToStep(2);
  });

  DOM.step2BackBtn.addEventListener('click', function () {
    goToStep(1);
  });

  // Handle Payment Method Selection
  document.querySelectorAll('.payment-method-card').forEach(function (card) {
    card.addEventListener('click', function () {
      document.querySelectorAll('.payment-method-card').forEach(c => {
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

      if (method === 'cash') {
        DOM.confirmPayBtnLabel.textContent = 'Confirm Reservation (Pay at Hotel)';
      } else {
        DOM.confirmPayBtnLabel.textContent = `Confirm & Pay ${formatINR(state.pricing.total)}`;
      }
    });
  });

  // Handle Confirm & Pay (Step 2 Submission)
  DOM.confirmPaymentBtn.addEventListener('click', async function () {
    hideAlert(DOM.step2Alert);
    DOM.confirmPaymentBtn.disabled = true;
    const origLabel = DOM.confirmPayBtnLabel.textContent;
    DOM.confirmPayBtnLabel.textContent = 'Processing reservation...';

    try {
      // 1. Create Reservation (POST /api/reservations)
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

      const createRes = await api.post('/api/reservations', resPayload);
      const resData = createRes.data;

      if (!resData || !resData.id) {
        throw new Error('Could not create reservation record.');
      }

      state.currentReservation = resData;

      // 2. Confirm Reservation & Record Payment (POST /api/reservations/<id>/confirm)
      const confirmPayload = {
        method: state.paymentMethod,
        amount: resData.total_amount || state.pricing.total,
      };

      await api.post(`/api/reservations/${resData.id}/confirm`, confirmPayload);

      // 3. Move to Step 3: Confirmation Receipt
      populateConfirmationReceipt(resData, state.paymentMethod);
      goToStep(3);

      if (typeof showToast === 'function') {
        showToast(`Reservation ${resData.booking_code} confirmed!`, false);
      }
    } catch (err) {
      showAlert(DOM.step2Alert, err.message || 'Payment or reservation could not be completed. Please check your details.', true);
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
    DOM.receiptGuestContact.textContent = `${state.guestDetails.email} • ${state.guestDetails.phone}`;
    DOM.receiptRoom.textContent = `Room ${room.room_number} (${room.type})`;
    DOM.receiptDates.textContent = `${formatHumanDate(state.checkIn)} to ${formatHumanDate(state.checkOut)}`;
    DOM.receiptNights.textContent = `${pricing.nights} night${pricing.nights > 1 ? 's' : ''} • ${state.guests} guest${state.guests > 1 ? 's' : ''}`;
    DOM.receiptMethod.textContent = method === 'cash' ? 'Pay at Hotel (Cash / Card)' : method.toUpperCase();
    DOM.receiptTotal.textContent = formatINR(resData.total_amount || pricing.total);
    DOM.receiptPaymentBadge.textContent = method === 'cash' ? 'Confirmed (Pay on arrival)' : 'Paid - Confirmed';
  }

  // Copy booking code button
  DOM.receiptCopyCodeBtn.addEventListener('click', function () {
    const code = DOM.receiptBookingCode.textContent;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).then(function () {
        if (typeof showToast === 'function') showToast('Booking code copied to clipboard!', false);
      });
    }
  });

  // Print receipt
  DOM.receiptPrintBtn.addEventListener('click', function () {
    window.print();
  });

  // Book another stay
  DOM.receiptDoneBtn.addEventListener('click', function () {
    closeModal(DOM.checkoutModal);
    performSearch();
  });

  /* ── Manage / Cancel View Logic ──────────────────────────── */
  DOM.lookupForm.addEventListener('submit', async function (e) {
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

      if (!booking) {
        throw new Error(`No reservation found matching "${code}".`);
      }

      state.lookupReservation = booking;
      renderManageBooking(booking);
    } catch (err) {
      showAlert(DOM.lookupAlert, err.message || `No reservation found for code ${code}. Please verify and retry.`, true);
    }
  });

  function renderManageBooking(b) {
    DOM.bookingDetailsCard.style.display = 'block';

    DOM.detailBookingCode.textContent = b.booking_code;

    // Status Badge
    DOM.detailStatusBadge.className = 'badge';
    if (b.status === 'confirmed') {
      DOM.detailStatusBadge.classList.add('badge-success');
      DOM.detailStatusBadge.textContent = 'Confirmed';
    } else if (b.status === 'pending') {
      DOM.detailStatusBadge.classList.add('badge-warning');
      DOM.detailStatusBadge.textContent = 'Pending Payment';
    } else if (b.status === 'cancelled') {
      DOM.detailStatusBadge.classList.add('badge-danger');
      DOM.detailStatusBadge.textContent = 'Cancelled';
    } else {
      DOM.detailStatusBadge.classList.add('badge-neutral');
      DOM.detailStatusBadge.textContent = b.status || 'Completed';
    }

    DOM.detailRoom.textContent = `Room ${b.room_number || '—'} (${b.room_type || 'Standard'})`;
    DOM.detailGuests.textContent = `${b.guests || 1} Guest${(b.guests || 1) > 1 ? 's' : ''}`;
    DOM.detailCheckIn.textContent = formatHumanDate(b.check_in);
    DOM.detailCheckOut.textContent = formatHumanDate(b.check_out);

    DOM.detailGuestName.textContent = b.customer_name || '—';
    DOM.detailGuestContact.textContent = `${b.customer_email || '—'} • ${b.customer_phone || '—'}`;
    DOM.detailIdProof.textContent = b.id_proof || 'Verified';

    const total = Number(b.total_amount) || 0;
    DOM.detailTotal.textContent = formatINR(total);

    const payments = b.payments || [];
    const paidSum = payments
      .filter(p => p.status === 'paid')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    DOM.detailPaymentStatus.textContent = payments.length > 0
      ? `Recorded: ${formatINR(paidSum)} (${payments[0].method ? payments[0].method.toUpperCase() : 'Card'})`
      : 'No payments recorded';

    // 48-Hour Cancellation Eligibility calculation
    const checkInDate = new Date(b.check_in);
    checkInDate.setHours(12, 0, 0, 0); // 12:00 PM standard check-in time
    const now = new Date();
    const diffHours = (checkInDate - now) / (1000 * 60 * 60);

    let isEligibleFull = false;
    let isEligiblePartial = false;
    let refundAmount = 0;

    if (diffHours > 48) {
      isEligibleFull = true;
      refundAmount = paidSum > 0 ? paidSum : total;
      DOM.cancelEligibilityText.innerHTML = '<span style="color: var(--color-success);">Eligible for 100% Full Refund</span> (> 48 hours prior to check-in)';
      DOM.cancelRefundEst.textContent = `Estimated Refund: ${formatINR(refundAmount)}`;
    } else if (diffHours > 0) {
      isEligiblePartial = true;
      refundAmount = Math.round((paidSum > 0 ? paidSum : total) * 0.5 * 100) / 100;
      DOM.cancelEligibilityText.innerHTML = '<span style="color: var(--color-warning);">Eligible for 50% Partial Refund</span> (within 48 hours of check-in)';
      DOM.cancelRefundEst.textContent = `Estimated Refund: ${formatINR(refundAmount)}`;
    } else {
      DOM.cancelEligibilityText.innerHTML = '<span style="color: var(--color-danger);">Past Check-in Date (Non-refundable)</span>';
      DOM.cancelRefundEst.textContent = 'Estimated Refund: ₹0.00';
    }

    // Cancel Button visibility
    if (b.status === 'confirmed' || b.status === 'pending') {
      DOM.cancelBookingBtn.style.display = 'inline-flex';
      DOM.cancellationNote.textContent = 'You may cancel this reservation before check-in.';
    } else if (b.status === 'cancelled') {
      DOM.cancelBookingBtn.style.display = 'none';
      DOM.cancellationNote.textContent = 'This reservation has already been cancelled.';
      DOM.cancelEligibilityText.innerHTML = '<span style="color: var(--color-danger);">Reservation Already Cancelled</span>';
      DOM.cancelRefundEst.textContent = 'Refund Processed';
    } else {
      DOM.cancelBookingBtn.style.display = 'none';
      DOM.cancellationNote.textContent = 'This reservation has been completed.';
    }
  }

  // Cancel Booking Flow
  DOM.cancelBookingBtn.addEventListener('click', function () {
    const b = state.lookupReservation;
    if (!b) return;

    const checkInDate = new Date(b.check_in);
    checkInDate.setHours(12, 0, 0, 0);
    const now = new Date();
    const diffHours = (checkInDate - now) / (1000 * 60 * 60);

    const total = Number(b.total_amount) || 0;
    const payments = b.payments || [];
    const paidSum = payments
      .filter(p => p.status === 'paid')
      .reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    const baseAmount = paidSum > 0 ? paidSum : total;

    let tierText = '100% Full Refund (>48h before check-in)';
    let refundVal = baseAmount;

    if (diffHours <= 48) {
      tierText = '50% Partial Refund (within 48h of check-in)';
      refundVal = Math.round(baseAmount * 0.5 * 100) / 100;
    }

    DOM.confirmCancelCode.textContent = b.booking_code;
    DOM.confirmCancelCheckIn.textContent = formatHumanDate(b.check_in);
    DOM.confirmCancelPolicyTier.textContent = tierText;
    DOM.confirmCancelPaid.textContent = formatINR(baseAmount);
    DOM.confirmCancelRefund.textContent = formatINR(refundVal);

    openModal(DOM.cancelConfirmModal);
  });

  DOM.executeCancelBtn.addEventListener('click', async function () {
    const b = state.lookupReservation;
    if (!b) return;

    DOM.executeCancelBtn.disabled = true;
    DOM.executeCancelBtn.textContent = 'Processing Cancellation...';

    try {
      const res = await api.post(`/api/reservations/${encodeURIComponent(b.booking_code)}/cancel`);
      const data = res.data;

      closeModal(DOM.cancelConfirmModal);

      if (typeof showToast === 'function') {
        showToast(`Reservation ${b.booking_code} cancelled. Refund: ${formatINR(data.refund_amount)}`, false);
      }

      // Re-fetch updated booking
      const updated = await api.get(`/api/reservations/${encodeURIComponent(b.booking_code)}`);
      state.lookupReservation = updated.data;
      renderManageBooking(updated.data);
    } catch (err) {
      if (typeof showToast === 'function') {
        showToast(err.message || 'Unable to cancel reservation.', true);
      }
    } finally {
      DOM.executeCancelBtn.disabled = false;
      DOM.executeCancelBtn.textContent = 'Yes, Cancel Reservation';
    }
  });

  // Print detail button in Manage view
  DOM.detailPrintBtn.addEventListener('click', function () {
    window.print();
  });

  /* ── Modal Utility Functions ─────────────────────────────── */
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
    document.querySelectorAll('.guest-modal-overlay.active').forEach(closeModal);
  }

  document.querySelectorAll('[data-close-modal]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const overlay = this.closest('.guest-modal-overlay');
      closeModal(overlay);
    });
  });

  // Close modal when clicking backdrop
  document.querySelectorAll('.guest-modal-overlay').forEach(function (overlay) {
    overlay.addEventListener('click', function (e) {
      if (e.target === this) {
        closeModal(this);
      }
    });
  });

  // Close modals on Escape key
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeAllModals();
    }
  });

  DOM.continueToCheckoutBtn.addEventListener('click', startCheckoutFlow);

  /* ── Alert Utility Functions ─────────────────────────────── */
  function showAlert(el, msg, isError = false) {
    if (!el) return;
    el.innerHTML = `
      <div style="background: ${isError ? 'var(--color-danger-bg)' : 'var(--color-success-bg)'}; color: ${isError ? 'var(--color-danger)' : 'var(--color-success)'}; border: 1px solid currentColor; border-radius: var(--radius); padding: var(--space-3) var(--space-4); font-size: var(--text-sm); display: flex; align-items: center; gap: var(--space-2);">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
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

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /* ── Initialization ──────────────────────────────────────── */
  function init() {
    initDates();

    // Tab buttons
    DOM.tabBookBtn.addEventListener('click', () => switchTab('viewBook'));
    DOM.tabManageBtn.addEventListener('click', () => switchTab('viewManage'));

    // Search form submission
    DOM.searchForm.addEventListener('submit', function (e) {
      e.preventDefault();
      performSearch();
    });

    // Reset filters buttons
    DOM.resetFiltersBtn.addEventListener('click', function () {
      initDates();
      DOM.searchType.value = '';
      DOM.searchGuests.value = '2';
      DOM.resetFiltersBtn.style.display = 'none';
      performSearch();
    });

    DOM.emptyStateResetBtn.addEventListener('click', function () {
      initDates();
      DOM.searchType.value = '';
      DOM.searchGuests.value = '2';
      DOM.resetFiltersBtn.style.display = 'none';
      performSearch();
    });

    // Check hash or URL query parameters
    const hash = window.location.hash;
    const urlParams = new URLSearchParams(window.location.search);
    const codeParam = urlParams.get('code');

    if (hash === '#manage' || codeParam) {
      switchTab('viewManage');
      if (codeParam) {
        DOM.lookupCodeInput.value = codeParam;
        DOM.lookupForm.dispatchEvent(new Event('submit'));
      }
    } else {
      // Run initial search
      performSearch();
    }
  }

  // Run on DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
