/* ============================================================================
   SeatPulse — Main Interaction Controller (assets/js/main.js)
   Keeps all existing features intact while adding:
     - ₹ (en-IN) currency formatting via Intl.NumberFormat
     - Whole-card click/keyboard opening details modal + secondary Book button
     - Spotlight & modal tier handoff into the booking form
     - Real 3-step booking flow preserving entered data when going Back
     - Ticket stub order summary with "Pick an event to see your total" state
     - Unified Tab focus trap, Escape close, and focus return for every overlay
     - Active header link highlight matching the section currently in view
   ============================================================================ */

(() => {
  'use strict';

  const validator = window.SeatPulseValidation;
  if (!validator) {
    console.error('SeatPulseValidation module must load before main.js.');
    return;
  }

  // --------------------------------------------------------------------------
  // Currency Formatter (Indian Rupees, en-IN grouping)
  // --------------------------------------------------------------------------
  const inrFormatter = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  });

  function formatINR(amount) {
    return inrFormatter.format(Math.round(Number(amount) || 0));
  }

  // --------------------------------------------------------------------------
  // DOM References
  // --------------------------------------------------------------------------
  const eventGrid = document.querySelector('[data-hook="event-grid"]');
  const eventCards = Array.from(document.querySelectorAll('.event-card[data-event-id]'));
  const resultCount = document.querySelector('[data-hook="result-count"]');
  const emptyState = document.querySelector('[data-hook="empty-state"]');

  // Filters, Sort, Search
  const categoryTabs = Array.from(document.querySelectorAll('[data-hook="category-tabs"] .category-tab'));
  const dateSelect = document.querySelector('[data-hook="filter-date"]');
  const priceSelect = document.querySelector('[data-hook="filter-price"]');
  const sortSelect = document.querySelector('[data-hook="sort-events"]');
  const searchForm = document.querySelector('[data-hook="site-search"]');
  const searchInput = document.querySelector('[data-hook="search-input"]');
  const resetButtons = Array.from(document.querySelectorAll('[data-hook="reset-filters"], [data-hook="reset-filters-inline"]'));
  const footerFilterLinks = Array.from(document.querySelectorAll('[data-footer-filter]'));

  // Header Navigation & Profile Drawer
  const navToggle = document.querySelector('[data-hook="mobile-menu-trigger"]');
  const navMenu = document.querySelector('[data-hook="nav-menu"]');
  const navLinks = Array.from(document.querySelectorAll('.site-nav .nav-link'));
  const profileToggle = document.getElementById('profile-toggle');
  const profileDrawer = document.getElementById('profile-drawer');
  const profileBackdrop = document.getElementById('profile-backdrop');
  const profileCloseBtn = document.querySelector('[data-hook="close-profile-drawer"]');
  const drawerNavLinks = Array.from(document.querySelectorAll('#profile-drawer [data-drawer-nav]'));

  // Hero Featured Event
  const heroBookBtn = document.querySelector('[data-hook="hero-book-btn"]');
  const heroDetailsBtn = document.querySelector('[data-hook="hero-details-btn"]');

  // Spotlight & Modals
  const spotlightTierButtons = Array.from(document.querySelectorAll('[data-spotlight-tier]'));
  const spotlightOpenModalBtn = document.querySelector('[data-hook="spotlight-open-modal"]');
  const spotlightBookBtn = document.querySelector('[data-hook="spotlight-book-btn"]');

  const detailsModal = document.getElementById('event-details-modal');
  const detailsCloseBtns = Array.from(document.querySelectorAll('[data-hook="close-modal"]'));
  const modalTierButtons = Array.from(document.querySelectorAll('[data-modal-tier]'));
  const modalBookBtn = document.querySelector('[data-hook="modal-book-btn"]');

  const infoModal = document.getElementById('info-notice-modal');
  const infoCloseBtns = Array.from(document.querySelectorAll('[data-hook="close-info-modal"]'));
  const demoLinks = Array.from(document.querySelectorAll('[data-demo-link]'));

  // 3-Step Booking Form
  const bookingForm = document.getElementById('booking-form');
  const stepIndicators = Array.from(document.querySelectorAll('[data-hook="booking-steps"] li'));
  const stepPane1 = document.getElementById('booking-step-1');
  const stepPane2 = document.getElementById('booking-step-2');
  const confirmationPane = document.getElementById('booking-confirmation');
  const step1NextBtn = document.querySelector('[data-hook="step1-next"]');
  const step2BackBtn = document.querySelector('[data-hook="step2-back"]');
  const bookAnotherBtn = document.querySelector('[data-hook="book-another"]');

  const eventSelect = document.getElementById('booking-event');
  const tierSelect = document.getElementById('booking-tier');
  const qtyInput = document.getElementById('booking-qty');
  const qtyDecBtn = document.querySelector('[data-hook="qty-decrement"]');
  const qtyIncBtn = document.querySelector('[data-hook="qty-increment"]');
  const nameInput = document.getElementById('booking-name');
  const emailInput = document.getElementById('booking-email');

  const errorEls = {
    eventId: document.getElementById('error-event'),
    quantity: document.getElementById('error-qty'),
    fullName: document.getElementById('error-name'),
    email: document.getElementById('error-email')
  };

  // Ticket Stub Summary
  const ticketStub = document.querySelector('[data-hook="ticket-stub"]');
  const newsletterForm = document.querySelector('[data-hook="newsletter-form"]');
  const toastEl = document.querySelector('[data-hook="ui-toast"]');

  // --------------------------------------------------------------------------
  // Constants & State
  // --------------------------------------------------------------------------
  const SERVICE_FEE_RATE = 0.08;
  const HERO_EVENT_ID = 'con-01';
  const CATEGORY_COLORS = {
    movies: '#A78BFA',
    concerts: '#F472B6',
    sports: '#34D399'
  };

  const originalOrder = eventCards.slice();
  const cardById = new Map(eventCards.map((card) => [card.dataset.eventId, card]));

  const state = {
    category: 'all',
    dateBucket: 'any',
    priceRange: 'any',
    query: '',
    sort: 'featured',
    spotlightCard: cardById.get(HERO_EVENT_ID) || eventCards[0],
    spotlightTier: 'Standard',
    modalTier: 'Standard',
    selectedEventId: '',
    selectedTier: 'Standard',
    bookingStep: 1,
    lastFocus: null,
    touched: new Set()
  };

  let eventsDataset = [];
  let uniqueVenueCount = 0;
  let toastTimer = null;

  // --------------------------------------------------------------------------
  // Helpers
  // --------------------------------------------------------------------------
  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
    }, 3400);
  }

  function readCardData(card) {
    const rawCat = card.dataset.eventCategory || 'movies';
    const categoryLabel =
      rawCat === 'movies' ? 'Movie' : rawCat === 'concerts' ? 'Concert' : 'Sports';

    return {
      id: card.dataset.eventId,
      category: rawCat,
      categoryLabel,
      title: card.dataset.eventTitle || '',
      date: card.dataset.eventDate || '',
      time: card.dataset.eventTime || '',
      venue: card.dataset.eventVenue || '',
      address: card.dataset.eventAddress || '',
      duration: card.dataset.eventDuration || '',
      rating: card.dataset.eventRating || '',
      availability: card.dataset.eventAvailability || 'Seats Open',
      summary: card.dataset.eventSummary || '',
      image: (card.dataset.eventImage || '').trim(),
      prices: {
        Standard: Number(card.dataset.priceStandard || 0),
        Premium: Number(card.dataset.pricePremium || 0),
        'VIP Pass': Number(card.dataset.priceVip || 0)
      }
    };
  }

  function makeStatusIcon(statusText) {
    const span = document.createElement('span');
    span.className = 'status-icon';
    span.setAttribute('aria-hidden', 'true');
    const lower = (statusText || '').toLowerCase();
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('fill', 'currentColor');

    if (lower.includes('vip')) {
      svg.setAttribute('viewBox', '0 0 16 16');
      svg.setAttribute('width', '12');
      svg.setAttribute('height', '12');
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      path.setAttribute('d', 'M8 1.5l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11.3l-3.8 2 .7-4.3-3.1-3 4.3-.6L8 1.5z');
      svg.appendChild(path);
    } else {
      svg.setAttribute('viewBox', '0 0 12 12');
      svg.setAttribute('width', '10');
      svg.setAttribute('height', '10');
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', '6');
      circle.setAttribute('cy', '6');
      circle.setAttribute('r', '4');
      svg.appendChild(circle);
    }
    span.appendChild(svg);
    return span;
  }

  function setAvailabilityBadge(el, statusText) {
    if (!el) return;
    el.classList.remove('is-open', 'is-filling', 'is-vip');
    const lower = (statusText || '').toLowerCase();
    if (lower.includes('vip')) el.classList.add('is-vip');
    else if (lower.includes('fill')) el.classList.add('is-filling');
    else el.classList.add('is-open');
    el.replaceChildren(makeStatusIcon(statusText), document.createTextNode(statusText));
  }

  function renderAllStaticEventArt() {
    if (typeof window.renderEventArt !== 'function') return;

    // 1. Event cards ("card" variant — 16:10)
    eventCards.forEach((card) => {
      const slot = card.querySelector('[data-art-slot]');
      if (slot) {
        const data = readCardData(card);
        slot.replaceChildren(window.renderEventArt(data, 'card'));
      }
    });

    // 2. Hero featured event artwork ("banner" variant)
    const heroArtBox = document.querySelector('[data-hero="artwork"]');
    const heroCard = cardById.get(HERO_EVENT_ID);
    if (heroArtBox && heroCard) {
      heroArtBox.replaceChildren(window.renderEventArt(readCardData(heroCard), 'banner'));
    }
  }

  function getFocusableElements(container) {
    if (!container) return [];
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), summary, [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => !el.hidden && el.offsetParent !== null);
  }

  function trapFocus(event, container) {
    if (event.key !== 'Tab') return;
    const focusable = getFocusableElements(container);
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  // --------------------------------------------------------------------------
  // Dataset Stats & Category Controls (single source of truth)
  // --------------------------------------------------------------------------
  function buildDatasetAndStats() {
    eventsDataset = eventCards.map(readCardData);
    uniqueVenueCount = new Set(eventsDataset.map((e) => e.venue)).size;

    const eventsStatEl = document.querySelector('[data-stat="events"]');
    const venuesStatEl = document.querySelector('[data-stat="venues"]');
    if (eventsStatEl) eventsStatEl.textContent = String(eventsDataset.length);
    if (venuesStatEl) venuesStatEl.textContent = String(uniqueVenueCount);

    // Format starting prices on cards using en-IN formatter
    eventCards.forEach((card) => {
      const display = card.querySelector('[data-price-display]');
      if (display) display.textContent = formatINR(card.dataset.priceStandard);
    });

    const counts = {
      all: eventsDataset.length,
      movies: eventsDataset.filter((e) => e.category === 'movies').length,
      concerts: eventsDataset.filter((e) => e.category === 'concerts').length,
      sports: eventsDataset.filter((e) => e.category === 'sports').length
    };
    const labels = { all: 'All', movies: 'Movies', concerts: 'Concerts', sports: 'Sports' };
    categoryTabs.forEach((tab) => {
      const cat = tab.dataset.category;
      if (cat && cat in counts) tab.textContent = `${labels[cat]} (${counts[cat]})`;
    });
  }

  function populateEventDropdown() {
    if (!eventSelect) return;
    const placeholder = document.createElement('option');
    placeholder.value = '';
    placeholder.textContent = 'Select an event...';
    eventSelect.replaceChildren(placeholder);

    [
      { key: 'movies', label: 'Movies' },
      { key: 'concerts', label: 'Concerts' },
      { key: 'sports', label: 'Sports' }
    ].forEach(({ key, label }) => {
      const group = document.createElement('optgroup');
      group.label = label;
      eventCards
        .filter((card) => card.dataset.eventCategory === key)
        .forEach((card) => {
          const data = readCardData(card);
          const opt = document.createElement('option');
          opt.value = data.id;
          opt.textContent = `${data.title} — from ${formatINR(data.prices.Standard)}`;
          group.appendChild(opt);
        });
      eventSelect.appendChild(group);
    });
  }

  // --------------------------------------------------------------------------
  // Centralized Order Calculation & Signature Ticket Stub Update
  // --------------------------------------------------------------------------
  function calculateOrderSummary(unitPrice, quantity, feeRate = SERVICE_FEE_RATE) {
    const safeUnit = Number.isFinite(unitPrice) && unitPrice > 0 ? unitPrice : 0;
    const safeQty =
      Number.isInteger(quantity) &&
      quantity >= validator.MIN_TICKETS_PER_BOOKING &&
      quantity <= validator.MAX_TICKETS_PER_BOOKING
        ? quantity
        : 0;
    const subtotal = Math.round(safeUnit * safeQty);
    const serviceFee = Math.round(subtotal * feeRate);
    const total = subtotal + serviceFee;
    return { unitPrice: safeUnit, quantity: safeQty, subtotal, serviceFee, total };
  }

  function syncQtyStepperButtons() {
    if (!qtyInput) return;
    const parsed = Number.parseInt(qtyInput.value, 10);
    const val = Number.isNaN(parsed) ? validator.MIN_TICKETS_PER_BOOKING : parsed;
    if (qtyDecBtn) qtyDecBtn.disabled = val <= validator.MIN_TICKETS_PER_BOOKING;
    if (qtyIncBtn) qtyIncBtn.disabled = val >= validator.MAX_TICKETS_PER_BOOKING;
  }

  function updateTicketStub() {
    const setText = (key, value) => {
      const el = document.querySelector(`[data-summary="${key}"]`);
      if (el) el.textContent = value;
    };

    const emptyBox = document.querySelector('[data-summary="empty"]');
    const filledBox = document.querySelector('[data-summary="filled"]');
    const card = cardById.get(state.selectedEventId);

    if (!card) {
      if (emptyBox) emptyBox.hidden = false;
      if (filledBox) filledBox.hidden = true;
      ticketStub?.style.setProperty('--stub-accent', '#3B55E6');
      setText('category', 'SeatPulse');
      setText('subtotal', formatINR(0));
      setText('fee', formatINR(0));
      setText('total', formatINR(0));
      return { card: null, data: null, unitPrice: 0, quantity: 0, subtotal: 0, serviceFee: 0, total: 0 };
    }

    const data = readCardData(card);
    const rawQty = Number(qtyInput?.value ?? 0);
    const unitPrice = data.prices[state.selectedTier] ?? data.prices.Standard;
    const calc = calculateOrderSummary(unitPrice, rawQty);

    if (emptyBox) emptyBox.hidden = true;
    if (filledBox) filledBox.hidden = false;
    ticketStub?.style.setProperty('--stub-accent', CATEGORY_COLORS[data.category] || '#3B55E6');

    setText('category', data.categoryLabel);
    setText('event', data.title);
    setText('venue', data.venue);
    setText('time', `${data.date} · ${data.time.split(' (')[0]}`);
    setText('tier', state.selectedTier);
    setText('qty', `${calc.quantity} ${calc.quantity === 1 ? 'ticket' : 'tickets'}`);
    setText('subtotal', formatINR(calc.subtotal));
    setText('fee', formatINR(calc.serviceFee));
    setText('total', formatINR(calc.total));

    return { card, data, ...calc };
  }

  function updateBookButtonVisuals() {
    eventCards.forEach((card) => {
      const isSelected = card.dataset.eventId === state.selectedEventId;
      card.classList.toggle('is-active-event', isSelected);
      const btn = card.querySelector('[data-hook="book-ticket"]');
      if (!btn) return;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
      btn.textContent = isSelected ? 'Selected' : 'Book';
    });
  }

  // --------------------------------------------------------------------------
  // 3-Step Booking Navigation (preserves all entered data when going Back)
  // --------------------------------------------------------------------------
  function showBookingStep(stepNumber) {
    state.bookingStep = stepNumber;

    if (bookingForm) bookingForm.hidden = stepNumber === 3;
    if (stepPane1) stepPane1.hidden = stepNumber !== 1;
    if (stepPane2) stepPane2.hidden = stepNumber !== 2;
    if (confirmationPane) confirmationPane.hidden = stepNumber !== 3;

    stepIndicators.forEach((item) => {
      const n = Number(item.dataset.step);
      item.classList.toggle('is-complete', n < stepNumber);
      if (n === stepNumber) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
  }

  function validateField(key) {
    let msg = '';
    let fieldEl = null;

    if (key === 'eventId') {
      fieldEl = eventSelect;
      msg = validator.validateEvent(eventSelect?.value ?? '');
    } else if (key === 'quantity') {
      fieldEl = qtyInput;
      msg = validator.validateTicketCount(qtyInput?.value ?? '');
    } else if (key === 'fullName') {
      fieldEl = nameInput;
      msg = validator.validateName(nameInput?.value ?? '');
    } else if (key === 'email') {
      fieldEl = emailInput;
      msg = validator.validateEmail(emailInput?.value ?? '');
    }

    if (msg) {
      validator.setFieldError(fieldEl, errorEls[key], msg);
    } else {
      validator.clearFieldError(fieldEl, errorEls[key], true);
    }
    return msg === '';
  }

  function selectEventForBooking(eventId, tierName, shouldScroll = false) {
    const card = cardById.get(eventId);
    state.selectedEventId = card ? eventId : '';

    if (tierName) {
      state.selectedTier = tierName;
      state.spotlightTier = tierName;
      if (tierSelect) tierSelect.value = tierName;
      syncSpotlightTiers();
    }

    if (eventSelect) {
      eventSelect.value = state.selectedEventId;
      if (state.selectedEventId) {
        validator.clearFieldError(eventSelect, errorEls.eventId, true);
      }
    }

    if (card) {
      syncSpotlight(card);
      if (state.bookingStep === 3) showBookingStep(1);
      if (qtyInput && Number(qtyInput.value) < validator.MIN_TICKETS_PER_BOOKING) {
        qtyInput.value = String(validator.MIN_TICKETS_PER_BOOKING);
      }
    }

    syncQtyStepperButtons();
    updateBookButtonVisuals();
    updateTicketStub();

    if (shouldScroll && card) {
      showBookingStep(1);
      document.getElementById('booking')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const data = readCardData(card);
      showToast(`${data.title} (${state.selectedTier}) added to your ticket stub.`);
    }
  }

  function adjustQuantity(delta) {
    if (!qtyInput) return;
    const current = Number.parseInt(qtyInput.value, 10);
    const base = Number.isNaN(current) ? validator.MIN_TICKETS_PER_BOOKING : current;
    const next = Math.max(
      validator.MIN_TICKETS_PER_BOOKING,
      Math.min(validator.MAX_TICKETS_PER_BOOKING, base + delta)
    );
    qtyInput.value = String(next);
    state.touched.add('quantity');
    syncQtyStepperButtons();
    validateField('quantity');
    updateTicketStub();
  }

  function goToStep2() {
    state.touched.add('eventId');
    state.touched.add('quantity');
    const eventOk = validateField('eventId');
    const qtyOk = validateField('quantity');

    if (!eventOk) {
      eventSelect?.focus();
      return;
    }
    if (!qtyOk) {
      qtyInput?.focus();
      return;
    }

    showBookingStep(2);
    nameInput?.focus();
  }

  function handleBookingSubmit(event) {
    event.preventDefault();

    // Ensure Step 1 stays valid too
    if (state.bookingStep === 1) {
      goToStep2();
      return;
    }

    state.touched.add('fullName');
    state.touched.add('email');
    const eventOk = validateField('eventId');
    const qtyOk = validateField('quantity');
    const nameOk = validateField('fullName');
    const emailOk = validateField('email');

    if (!eventOk || !qtyOk) {
      showBookingStep(1);
      (!eventOk ? eventSelect : qtyInput)?.focus();
      return;
    }
    if (!nameOk || !emailOk) {
      (!nameOk ? nameInput : emailInput)?.focus();
      showToast('Please fix the highlighted fields.');
      return;
    }

    const summary = updateTicketStub();
    if (!summary.data) return;

    const ref = `SP-${Math.floor(100000 + Math.random() * 900000)}`;
    const setConfirm = (key, value) => {
      const node = confirmationPane?.querySelector(`[data-confirm="${key}"]`);
      if (node) node.textContent = value;
    };

    setConfirm('ref', ref);
    setConfirm('name', nameInput.value.trim());
    setConfirm('email', emailInput.value.trim());
    setConfirm('event', summary.data.title);
    setConfirm('venue', summary.data.venue);
    setConfirm('time', `${summary.data.date} · ${summary.data.time.split(' (')[0]}`);
    setConfirm('tickets', `${summary.quantity} × ${state.selectedTier}`);
    setConfirm('total', formatINR(summary.total));

    showBookingStep(3);
    showToast(`Booking confirmed (${ref}).`);
  }

  function resetBookingFlow() {
    state.selectedEventId = '';
    state.selectedTier = 'Standard';
    state.spotlightTier = 'Standard';
    state.touched.clear();

    bookingForm?.reset();
    if (eventSelect) eventSelect.value = '';
    if (tierSelect) tierSelect.value = 'Standard';
    if (qtyInput) qtyInput.value = '1';

    [
      ['eventId', eventSelect],
      ['quantity', qtyInput],
      ['fullName', nameInput],
      ['email', emailInput]
    ].forEach(([key, el]) => validator.clearFieldError(el, errorEls[key], false));

    showBookingStep(1);
    syncSpotlightTiers();
    syncQtyStepperButtons();
    updateBookButtonVisuals();
    updateTicketStub();
    eventSelect?.focus();
  }

  // --------------------------------------------------------------------------
  // Spotlight & Modals (with full Escape + Tab trap + focus return)
  // --------------------------------------------------------------------------
  function syncSpotlightTiers() {
    spotlightTierButtons.forEach((btn) => {
      const active = btn.dataset.spotlightTier === state.spotlightTier;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  function syncSpotlight(card) {
    if (!card) return;
    state.spotlightCard = card;
    const data = readCardData(card);

    const mediaEl = document.querySelector('[data-preview="media"]');
    if (mediaEl && typeof window.renderEventArt === 'function') {
      mediaEl.dataset.category = data.category;
      mediaEl.replaceChildren(window.renderEventArt(data, 'banner'));
    }

    const setPreview = (key, val) => {
      const el = document.querySelector(`[data-preview="${key}"]`);
      if (el) el.textContent = val;
    };

    setPreview('meta', `${data.categoryLabel} · ${data.availability}`);
    setPreview('title', data.title);
    setPreview('summary', data.summary);
    setPreview('venue', data.venue);
    setPreview('time', `${data.date.replace(/^[A-Za-z]+,\s*/, '').replace(/,\s*\d{4}$/, '')} · ${data.time.split(' (')[0]}`);
    setPreview('duration', data.duration);
    setPreview('address', data.address);
    setPreview('rating', data.rating);
    setPreview('price-standard', formatINR(data.prices.Standard));
    setPreview('price-premium', formatINR(data.prices.Premium));
    setPreview('price-vip', formatINR(data.prices['VIP Pass']));
  }

  function updateModalTiers(data) {
    modalTierButtons.forEach((btn) => {
      const active = btn.dataset.modalTier === state.modalTier;
      btn.classList.toggle('is-selected', active);
      btn.setAttribute('aria-pressed', String(active));
    });
    const setPrice = (key, val) => {
      const el = detailsModal?.querySelector(`[data-modal="${key}"]`);
      if (el) el.textContent = formatINR(val);
    };
    setPrice('price-standard', data.prices.Standard);
    setPrice('price-premium', data.prices.Premium);
    setPrice('price-vip', data.prices['VIP Pass']);
  }

  function openDetailsModal(card, triggerEl) {
    if (!detailsModal || !card) return;
    state.lastFocus = triggerEl || document.activeElement;
    state.modalTier =
      state.selectedEventId === card.dataset.eventId ? state.selectedTier : state.spotlightTier;
    syncSpotlight(card);

    const data = readCardData(card);
    const mediaBox = detailsModal.querySelector('[data-modal="media"]');
    const artSlot = detailsModal.querySelector('[data-modal="art-slot"]');
    const badgesBox = detailsModal.querySelector('[data-modal="badges"]');
    if (mediaBox) mediaBox.dataset.category = data.category;
    if (artSlot && typeof window.renderEventArt === 'function') {
      artSlot.replaceChildren(window.renderEventArt(data, 'banner'));
    }
    if (badgesBox) badgesBox.dataset.category = data.category;

    const categoryBadge = detailsModal.querySelector('[data-modal="category"]');
    if (categoryBadge) {
      const dot = document.createElement('span');
      dot.className = 'media-badge-dot';
      dot.setAttribute('aria-hidden', 'true');
      categoryBadge.replaceChildren(dot, document.createTextNode(data.categoryLabel));
    }

    const setModalText = (key, val) => {
      const el = detailsModal.querySelector(`[data-modal="${key}"]`);
      if (el) el.textContent = val;
    };
    setModalText('title', data.title);
    setModalText('summary', data.summary);
    setModalText('venue', data.venue);
    setModalText('address', data.address);
    setModalText('datetime', `${data.date} · ${data.time}`);
    setModalText('meta', `${data.duration} · ${data.rating}`);
    setAvailabilityBadge(detailsModal.querySelector('[data-modal="availability"]'), data.availability);
    updateModalTiers(data);

    detailsModal.showModal();
  }

  function closeDialog(dialogEl) {
    if (!dialogEl) return;
    if (dialogEl.open) dialogEl.close();
    if (state.lastFocus && typeof state.lastFocus.focus === 'function') {
      state.lastFocus.focus();
      state.lastFocus = null;
    }
  }

  const demoLinkCopy = {
    'Help Center': 'Demo only. No payment is taken. In production, this link opens SeatPulse support articles by Sysslan IT Solutions.',
    'Refund Policy': 'Demo only. No payment is taken. Real orders would be refundable up to 48 hours before doors open.',
    'Accessibility': 'SeatPulse uses keyboard focus rings, explicit labels, ARIA live status messages, 44px touch targets, and reduced-motion support.',
    'Privacy Policy': 'Demo only. Your details stay inside your browser session and are never sent to a server.',
    'Terms of Service': 'Demo only. SeatPulse is an interface showcase by Sysslan IT Solutions (@sysslan-it-solutions).',
    'Cookie Settings': 'Demo only. This site sets zero tracking or advertising cookies.'
  };

  function openInfoModal(title, triggerEl) {
    if (!infoModal) return;
    state.lastFocus = triggerEl || document.activeElement;
    const titleEl = infoModal.querySelector('[data-info="title"]');
    const copyEl = infoModal.querySelector('[data-info="copy"]');
    if (titleEl) titleEl.textContent = title;
    if (copyEl) copyEl.textContent = demoLinkCopy[title] || 'Demo only. No payment is taken.';
    infoModal.showModal();
  }

  // --------------------------------------------------------------------------
  // Filtering, Sorting & Search
  // --------------------------------------------------------------------------
  function applyFiltersAndSort() {
    const queryLower = state.query.trim().toLowerCase();

    categoryTabs.forEach((tab) => {
      tab.setAttribute('aria-pressed', String(tab.dataset.category === state.category));
    });

    const sorted = originalOrder.slice();
    if (state.sort === 'date-asc') {
      sorted.sort((a, b) => a.dataset.sortDate.localeCompare(b.dataset.sortDate));
    } else if (state.sort === 'price-asc') {
      sorted.sort((a, b) => Number(a.dataset.priceStandard) - Number(b.dataset.priceStandard));
    } else if (state.sort === 'price-desc') {
      sorted.sort((a, b) => Number(b.dataset.priceStandard) - Number(a.dataset.priceStandard));
    }

    sorted.forEach((card) => eventGrid?.appendChild(card));

    let visibleCount = 0;
    sorted.forEach((card) => {
      const catOk = state.category === 'all' || card.dataset.eventCategory === state.category;
      const dateOk = state.dateBucket === 'any' || card.dataset.dateBucket === state.dateBucket;

      const price = Number(card.dataset.priceStandard || 0);
      let priceOk = true;
      if (state.priceRange === 'under-500') priceOk = price < 500;
      else if (state.priceRange === '500-1500') priceOk = price >= 500 && price <= 1500;
      else if (state.priceRange === '1500-plus') priceOk = price > 1500;

      const searchable = `${card.dataset.eventTitle} ${card.dataset.eventVenue} ${card.dataset.eventCategory} ${card.dataset.eventSummary}`.toLowerCase();
      const queryOk = !queryLower || searchable.includes(queryLower);

      const show = catOk && dateOk && priceOk && queryOk;
      card.hidden = !show;
      if (show) visibleCount += 1;
    });

    if (resultCount) {
      resultCount.textContent = visibleCount === 1 ? 'Showing 1 event' : `Showing ${visibleCount} events`;
    }
    if (emptyState) emptyState.hidden = visibleCount !== 0;
  }

  function setCategory(cat) {
    state.category = cat || 'all';
    applyFiltersAndSort();
  }

  function resetAllFilters() {
    state.category = 'all';
    state.dateBucket = 'any';
    state.priceRange = 'any';
    state.query = '';
    state.sort = 'featured';

    if (dateSelect) dateSelect.value = 'any';
    if (priceSelect) priceSelect.value = 'any';
    if (sortSelect) sortSelect.value = 'featured';
    if (searchInput) searchInput.value = '';
    applyFiltersAndSort();
    showToast(`Showing all ${eventsDataset.length} events.`);
  }

  // --------------------------------------------------------------------------
  // Profile Drawer Controls (Escape + Tab trap + focus return)
  // --------------------------------------------------------------------------
  function openProfileDrawer() {
    if (!profileDrawer || !profileBackdrop || !profileToggle) return;
    if (navMenu && navToggle && navMenu.dataset.open === 'true') {
      navMenu.dataset.open = 'false';
      navToggle.setAttribute('aria-expanded', 'false');
    }
    state.lastFocus = profileToggle;
    profileDrawer.hidden = false;
    profileBackdrop.hidden = false;
    profileToggle.setAttribute('aria-expanded', 'true');
    profileToggle.setAttribute('aria-label', 'Close profile and quick filters');
    document.body.classList.add('drawer-open');
    profileCloseBtn?.focus();
  }

  function closeProfileDrawer(restoreFocus = true) {
    if (!profileDrawer || !profileBackdrop || !profileToggle || profileDrawer.hidden) return;
    profileDrawer.hidden = true;
    profileBackdrop.hidden = true;
    profileToggle.setAttribute('aria-expanded', 'false');
    profileToggle.setAttribute('aria-label', 'Open profile and quick filters');
    document.body.classList.remove('drawer-open');
    if (restoreFocus) profileToggle.focus();
  }

  // --------------------------------------------------------------------------
  // Event Wiring
  // --------------------------------------------------------------------------
  buildDatasetAndStats();
  populateEventDropdown();

  // Hero CTAs
  heroBookBtn?.addEventListener('click', () => selectEventForBooking(HERO_EVENT_ID, 'Standard', true));
  heroDetailsBtn?.addEventListener('click', () => {
    const heroCard = cardById.get(HERO_EVENT_ID);
    if (heroCard) openDetailsModal(heroCard, heroDetailsBtn);
  });

  // Event cards: whole card opens details; Book button books directly
  eventCards.forEach((card) => {
    const titleBtn = card.querySelector('[data-hook="open-details"]');
    const bookBtn = card.querySelector('[data-hook="book-ticket"]');

    card.addEventListener('click', (event) => {
      if (event.target.closest('[data-hook="book-ticket"]')) return;
      openDetailsModal(card, titleBtn || card);
    });

    bookBtn?.addEventListener('click', (event) => {
      event.stopPropagation();
      selectEventForBooking(card.dataset.eventId, 'Standard', true);
    });
  });

  // Spotlight & Tier Selection
  spotlightTierButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.spotlightTier = btn.dataset.spotlightTier || 'Standard';
      syncSpotlightTiers();
      if (state.spotlightCard && state.selectedEventId === state.spotlightCard.dataset.eventId) {
        state.selectedTier = state.spotlightTier;
        if (tierSelect) tierSelect.value = state.spotlightTier;
        updateTicketStub();
      }
    });
  });
  spotlightOpenModalBtn?.addEventListener('click', () => openDetailsModal(state.spotlightCard, spotlightOpenModalBtn));
  spotlightBookBtn?.addEventListener('click', () => {
    if (state.spotlightCard) {
      selectEventForBooking(state.spotlightCard.dataset.eventId, state.spotlightTier, true);
    }
  });

  // Details Modal
  modalTierButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.modalTier = btn.dataset.modalTier || 'Standard';
      if (state.spotlightCard) updateModalTiers(readCardData(state.spotlightCard));
    });
  });
  detailsCloseBtns.forEach((btn) => btn.addEventListener('click', () => closeDialog(detailsModal)));
  function isOutsideDialog(dialogEl, event) {
    const rect = dialogEl.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }

  detailsModal?.addEventListener('click', (e) => {
    if (e.target === detailsModal && isOutsideDialog(detailsModal, e)) {
      closeDialog(detailsModal);
    }
  });
  detailsModal?.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeDialog(detailsModal);
  });
  detailsModal?.addEventListener('keydown', (e) => trapFocus(e, detailsModal));
  modalBookBtn?.addEventListener('click', () => {
    const id = state.spotlightCard?.dataset.eventId;
    const chosenTier = state.modalTier;
    closeDialog(detailsModal);
    if (id) selectEventForBooking(id, chosenTier, true);
  });

  // Info Notice Modal
  infoCloseBtns.forEach((btn) => btn.addEventListener('click', () => closeDialog(infoModal)));
  infoModal?.addEventListener('click', (e) => {
    if (e.target === infoModal && isOutsideDialog(infoModal, e)) {
      closeDialog(infoModal);
    }
  });
  infoModal?.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeDialog(infoModal);
  });
  infoModal?.addEventListener('keydown', (e) => trapFocus(e, infoModal));
  demoLinks.forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      openInfoModal(link.dataset.demoLink || link.textContent.trim(), link);
    });
  });

  // Profile Drawer
  profileToggle?.addEventListener('click', () => {
    if (profileDrawer?.hidden) openProfileDrawer();
    else closeProfileDrawer(true);
  });
  profileCloseBtn?.addEventListener('click', () => closeProfileDrawer(true));
  profileBackdrop?.addEventListener('click', () => closeProfileDrawer(true));
  drawerNavLinks.forEach((link) => link.addEventListener('click', () => closeProfileDrawer(false)));
  document.addEventListener('keydown', (e) => {
    if (!profileDrawer || profileDrawer.hidden || detailsModal?.open || infoModal?.open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeProfileDrawer(true);
      return;
    }
    trapFocus(e, profileDrawer);
  });

  // 3-Step Booking Form
  eventSelect?.addEventListener('change', () => {
    state.touched.add('eventId');
    selectEventForBooking(eventSelect.value, state.selectedTier, false);
    validateField('eventId');
  });
  tierSelect?.addEventListener('change', () => {
    state.selectedTier = tierSelect.value;
    state.spotlightTier = tierSelect.value;
    syncSpotlightTiers();
    updateTicketStub();
  });
  qtyDecBtn?.addEventListener('click', () => adjustQuantity(-1));
  qtyIncBtn?.addEventListener('click', () => adjustQuantity(1));
  qtyInput?.addEventListener('input', () => {
    syncQtyStepperButtons();
    updateTicketStub();
    if (state.touched.has('quantity')) validateField('quantity');
  });
  qtyInput?.addEventListener('blur', () => {
    state.touched.add('quantity');
    validateField('quantity');
  });
  nameInput?.addEventListener('input', () => {
    if (state.touched.has('fullName')) validateField('fullName');
  });
  nameInput?.addEventListener('blur', () => {
    state.touched.add('fullName');
    validateField('fullName');
  });
  emailInput?.addEventListener('input', () => {
    if (state.touched.has('email')) validateField('email');
  });
  emailInput?.addEventListener('blur', () => {
    state.touched.add('email');
    validateField('email');
  });

  step1NextBtn?.addEventListener('click', goToStep2);
  step2BackBtn?.addEventListener('click', () => {
    showBookingStep(1);
    eventSelect?.focus();
  });
  bookingForm?.addEventListener('submit', handleBookingSubmit);
  bookAnotherBtn?.addEventListener('click', resetBookingFlow);

  // Filters, Sort, Search
  categoryTabs.forEach((tab) => {
    tab.addEventListener('click', () => setCategory(tab.dataset.category || 'all'));
  });
  footerFilterLinks.forEach((link) => {
    link.addEventListener('click', () => setCategory(link.dataset.footerFilter || 'all'));
  });
  dateSelect?.addEventListener('change', () => {
    state.dateBucket = dateSelect.value;
    applyFiltersAndSort();
  });
  priceSelect?.addEventListener('change', () => {
    state.priceRange = priceSelect.value;
    applyFiltersAndSort();
  });
  sortSelect?.addEventListener('change', () => {
    state.sort = sortSelect.value;
    applyFiltersAndSort();
  });
  searchInput?.addEventListener('input', () => {
    state.query = searchInput.value;
    applyFiltersAndSort();
  });
  searchForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    state.query = searchInput ? searchInput.value : '';
    applyFiltersAndSort();
    document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' });
  });
  resetButtons.forEach((btn) => btn.addEventListener('click', resetAllFilters));

  // Mobile Menu
  if (navToggle && navMenu) {
    navMenu.dataset.enhanced = 'true';
    navMenu.dataset.open = 'false';

    navToggle.addEventListener('click', () => {
      const open = navMenu.dataset.open !== 'true';
      navMenu.dataset.open = String(open);
      navToggle.setAttribute('aria-expanded', String(open));
    });
    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        navMenu.dataset.open = 'false';
        navToggle.setAttribute('aria-expanded', 'false');
        navLinks.forEach((item) => item.removeAttribute('aria-current'));
        link.setAttribute('aria-current', 'page');
      });
    });
    document.addEventListener('click', (e) => {
      if (navMenu.dataset.open === 'true' && !e.target.closest('.site-header')) {
        navMenu.dataset.open = 'false';
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Active Section Scroll-Spy
  const spyIds = ['events', 'booking', 'contact'];
  const setActiveNav = (id) => {
    navLinks.forEach((link) => {
      if (link.getAttribute('href') === `#${id}`) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
  };
  let spyQueued = false;
  const updateScrollSpy = () => {
    spyQueued = false;
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 40;
    if (atBottom) return setActiveNav('contact');
    if (window.scrollY < 160) return setActiveNav('home');

    const trigger = window.scrollY + 200;
    let current = 'home';
    spyIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el && el.offsetTop <= trigger) current = id;
    });
    setActiveNav(current);
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!spyQueued) {
        spyQueued = true;
        window.requestAnimationFrame(updateScrollSpy);
      }
    },
    { passive: true }
  );

  // Newsletter demo form
  newsletterForm?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = newsletterForm.querySelector('input[type="email"]');
    if (input && validator.validateEmail(input.value) === '') {
      showToast(`Alerts enabled for ${input.value.trim()}. Demo only.`);
      newsletterForm.reset();
    } else {
      showToast('Please enter a valid email address.');
      input?.focus();
    }
  });

  // Initial render
  renderAllStaticEventArt();
  if (state.spotlightCard) syncSpotlight(state.spotlightCard);
  syncSpotlightTiers();
  syncQtyStepperButtons();
  showBookingStep(1);
  updateTicketStub();
})();
