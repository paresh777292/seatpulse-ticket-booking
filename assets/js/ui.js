/* ============================================================================
   SeatPulse — Level 3: Event Display & UI Interactions (assets/js/ui.js)
   Handles:
     - Dedicated Event Details & Venue <dialog> modal open/close & tier pick
     - Syncing the inline #event-preview expander card with selected events
     - Loading selected event + tier into the #booking Order Summary
     - Category tabs, hero quick-filter chips, date/price selects, search & sort
     - Mobile navigation menu toggle (progressive enhancement)
     - Accessible toast notifications
   ============================================================================ */

(() => {
  'use strict';

  const eventGrid = document.querySelector('[data-hook="event-grid"]');
  const eventCards = Array.from(document.querySelectorAll('.event-card[data-event-id]'));
  const resultCount = document.querySelector('[data-hook="result-count"]');
  const emptyState = document.querySelector('[data-hook="empty-state"]');

  // Filter & Sort Controls
  const categoryTabs = Array.from(document.querySelectorAll('[data-hook="category-tabs"] .category-tab'));
  const heroFilterChips = Array.from(document.querySelectorAll('[data-hook="hero-category-filters"] .filter-chip'));
  const dateSelect = document.querySelector('[data-hook="filter-date"]');
  const priceSelect = document.querySelector('[data-hook="filter-price"]');
  const sortSelect = document.querySelector('[data-hook="sort-events"]');
  const searchForm = document.querySelector('[data-hook="site-search"]');
  const searchInput = document.querySelector('[data-hook="search-input"]');
  const resetButtons = Array.from(document.querySelectorAll('[data-hook="reset-filters"], [data-hook="reset-filters-inline"]'));
  const footerFilterLinks = Array.from(document.querySelectorAll('[data-footer-filter]'));

  // Mobile Menu
  const navToggle = document.querySelector('[data-hook="mobile-menu-trigger"]');
  const navMenu = document.querySelector('[data-hook="nav-menu"]');

  // Spotlight Preview & Modal
  const modal = document.getElementById('event-details-modal');
  const modalCloseButtons = Array.from(document.querySelectorAll('[data-hook="close-modal"]'));
  const modalBookBtn = document.querySelector('[data-hook="modal-book-btn"]');
  const modalTierButtons = Array.from(document.querySelectorAll('.tier-selectable[data-tier]'));
  const spotlightOpenModalBtn = document.querySelector('[data-hook="spotlight-open-modal"]');
  const spotlightBookBtn = document.querySelector('[data-hook="spotlight-book-btn"]');

  // Booking Summary
  const confirmBookingBtn = document.querySelector('[data-hook="confirm-booking-btn"]');
  const seatZoneLabel = document.querySelector('[data-hook="seat-zone-label"]');
  const bookingSteps = Array.from(document.querySelectorAll('[data-hook="booking-steps"] li'));

  // Newsletter & Toast
  const newsletterForm = document.querySelector('[data-hook="newsletter-form"]');
  const toastEl = document.querySelector('[data-hook="ui-toast"]');

  const SERVICE_FEE_RATE = 0.08;
  const originalOrder = eventCards.slice();

  const state = {
    category: 'all',
    dateBucket: 'any',
    priceRange: 'any',
    query: '',
    sort: 'featured',
    activeCard: document.querySelector('.event-card[data-event-id="con-01"]') || eventCards[0],
    selectedTier: 'Standard',
    lastTrigger: null
  };

  let toastTimer = null;

  function showToast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.hidden = true;
    }, 3200);
  }

  function formatMoney(amount) {
    return `$${Number(amount).toFixed(2)}`;
  }

  function readCardData(card) {
    const svg = card.querySelector('.media-artwork');
    const categoryLabel = card.dataset.eventCategory
      ? card.dataset.eventCategory.charAt(0).toUpperCase() + card.dataset.eventCategory.slice(1)
      : 'Event';
    return {
      id: card.dataset.eventId,
      category: card.dataset.eventCategory,
      categoryLabel: categoryLabel === 'Movies' ? 'Movie' : categoryLabel === 'Concerts' ? 'Concert' : 'Sports',
      title: card.dataset.eventTitle,
      date: card.dataset.eventDate,
      time: card.dataset.eventTime,
      venue: card.dataset.eventVenue,
      address: card.dataset.eventAddress,
      duration: card.dataset.eventDuration,
      rating: card.dataset.eventRating,
      availability: card.dataset.eventAvailability,
      summary: card.dataset.eventSummary,
      prices: {
        Standard: Number(card.dataset.priceStandard || 0),
        Premium: Number(card.dataset.pricePremium || 0),
        'VIP Pass': Number(card.dataset.priceVip || 0)
      },
      svgNode: svg ? svg.cloneNode(true) : null
    };
  }

  function setAvailabilityBadge(el, statusText) {
    if (!el) return;
    el.textContent = statusText;
    el.classList.remove('is-open', 'is-filling', 'is-vip');
    const lowered = (statusText || '').toLowerCase();
    if (lowered.includes('vip')) {
      el.classList.add('is-vip');
    } else if (lowered.includes('fill')) {
      el.classList.add('is-filling');
    } else {
      el.classList.add('is-open');
    }
  }

  function syncSpotlight(card) {
    if (!card) return;
    state.activeCard = card;
    const data = readCardData(card);

    const setField = (selector, text) => {
      const node = document.querySelector(`[data-preview="${selector}"]`);
      if (node) node.textContent = text;
    };

    const previewMedia = document.querySelector('[data-preview="media"]');
    if (previewMedia && data.svgNode) previewMedia.replaceChildren(data.svgNode.cloneNode(true));

    setField('meta', `${data.categoryLabel} · ${data.availability}`);
    setField('title', data.title);
    setField('summary', data.summary);
    setField('venue', data.venue);
    setField('time', `${data.date.replace(/^[A-Za-z]+,\s*/, '').replace(/,\s*\d{4}$/, '')} · ${data.time.split(' (')[0]}`);
    setField('duration', data.duration);
    setField('address', data.address);
    setField('rating', data.rating);
    setField('price-standard', `$${data.prices.Standard}`);
    setField('price-premium', `$${data.prices.Premium}`);
    setField('price-vip', `$${data.prices['VIP Pass']}`);
  }

  function updateModalTiers(data) {
    modalTierButtons.forEach((btn) => {
      const tier = btn.dataset.tier;
      const isSelected = tier === state.selectedTier;
      btn.classList.toggle('is-selected', isSelected);
      btn.setAttribute('aria-pressed', String(isSelected));
    });

    const stdEl = modal?.querySelector('[data-modal="price-standard"]');
    const premEl = modal?.querySelector('[data-modal="price-premium"]');
    const vipEl = modal?.querySelector('[data-modal="price-vip"]');
    if (stdEl) stdEl.textContent = `$${data.prices.Standard}`;
    if (premEl) premEl.textContent = `$${data.prices.Premium}`;
    if (vipEl) vipEl.textContent = `$${data.prices['VIP Pass']}`;
  }

  function openDetailsModal(card, triggerEl) {
    if (!modal || !card) return;
    state.lastTrigger = triggerEl || document.activeElement;
    state.selectedTier = 'Standard';
    syncSpotlight(card);

    const data = readCardData(card);
    const mediaBox = modal.querySelector('[data-modal="media"]');
    if (mediaBox && data.svgNode) mediaBox.replaceChildren(data.svgNode.cloneNode(true));

    const setModalText = (key, val) => {
      const el = modal.querySelector(`[data-modal="${key}"]`);
      if (el) el.textContent = val;
    };

    setModalText('category', data.categoryLabel);
    setModalText('title', data.title);
    setModalText('summary', data.summary);
    setModalText('venue', data.venue);
    setModalText('address', data.address);
    setModalText('datetime', `${data.date} · ${data.time}`);
    setModalText('meta', `${data.duration} · ${data.rating}`);
    setAvailabilityBadge(modal.querySelector('[data-modal="availability"]'), data.availability);
    updateModalTiers(data);

    if (typeof modal.showModal === 'function') {
      modal.showModal();
    } else {
      modal.setAttribute('open', '');
    }
  }

  function closeDetailsModal() {
    if (!modal) return;
    if (typeof modal.close === 'function' && modal.open) {
      modal.close();
    } else {
      modal.removeAttribute('open');
    }
    if (state.lastTrigger && typeof state.lastTrigger.focus === 'function') {
      state.lastTrigger.focus();
    }
  }

  function loadEventIntoBooking(card, tierName = 'Standard') {
    if (!card) return;
    syncSpotlight(card);
    const data = readCardData(card);
    const unitPrice = data.prices[tierName] ?? data.prices.Standard;
    const fee = Math.round(unitPrice * SERVICE_FEE_RATE * 100) / 100;
    const total = unitPrice + fee;

    const setSummary = (key, value) => {
      const el = document.querySelector(`[data-summary="${key}"]`);
      if (el) el.textContent = value;
    };

    setSummary('event', data.title);
    setSummary('venue', data.venue);
    setSummary('time', `${data.date} · ${data.time.split(' (')[0]}`);
    setSummary('tier', tierName);
    setSummary('price', formatMoney(unitPrice));
    setSummary('fee', formatMoney(fee));
    setSummary('total', formatMoney(total));

    if (seatZoneLabel) {
      const strong = document.createElement('strong');
      strong.textContent = data.title;
      seatZoneLabel.replaceChildren(
        strong,
        document.createElement('br'),
        document.createTextNode(`${data.venue} · ${tierName} Zone Ready (Interactive seat map mounts in Level 4)`)
      );
    }

    bookingSteps.forEach((step) => {
      if (step.dataset.step === '2') {
        step.setAttribute('aria-current', 'step');
      } else {
        step.removeAttribute('aria-current');
      }
    });

    if (confirmBookingBtn) {
      confirmBookingBtn.disabled = false;
      confirmBookingBtn.textContent = `Continue · ${formatMoney(total)}`;
    }

    const bookingSection = document.getElementById('booking');
    if (bookingSection) {
      bookingSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    showToast(`Selected "${data.title}" (${tierName} · $${unitPrice}).`);
  }

  function applyFiltersAndSort() {
    const queryLower = state.query.trim().toLowerCase();

    // Update category button pressed states in both bars
    categoryTabs.forEach((tab) => {
      tab.setAttribute('aria-pressed', String(tab.dataset.category === state.category));
    });
    heroFilterChips.forEach((chip) => {
      chip.setAttribute('aria-pressed', String(chip.dataset.filterCategory === state.category));
    });

    // Sort cards inside grid
    let sortedCards = originalOrder.slice();
    if (state.sort === 'date-asc') {
      sortedCards.sort((a, b) => a.dataset.sortDate.localeCompare(b.dataset.sortDate));
    } else if (state.sort === 'price-asc') {
      sortedCards.sort((a, b) => Number(a.dataset.priceStandard) - Number(b.dataset.priceStandard));
    } else if (state.sort === 'price-desc') {
      sortedCards.sort((a, b) => Number(b.dataset.priceStandard) - Number(a.dataset.priceStandard));
    }
    if (eventGrid) {
      sortedCards.forEach((card) => eventGrid.appendChild(card));
    }

    // Filter visibility
    let visibleCount = 0;
    sortedCards.forEach((card) => {
      const catOk = state.category === 'all' || card.dataset.eventCategory === state.category;
      const dateOk = state.dateBucket === 'any' || card.dataset.dateBucket === state.dateBucket;

      const price = Number(card.dataset.priceStandard || 0);
      let priceOk = true;
      if (state.priceRange === 'under-30') priceOk = price < 30;
      else if (state.priceRange === '30-60') priceOk = price >= 30 && price <= 60;
      else if (state.priceRange === '60-plus') priceOk = price > 60;

      const searchable = `${card.dataset.eventTitle} ${card.dataset.eventVenue} ${card.dataset.eventCategory} ${card.dataset.eventSummary}`.toLowerCase();
      const queryOk = !queryLower || searchable.includes(queryLower);

      const visible = catOk && dateOk && priceOk && queryOk;
      card.hidden = !visible;
      if (visible) visibleCount += 1;
    });

    if (resultCount) {
      resultCount.textContent = visibleCount === 1 ? 'Showing 1 event' : `Showing ${visibleCount} events`;
    }
    if (emptyState) {
      emptyState.hidden = visibleCount !== 0;
    }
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
    showToast('Filters reset. Showing all 9 events.');
  }

  // Event card actions
  eventCards.forEach((card) => {
    const detailsBtn = card.querySelector('[data-hook="open-details"]');
    const bookBtn = card.querySelector('[data-hook="book-ticket"]');

    if (detailsBtn) {
      detailsBtn.addEventListener('click', () => openDetailsModal(card, detailsBtn));
    }
    if (bookBtn) {
      bookBtn.addEventListener('click', () => loadEventIntoBooking(card, 'Standard'));
    }
  });

  // Modal tier selection & controls
  modalTierButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.selectedTier = btn.dataset.tier || 'Standard';
      if (state.activeCard) {
        updateModalTiers(readCardData(state.activeCard));
      }
    });
  });

  modalCloseButtons.forEach((btn) => btn.addEventListener('click', closeDetailsModal));

  if (modal) {
    // Close when clicking native dialog backdrop
    modal.addEventListener('click', (event) => {
      if (event.target === modal) closeDetailsModal();
    });
    modal.addEventListener('cancel', (event) => {
      event.preventDefault();
      closeDetailsModal();
    });
  }

  if (modalBookBtn) {
    modalBookBtn.addEventListener('click', () => {
      closeDetailsModal();
      loadEventIntoBooking(state.activeCard, state.selectedTier);
    });
  }

  if (spotlightOpenModalBtn) {
    spotlightOpenModalBtn.addEventListener('click', () => openDetailsModal(state.activeCard, spotlightOpenModalBtn));
  }

  if (spotlightBookBtn) {
    spotlightBookBtn.addEventListener('click', () => loadEventIntoBooking(state.activeCard, 'Standard'));
  }

  // Filtering listeners
  categoryTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      state.category = tab.dataset.category || 'all';
      applyFiltersAndSort();
    });
  });

  heroFilterChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      state.category = chip.dataset.filterCategory || 'all';
      applyFiltersAndSort();
      const eventsSection = document.getElementById('events');
      if (eventsSection && window.scrollY < 100 && window.innerWidth <= 960) {
        eventsSection.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  footerFilterLinks.forEach((link) => {
    link.addEventListener('click', () => {
      state.category = link.dataset.footerFilter || 'all';
      applyFiltersAndSort();
    });
  });

  if (dateSelect) {
    dateSelect.addEventListener('change', () => {
      state.dateBucket = dateSelect.value;
      applyFiltersAndSort();
    });
  }

  if (priceSelect) {
    priceSelect.addEventListener('change', () => {
      state.priceRange = priceSelect.value;
      applyFiltersAndSort();
    });
  }

  if (sortSelect) {
    sortSelect.addEventListener('change', () => {
      state.sort = sortSelect.value;
      applyFiltersAndSort();
    });
  }

  if (searchInput) {
    searchInput.addEventListener('input', () => {
      state.query = searchInput.value;
      applyFiltersAndSort();
    });
  }

  if (searchForm) {
    searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      state.query = searchInput ? searchInput.value : '';
      applyFiltersAndSort();
      document.getElementById('events')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  resetButtons.forEach((btn) => btn.addEventListener('click', resetAllFilters));

  // Mobile Menu Progressive Enhancement
  if (navToggle && navMenu) {
    navMenu.dataset.enhanced = 'true';
    navMenu.dataset.open = 'false';

    navToggle.addEventListener('click', () => {
      const nextOpen = navMenu.dataset.open !== 'true';
      navMenu.dataset.open = String(nextOpen);
      navToggle.setAttribute('aria-expanded', String(nextOpen));
    });

    navMenu.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => {
        navMenu.dataset.open = 'false';
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // Booking checkout placeholder feedback
  if (confirmBookingBtn) {
    confirmBookingBtn.addEventListener('click', () => {
      showToast('Checkout flow will connect in Level 4 (Interactive Seat Selection).');
    });
  }

  // Newsletter placeholder feedback
  if (newsletterForm) {
    newsletterForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const emailField = newsletterForm.querySelector('input[type="email"]');
      if (emailField && emailField.value.trim()) {
        showToast(`Alerts enabled for ${emailField.value.trim()} (demo placeholder).`);
        newsletterForm.reset();
      }
    });
  }

  // Initialize default spotlight card
  if (state.activeCard) {
    syncSpotlight(state.activeCard);
  }
})();
