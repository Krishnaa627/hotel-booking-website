/**
 * guest.js — The Zayra Guest Booking & Self-Service Portal
 */

(function () {
  'use strict';

  const prefersReducedMotion = Boolean(
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
  const isFinePointer = Boolean(
    window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches
  );

  if (!prefersReducedMotion) {
    document.documentElement.classList.add('js-anim-ready');
  }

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
    isInitialSearchDone: false,
    lastGuestsCount: 1,
    lastNightsCount: 1,
    lastRoomsCount: null,
  };

  /* ── DOM Cache ───────────────────────────────────────────── */
  const DOM = {
    headerEl: document.querySelector('.z-header'),
    heroBlueprint: document.querySelector('.z-hero-blueprint'),
    heroSearchCard: document.getElementById('heroSearchCard'),

    tabBookBtn: document.getElementById('tabBookBtn'),
    tabManageBtn: document.getElementById('tabManageBtn'),
    viewBook: document.getElementById('viewBook'),
    viewManage: document.getElementById('viewManage'),

    searchForm: document.getElementById('searchForm'),
    searchCheckIn: document.getElementById('checkInInput'),
    searchCheckOut: document.getElementById('checkOutInput'),
    searchGuests: document.getElementById('searchGuests'),
    searchType: document.getElementById('searchType'),
    searchSubmitBtn: document.getElementById('searchSubmitBtn'),
    searchAlert: document.getElementById('searchAlert'),
    guestCount: document.getElementById('guestCount'),
    guestLabelWord: document.getElementById('guestLabelWord'),
    guestTierSub: document.getElementById('guestTierSub'),
    roomTierTrigger: document.getElementById('roomTierTrigger'),
    roomTierMenu: document.getElementById('roomTierMenu'),
    roomTierSub: document.getElementById('roomTierSub'),
    checkOutWeekday: document.getElementById('checkOutWeekday'),
    nightsCount: document.getElementById('nightsCount'),
    nightsUnit: document.getElementById('nightsUnit'),

    resultsToolbar: document.getElementById('resultsToolbar'),
    resultsCountPill: document.getElementById('resultsCountPill'),
    resultsCountNum: document.getElementById('resultsCountNum'),
    resultsCountUnit: document.getElementById('resultsCountUnit'),
    resultsSummary: document.getElementById('resultsSummary'),
    quickTypeFilters: document.getElementById('quickTypeFilters'),
    resetFiltersBtn: document.getElementById('resetFiltersBtn'),
    roomsGrid: document.getElementById('roomsGrid'),
    emptyRoomsState: document.getElementById('emptyRoomsState'),
    emptyStateTitle: document.getElementById('emptyStateTitle'),
    emptyStateBody: document.getElementById('emptyStateBody'),
    emptySwitchToOneBtn: document.getElementById('emptySwitchToOneBtn'),
    emptyStateResetBtn: document.getElementById('emptyStateResetBtn'),

    advBand: document.getElementById('advBand'),
    advRailFill: document.getElementById('advRailFill'),
    backToTopBtn: document.getElementById('backToTopBtn'),
    bttRingProgress: document.getElementById('bttRingProgress'),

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

  /* ── Unified Motion Engine ───────────────────────────────── */
  const revealObserver = (!prefersReducedMotion && typeof IntersectionObserver !== 'undefined')
    ? new IntersectionObserver((entries, obs) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          markElementRevealed(entry.target);
          obs.unobserve(entry.target);
        });
      }, { threshold: 0.06, rootMargin: '0px 0px -32px 0px' })
    : null;

  function markElementRevealed(el) {
    if (!el) return;
    if (el.classList.contains('z-reveal') && !el.classList.contains('is-revealed')) {
      el.classList.add('is-revealed');
      if (el.classList.contains('sf-category')) {
        setTimeout(() => {
          el.style.setProperty('--sr-delay', '0ms');
        }, 750);
      }
    }
    if (el.classList.contains('sf-direct-item') && window.innerWidth <= 960) {
      el.classList.add('is-ignited');
    }
    if (el.classList.contains('z-photo-pending')) {
      el.classList.add('is-photo-revealed');
      el.classList.remove('z-photo-pending');
    }
  }

  function observeReveal(el) {
    if (!el) return;
    if (prefersReducedMotion || !revealObserver) {
      markElementRevealed(el);
      return;
    }
    revealObserver.observe(el);
  }

  function sweepRevealsInViewport() {
    const vh = window.innerHeight || document.documentElement.clientHeight;
    document.querySelectorAll('.z-reveal:not(.is-revealed), .z-photo-pending').forEach(el => {
      const rect = el.getBoundingClientRect();
      if (rect.top < vh * 0.98 || rect.bottom < 0) {
        markElementRevealed(el);
        if (revealObserver) revealObserver.unobserve(el);
      }
    });
  }

  function rollOdometer(el, nextText, direction = 1) {
    if (!el) return;
    const nextStr = String(nextText);
    const prevStr = el.dataset.odoVal;
    const generation = Number(el.dataset.odoGeneration || 0) + 1;
    el.dataset.odoGeneration = String(generation);

    if (prefersReducedMotion || prevStr === undefined || prevStr === nextStr) {
      el.dataset.odoVal = nextStr;
      const existing = el.querySelector('.z-odo-slot');
      if (existing && el.children.length === 1) {
        existing.textContent = nextStr;
      } else {
        el.innerHTML = `<span class="z-odo-slot">${escapeHtml(nextStr)}</span>`;
      }
      return;
    }

    el.dataset.odoVal = nextStr;
    el.querySelectorAll('.z-odo-exit').forEach(node => node.remove());
    const currentSlot = el.querySelector('.z-odo-slot:not(.z-odo-exit)');
    const enterStart = direction >= 0 ? 'translateY(105%)' : 'translateY(-105%)';
    const exitEnd = direction >= 0 ? 'translateY(-105%)' : 'translateY(105%)';

    const newSlot = document.createElement('span');
    newSlot.className = 'z-odo-slot';
    newSlot.textContent = nextStr;
    newSlot.style.transform = enterStart;
    newSlot.style.opacity = '0';
    el.appendChild(newSlot);

    if (currentSlot) {
      currentSlot.classList.add('z-odo-exit');
      currentSlot.setAttribute('aria-hidden', 'true');
    }

    void el.offsetWidth;
    requestAnimationFrame(() => {
      if (Number(el.dataset.odoGeneration) !== generation) return;
      if (currentSlot) {
        currentSlot.style.transform = exitEnd;
        currentSlot.style.opacity = '0';
        const removeOld = () => {
          if (currentSlot.parentNode === el) currentSlot.remove();
        };
        currentSlot.addEventListener('transitionend', removeOld, { once: true });
        setTimeout(removeOld, 320);
      }
      newSlot.style.transform = 'translateY(0)';
      newSlot.style.opacity = '1';
    });
  }

  function initHeroEntrance() {
    if (!prefersReducedMotion && DOM.heroBlueprint) {
      const paths = Array.from(DOM.heroBlueprint.querySelectorAll('.z-draw-path'));
      paths.forEach(p => {
        if (typeof p.getTotalLength !== 'function') return;
        const len = Math.ceil(p.getTotalLength());
        p.style.strokeDasharray = String(len);
        p.style.strokeDashoffset = String(len);
      });
      DOM.heroBlueprint.getBoundingClientRect();
      paths.forEach((p, idx) => {
        if (typeof p.getTotalLength !== 'function') return;
        p.style.transition = `stroke-dashoffset 1.05s var(--ease-editorial) ${idx * 60}ms`;
        p.style.strokeDashoffset = '0';
      });
    }

    if (!prefersReducedMotion && DOM.heroSearchCard) {
      DOM.heroSearchCard.classList.add('z-search-entrance');
      const clearEntrance = () => {
        if (!DOM.heroSearchCard) return;
        DOM.heroSearchCard.classList.remove('z-search-entrance');
        DOM.heroSearchCard.style.removeProperty('transform');
        DOM.heroSearchCard.style.removeProperty('opacity');
        DOM.heroSearchCard.style.willChange = 'auto';
      };
      DOM.heroSearchCard.addEventListener('animationend', event => {
        if (event.target === DOM.heroSearchCard) clearEntrance();
      }, { once: true });
      setTimeout(clearEntrance, 1000);
    }
  }

  function initMagneticSearchBtn() {
    const btn = DOM.searchSubmitBtn;
    if (!btn || !isFinePointer || prefersReducedMotion) return;
    const inner = btn.querySelector('.z-mag-inner');

    btn.addEventListener('mousemove', e => {
      if (btn.disabled) return;
      const rect = btn.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = Math.max(-1, Math.min(1, (e.clientX - cx) / (rect.width / 2)));
      const dy = Math.max(-1, Math.min(1, (e.clientY - cy) / (rect.height / 2)));
      btn.style.transition = 'transform 0.12s linear';
      btn.style.transform = `translate3d(${(dx * 5).toFixed(2)}px, ${(dy * 4).toFixed(2)}px, 0)`;
      if (inner) {
        inner.style.transition = 'transform 0.12s linear';
        inner.style.transform = `translate3d(${(dx * 2).toFixed(2)}px, ${(dy * 1.5).toFixed(2)}px, 0)`;
      }
    });

    const resetMag = () => {
      btn.style.transition = 'transform 0.42s var(--ease-spring)';
      btn.style.transform = 'translate3d(0, 0, 0)';
      if (inner) {
        inner.style.transition = 'transform 0.42s var(--ease-spring)';
        inner.style.transform = 'translate3d(0, 0, 0)';
      }
    };

    btn.addEventListener('mouseleave', resetMag);
    btn.addEventListener('blur', resetMag);
  }

  function initSuiteLamplight() {
    const panels = document.querySelectorAll('.sf-category');
    if (!panels.length || !isFinePointer || prefersReducedMotion) return;
    panels.forEach(panel => {
      panel.addEventListener('mousemove', e => {
        const rect = panel.getBoundingClientRect();
        panel.style.setProperty('--spot-x', `${(e.clientX - rect.left).toFixed(1)}px`);
        panel.style.setProperty('--spot-y', `${(e.clientY - rect.top).toFixed(1)}px`);
      });
    });
  }

  function updateScrollMotion() {
    const scrollY = window.scrollY || window.pageYOffset || 0;

    if (DOM.headerEl) {
      DOM.headerEl.classList.toggle('is-scrolled', scrollY > 36);
    }

    if (DOM.backToTopBtn && DOM.bttRingProgress) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, scrollY / maxScroll));
      DOM.bttRingProgress.style.strokeDashoffset = (131.95 * (1 - pct)).toFixed(2);
      DOM.backToTopBtn.classList.toggle('is-visible', scrollY > 380);
    }

    if (DOM.heroBlueprint && window.innerWidth > 960 && !prefersReducedMotion) {
      const heroRect = DOM.heroBlueprint.parentElement
        ? DOM.heroBlueprint.parentElement.getBoundingClientRect()
        : null;
      if (heroRect && heroRect.bottom > 0) {
        const shift = Math.max(-12, Math.min(12, scrollY * 0.045));
        DOM.heroBlueprint.style.transform = `translate3d(0, ${shift.toFixed(2)}px, 0)`;
      }
    } else if (DOM.heroBlueprint) {
      DOM.heroBlueprint.style.transform = '';
    }

    if (DOM.advBand && DOM.advRailFill) {
      const items = DOM.advBand.querySelectorAll('.sf-direct-item');
      const nodes = DOM.advBand.querySelectorAll('.z-adv-rail-node');
      if (prefersReducedMotion) {
        DOM.advRailFill.style.transform = 'scaleX(1)';
        items.forEach(item => item.classList.add('is-ignited'));
        nodes.forEach(node => node.classList.add('is-ignited'));
      } else if (window.innerWidth > 960) {
        const rect = DOM.advBand.getBoundingClientRect();
        const vh = window.innerHeight;
        const rawP = (vh * 0.86 - rect.top) / (vh * 0.56 + rect.height * 0.35);
        const p = Math.min(1, Math.max(0, rawP));
        DOM.advRailFill.style.transform = `scaleX(${p.toFixed(4)})`;
        const thresholds = [0.12, 0.36, 0.60, 0.84];
        items.forEach((item, i) => {
          const on = p >= thresholds[i];
          item.classList.toggle('is-ignited', on);
          if (nodes[i]) nodes[i].classList.toggle('is-ignited', on);
        });
      }
    }
  }

  function initMotionSubsystem() {
    initHeroEntrance();
    initMagneticSearchBtn();
    initSuiteLamplight();

    document.querySelectorAll('.z-reveal').forEach(observeReveal);
    if (DOM.advBand && window.innerWidth <= 960) {
      DOM.advBand.querySelectorAll('.sf-direct-item').forEach(observeReveal);
    }

    if (DOM.backToTopBtn) {
      DOM.backToTopBtn.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      });
    }

    let scrollTicking = false;
    let sweepTimer = null;
    window.addEventListener('scroll', () => {
      if (!scrollTicking) {
        scrollTicking = true;
        requestAnimationFrame(() => {
          updateScrollMotion();
          scrollTicking = false;
        });
      }
      clearTimeout(sweepTimer);
      sweepTimer = setTimeout(sweepRevealsInViewport, 150);
    }, { passive: true });

    window.addEventListener('resize', () => {
      updateScrollMotion();
      if (DOM.advBand && window.innerWidth <= 960) {
        DOM.advBand.querySelectorAll('.sf-direct-item').forEach(observeReveal);
      }
      sweepRevealsInViewport();
    }, { passive: true });

    updateScrollMotion();
    requestAnimationFrame(() => {
      sweepRevealsInViewport();
      updateScrollMotion();
    });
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
      if (selectedIn) {
        const nextDay = new Date(`${selectedIn}T00:00:00`);
        nextDay.setDate(nextDay.getDate() + 1);
        const nextDayStr = formatDateIso(nextDay);
        DOM.searchCheckOut.min = nextDayStr;
        if (DOM.searchCheckOut.value <= selectedIn) {
          DOM.searchCheckOut.value = nextDayStr;
        }
      }
      updateDateHints();
    });

    DOM.searchCheckOut.addEventListener('change', () => {
      updateDateHints();
    });

    document.querySelectorAll('[data-date-step]').forEach(button => {
      button.addEventListener('click', () => {
        const input = document.getElementById(button.dataset.dateStep);
        if (!input.value) return;
        const date = new Date(`${input.value}T00:00:00`);
        date.setDate(date.getDate() + Number(button.dataset.direction));
        const next = formatDateIso(date);
        if ((input.min && next < input.min) || (input.max && next > input.max)) return;
        input.value = next;
        input.dispatchEvent(new Event('change', { bubbles: true }));
        document.getElementById('dateStepStatus').textContent =
          `Check-in ${formatHumanDate(DOM.searchCheckIn.value)}; check-out ${formatHumanDate(DOM.searchCheckOut.value)}.`;
      });
    });

    document.querySelectorAll('[data-open-picker]').forEach(button => {
      button.addEventListener('click', () => {
        const input = document.getElementById(button.dataset.openPicker);
        if (!input) return;
        if (typeof input.showPicker === 'function') {
          input.showPicker();
          return;
        }
        input.focus();
        input.click();
      });
    });

    DOM.searchType.addEventListener('change', () => {
      syncRoomTier(DOM.searchType.value);
      state.roomType = DOM.searchType.value;
      syncQuickFilterPills(DOM.searchType.value);
    });
  }

  function updateDateHints() {
    const weekday = value => value ? new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'long' }) : '';
    [
      [DOM.searchCheckIn, 'checkInDay', 'checkInMonthYr', 'checkInWeekday'],
      [DOM.searchCheckOut, 'checkOutDay', 'checkOutMonthYr', 'checkOutWeekday'],
    ].forEach(([input, numberId, monthId, weekdayId]) => {
      const number = document.getElementById(numberId);
      const month = document.getElementById(monthId);
      const previous = number.dataset.dateValue;
      const value = input.value;
      rollOdometer(number, value ? value.slice(-2) : '--', previous && value < previous ? -1 : 1);
      number.dataset.dateValue = value;
      month.textContent = value
        ? new Date(`${value}T00:00:00`).toLocaleDateString('en-IN', { month: 'short', year: '2-digit' }).replace(' ', " '")
        : '---';
      document.getElementById(weekdayId).textContent = weekday(value);
      document.querySelectorAll(`[data-date-step="${input.id}"]`).forEach(button => {
        button.disabled = !value || (button.dataset.direction === '-1'
          ? Boolean(input.min && value <= input.min)
          : value >= (input.max || '9999-12-31'));
      });
    });
    const nights = calculateNights(DOM.searchCheckIn.value, DOM.searchCheckOut.value);
    if (DOM.checkOutWeekday && DOM.nightsCount && DOM.nightsUnit) {
      const dir = nights < state.lastNightsCount ? -1 : 1;
      rollOdometer(DOM.nightsCount, nights, dir);
      DOM.nightsUnit.textContent = nights === 1 ? 'Night' : 'Nights';
      state.lastNightsCount = nights;
    }
  }

  function syncQuickFilterPills(selectedType) {
    if (!DOM.quickTypeFilters) return;
    DOM.quickTypeFilters.querySelectorAll('.z-filter-pill').forEach(pill => {
      pill.classList.toggle('active', (pill.dataset.type || '') === (selectedType || ''));
    });
  }

  const tierDetails = {
    '': { label: 'All Suites & Rooms', sub: 'The Zayra · Main Wing' },
    Single: { label: 'Single', sub: 'Solo Executive · 1 Guest' },
    Double: { label: 'Double', sub: 'Classic Comfort · Up to 2' },
    Deluxe: { label: 'Deluxe', sub: 'Panoramic View · Up to 2' },
    Suite: { label: 'Suite', sub: 'Royal Sanctuary · Up to 4' },
  };

  function syncRoomTier(selectedType) {
    const type = Object.prototype.hasOwnProperty.call(tierDetails, selectedType) ? selectedType : '';
    const detail = tierDetails[type];
    DOM.searchType.value = type;
    state.roomType = type;
    const value = DOM.roomTierTrigger && DOM.roomTierTrigger.querySelector('.z-sb-tier-val');
    if (value) value.textContent = detail.label;
    if (DOM.roomTierSub) DOM.roomTierSub.textContent = detail.sub;
    document.querySelectorAll('[data-tier]').forEach(option => {
      const active = option.dataset.tier === type;
      option.classList.toggle('is-selected', active);
      option.setAttribute('aria-selected', String(active));
    });
    syncQuickFilterPills(type);
  }

  function selectRoomType(type, renderRooms = true) {
    syncRoomTier(type);
    if (renderRooms) applyRoomFilters('filter');
  }

  function closeTierMenu() {
    if (!DOM.roomTierMenu || !DOM.roomTierTrigger) return;
    DOM.roomTierMenu.hidden = true;
    DOM.roomTierTrigger.setAttribute('aria-expanded', 'false');
  }

  /* ── Tab Navigation ──────────────────────────────────────── */
  function switchTab(targetViewId, updateHash = true) {
    const isBook = targetViewId === 'viewBook';
    DOM.tabBookBtn.classList.toggle('active', isBook);
    DOM.tabManageBtn.classList.toggle('active', !isBook);
    DOM.viewBook.classList.toggle('active', isBook);
    DOM.viewManage.classList.toggle('active', !isBook);

    const enteringView = isBook ? DOM.viewBook : DOM.viewManage;
    if (enteringView && !prefersReducedMotion) {
      enteringView.classList.remove('is-view-entering');
      void enteringView.offsetWidth;
      enteringView.classList.add('is-view-entering');
    }

    if (isBook) {
      if (updateHash) window.location.hash = 'book';
      requestAnimationFrame(() => {
        sweepRevealsInViewport();
        updateScrollMotion();
      });
    } else {
      if (updateHash) window.location.hash = 'manage';
      DOM.lookupCodeInput.focus();
    }
  }

  function updateResultsCountBadge(count, isUnavailable = false) {
    if (!DOM.resultsCountPill) return;
    if (isUnavailable) {
      DOM.resultsCountPill.textContent = 'Unavailable';
      DOM.resultsCountNum = null;
      DOM.resultsCountUnit = null;
      return;
    }
    if (!DOM.resultsCountNum || !DOM.resultsCountUnit) {
      DOM.resultsCountPill.innerHTML = `<span id="resultsCountNum" class="z-odo-viewport"><span class="z-odo-slot">${escapeHtml(String(count))}</span></span> <span id="resultsCountUnit">${count === 1 ? 'room' : 'rooms'}</span>`;
      DOM.resultsCountNum = document.getElementById('resultsCountNum');
      DOM.resultsCountUnit = document.getElementById('resultsCountUnit');
      DOM.resultsCountNum.dataset.odoVal = String(count);
      state.lastRoomsCount = count;
      return;
    }
    const dir = state.lastRoomsCount !== null && count < state.lastRoomsCount ? -1 : 1;
    rollOdometer(DOM.resultsCountNum, count, dir);
    DOM.resultsCountUnit.textContent = count === 1 ? 'room' : 'rooms';
    state.lastRoomsCount = count;
  }

  function renderRoomSkeletons(count = 3) {
    if (!DOM.roomsGrid) return;
    const cards = [];
    for (let i = 0; i < count; i++) {
      cards.push(`
        <article class="z-room-skel-card" aria-hidden="true">
          <div class="z-skel-bar z-room-skel-media"></div>
          <div class="z-room-skel-body">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;">
              <div class="z-skel-bar" style="width:44%;height:20px;"></div>
              <div class="z-skel-bar" style="width:24%;height:22px;"></div>
            </div>
            <div class="z-skel-bar" style="width:92%;height:13px;"></div>
            <div class="z-skel-bar" style="width:68%;height:13px;"></div>
            <div class="z-room-skel-pills">
              <div class="z-skel-bar" style="width:64px;height:22px;"></div>
              <div class="z-skel-bar" style="width:44px;height:22px;"></div>
              <div class="z-skel-bar" style="width:68px;height:22px;"></div>
            </div>
            <div class="z-room-skel-foot">
              <div class="z-skel-bar" style="width:36%;height:24px;"></div>
              <div class="z-skel-bar" style="width:32%;height:34px;"></div>
            </div>
          </div>
        </article>
      `);
    }
    DOM.emptyRoomsState.style.display = 'none';
    DOM.roomsGrid.style.display = 'grid';
    DOM.roomsGrid.innerHTML = cards.join('');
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
    renderRoomSkeletons(3);
    if (!state.isInitialSearchDone) {
      document.querySelectorAll('[data-category-info]').forEach(el => {
        el.innerHTML = '<span class="z-skel-bar z-skel-bar--dark z-suite-skel"></span>';
      });
    }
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
      state.isInitialSearchDone = true;

      const nights = calculateNights(checkIn, checkOut);
      const guestsNum = parseInt(guests, 10) || 1;
      DOM.resultsSummary.textContent = `${formatHumanDate(checkIn)} – ${formatHumanDate(checkOut)} · ${nights} night${nights > 1 ? 's' : ''} · ${guestsNum} guest${guestsNum > 1 ? 's' : ''}`;
      updateCategories(rooms);
      applyRoomFilters('search');
    } catch (err) {
      if (sequence !== state.searchSequence) return;
      state.isInitialSearchDone = true;
      showAlert(DOM.searchAlert, err.message || 'Unable to check room availability.', true);
      state.availableRooms = [];
      updateResultsCountBadge(0, true);
      DOM.resultsSummary.textContent = 'Availability could not be loaded';
      document.querySelectorAll('[data-category-info]').forEach(el => { el.textContent = 'Availability unavailable'; });
      renderRoomsGrid([], 'search');
      DOM.emptyRoomsState.style.display = 'none';
    } finally {
      if (sequence === state.searchSequence) DOM.searchSubmitBtn.disabled = false;
    }
  }

  function updateCategories(rooms) {
    const rates = [];
    ['Single', 'Double', 'Deluxe', 'Suite'].forEach(type => {
      const matches = rooms.filter(room => room.type === type);
      const min = matches.length ? Math.min(...matches.map(room => Number(room.price_per_night))) : null;
      const formattedMin = min !== null ? formatWholeRupee(min) : null;
      const label = matches.length ? `From ${formattedMin} / night · ${matches.length} available` : 'No rooms available for this search';
      const categoryInfo = document.querySelector(`[data-category-info="${type}"]`);
      if (categoryInfo) categoryInfo.textContent = label;
      const tierRate = document.querySelector(`[data-tier-rate="${type}"]`);
      if (tierRate) tierRate.textContent = formattedMin ? `From ${formattedMin}` : 'Unavailable';
      const option = DOM.searchType.querySelector(`option[value="${type}"]`);
      option.textContent = matches.length ? `${type} · from ${formattedMin}` : type;
      if (min !== null) rates.push(min);
    });
    const allRate = document.querySelector('[data-tier-rate=""]');
    if (allRate) allRate.textContent = rates.length ? `From ${formatWholeRupee(Math.min(...rates))}` : 'Unavailable';
  }

  function applyRoomFilters(renderMode = 'filter') {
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
    updateResultsCountBadge(rooms.length, false);
    renderRoomsGrid(rooms, renderMode);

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

  function renderRoomsGrid(rooms, mode = 'search') {
    if (!rooms || rooms.length === 0) {
      DOM.roomsGrid.innerHTML = '';
      return;
    }

    const isFilterMode = mode === 'filter';

    const html = rooms.map((room, idx) => {
      const price = Number(room.price_per_night) || 0;
      const formattedPrice = '₹' + price.toLocaleString('en-IN');
      const curtainDelay = prefersReducedMotion
        ? 0
        : (isFilterMode ? Math.min(idx * 45, 135) : Math.min(idx * 70, 210));
      const cardClasses = [
        'z-room-card',
        prefersReducedMotion ? 'is-photo-revealed' : 'z-photo-pending',
        (!prefersReducedMotion && isFilterMode) ? 'z-filter-rise' : '',
      ].filter(Boolean).join(' ');

      return `
        <article class="${cardClasses}" data-room-id="${room.id}" style="--curtain-delay: ${curtainDelay}ms;">
          <div class="z-room-media">
            ${room.image_url
              ? `<img src="${escapeHtml(room.image_url)}" alt="Room ${escapeHtml(room.room_number)}" loading="lazy" /><span class="z-photo-curtain" aria-hidden="true"></span>`
              : fallbackMediaMarkup(room.room_number)}
            <span class="z-draft-corners" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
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
          const curtain = media.querySelector('.z-photo-curtain');
          if (curtain) curtain.remove();
          media.insertAdjacentHTML('afterbegin', fallbackMediaMarkup(room ? room.room_number : ''));
        }
      });
    });

    const renderedCards = Array.from(DOM.roomsGrid.querySelectorAll('.z-room-card'));
    if (!prefersReducedMotion) {
      if (isFilterMode) {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            renderedCards.forEach(markElementRevealed);
          });
        });
      } else {
        renderedCards.forEach(observeReveal);
        requestAnimationFrame(() => sweepRevealsInViewport());
      }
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
  const voucherStampTimers = new WeakMap();
  const copyBtnTimers = new WeakMap();
  const COPY_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg><span>Copy</span>';
  const COPIED_ICON_SVG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg><span>Copied</span>';

  function init() {
    if (DOM.nightsCount) DOM.nightsCount.dataset.odoVal = '1';
    if (DOM.guestCount) DOM.guestCount.dataset.odoVal = '1';
    if (DOM.resultsCountNum) DOM.resultsCountNum.dataset.odoVal = '0';

    initDates();
    syncRoomTier('');

    const setGuests = count => {
      const normalized = Math.max(1, Math.min(4, Number(count) || 1));
      const val = String(normalized);
      const dir = normalized < state.lastGuestsCount ? -1 : 1;
      DOM.searchGuests.value = val;
      state.guests = normalized;
      if (DOM.guestCount) {
        rollOdometer(DOM.guestCount, val, dir);
      }
      if (DOM.guestLabelWord) DOM.guestLabelWord.textContent = normalized === 1 ? 'Guest' : 'Guests';
      if (DOM.guestTierSub) {
        DOM.guestTierSub.textContent = normalized === 1
          ? '1 Room · Solo'
          : normalized === 2
            ? '1 Room · Leisure'
            : '1 Room · Family';
      }
      state.lastGuestsCount = normalized;
      document.getElementById('guestDecBtn').disabled = normalized === 1;
      document.getElementById('guestIncBtn').disabled = normalized === 4;
      document.getElementById('dateStepStatus').textContent =
        `${normalized} guest${normalized === 1 ? '' : 's'}, 1 room.`;
    };
    document.getElementById('guestDecBtn').addEventListener('click', () => setGuests(Number(DOM.searchGuests.value) - 1));
    document.getElementById('guestIncBtn').addEventListener('click', () => setGuests(Number(DOM.searchGuests.value) + 1));
    setGuests(1);

    if (DOM.roomTierTrigger && DOM.roomTierMenu) {
      DOM.roomTierTrigger.addEventListener('click', () => {
        const opening = DOM.roomTierMenu.hidden;
        DOM.roomTierMenu.hidden = !opening;
        DOM.roomTierTrigger.setAttribute('aria-expanded', String(opening));
        if (opening) {
          const selected = DOM.roomTierMenu.querySelector('.is-selected') || DOM.roomTierMenu.querySelector('[data-tier]');
          if (selected) requestAnimationFrame(() => selected.focus());
        }
      });
      DOM.roomTierMenu.querySelectorAll('[data-tier]').forEach(option => {
        option.addEventListener('click', () => {
          selectRoomType(option.dataset.tier);
          closeTierMenu();
          DOM.roomTierTrigger.focus();
        });
      });
      DOM.roomTierMenu.addEventListener('keydown', event => {
        if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp' && event.key !== 'Home' && event.key !== 'End') return;
        event.preventDefault();
        const options = Array.from(DOM.roomTierMenu.querySelectorAll('[data-tier]'));
        const current = Math.max(0, options.indexOf(document.activeElement));
        const next = event.key === 'Home'
          ? 0
          : event.key === 'End'
            ? options.length - 1
            : (current + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length;
        options[next].focus();
      });
      document.addEventListener('click', event => {
        if (!event.target.closest('.z-sb-tier-cell')) closeTierMenu();
      });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && !DOM.roomTierMenu.hidden) {
          closeTierMenu();
          DOM.roomTierTrigger.focus();
        }
      });
    }

    document.querySelectorAll('[data-book-section]').forEach(link => link.addEventListener('click', () => {
      switchTab('viewBook', false);
      requestAnimationFrame(sweepRevealsInViewport);
    }));
    window.addEventListener('hashchange', () => {
      if (location.hash === '#manage') switchTab('viewManage', false);
      else if (location.hash === '#book' || location.hash.startsWith('#section-')) switchTab('viewBook', false);
      requestAnimationFrame(sweepRevealsInViewport);
    });
    document.querySelectorAll('[data-offer-filter]').forEach(btn => btn.addEventListener('click', () => {
      document.querySelectorAll('[data-offer-filter]').forEach(item => {
        item.classList.toggle('active', item === btn);
        item.setAttribute('aria-pressed', String(item === btn));
      });
      document.querySelectorAll('[data-offer]').forEach(card => { card.hidden = btn.dataset.offerFilter !== 'all' && card.dataset.offer !== btn.dataset.offerFilter; });
    }));
    document.querySelectorAll('[data-copy-code]').forEach(btn => btn.addEventListener('click', async () => {
      const ticket = btn.closest('.sf-ticket');
      const stub = btn.closest('.sf-ticket-bottom');
      const stamp = stub ? stub.querySelector('.z-voucher-stamp') : null;

      try {
        await navigator.clipboard.writeText(btn.dataset.copyCode);
        showToast('Offer code copied. Contact the desk to confirm any offer.', 'info');
      } catch (err) {
        showToast('Offer code ready to apply. Contact the desk to confirm any offer.', 'info');
      }

      if (stub && !prefersReducedMotion) {
        stub.classList.remove('is-nudging');
        void stub.offsetWidth;
        stub.classList.add('is-nudging');
      }

      if (ticket && stamp) {
        stamp.classList.add('is-stamped');
        const prevTimer = voucherStampTimers.get(ticket);
        if (prevTimer) clearTimeout(prevTimer);
        voucherStampTimers.set(ticket, setTimeout(() => {
          stamp.classList.remove('is-stamped');
          voucherStampTimers.delete(ticket);
        }, 2200));
      }

      btn.classList.add('is-copied');
      btn.innerHTML = COPIED_ICON_SVG;
      const prevBtnTimer = copyBtnTimers.get(btn);
      if (prevBtnTimer) clearTimeout(prevBtnTimer);
      copyBtnTimers.set(btn, setTimeout(() => {
        btn.classList.remove('is-copied');
        btn.innerHTML = COPY_ICON_SVG;
        copyBtnTimers.delete(btn);
      }, 2200));
    }));
    document.querySelectorAll('[data-category]').forEach(btn => btn.addEventListener('click', () => {
      selectRoomType(btn.dataset.category);
      DOM.resultsToolbar.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
      requestAnimationFrame(sweepRevealsInViewport);
    }));
    document.getElementById('priceFilter').addEventListener('change', e => { state.priceFilter = e.target.value; applyRoomFilters('filter'); });
    document.getElementById('sortRooms').addEventListener('change', e => { state.sort = e.target.value; applyRoomFilters('filter'); });

    DOM.tabBookBtn.addEventListener('click', () => switchTab('viewBook'));
    DOM.tabManageBtn.addEventListener('click', () => switchTab('viewManage'));

    DOM.searchForm.addEventListener('submit', e => {
      e.preventDefault();
      performSearch().then(() => {
        DOM.resultsToolbar.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        requestAnimationFrame(sweepRevealsInViewport);
      });
    });

    if (DOM.quickTypeFilters) {
      DOM.quickTypeFilters.querySelectorAll('.z-filter-pill').forEach(pill => {
        pill.addEventListener('click', function () {
          const type = this.dataset.type || '';
          selectRoomType(type);
        });
      });
    }

    const resetAll = () => {
      syncRoomTier('');
      state.priceFilter = '';
      state.sort = 'recommended';
      document.getElementById('priceFilter').value = '';
      document.getElementById('sortRooms').value = 'recommended';
      applyRoomFilters('filter');
    };

    DOM.resetFiltersBtn.addEventListener('click', resetAll);
    DOM.emptyStateResetBtn.addEventListener('click', resetAll);
    if (DOM.emptySwitchToOneBtn) {
      DOM.emptySwitchToOneBtn.addEventListener('click', () => {
        setGuests(1);
        syncRoomTier('Single');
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

    initMotionSubsystem();
    performSearch();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
