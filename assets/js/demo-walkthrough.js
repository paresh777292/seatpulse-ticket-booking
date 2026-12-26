/* ============================================================================
   SeatPulse — Optional Demo Walkthrough Helper (assets/js/demo-walkthrough.js)
   Activation: ONLY activates when `?demo=1` is present in the URL.
               Normal user sessions exit immediately on line 1 with zero DOM,
               style, or state side effects.
   Optional URL flags:
     - ?demo=1           Enable walkthrough overlay & controls
     - ?demo=1&autostart=0  Show floating controls in Paused state initially
     - ?demo=1&loop=1    Automatically replay after the outro hold
   Global API (for Playwright/Puppeteer deterministic recording):
     - window.__SeatPulseDemo = { pause, resume, restart, exit, getState }
   ============================================================================ */

(() => {
  'use strict';

  const params = new URLSearchParams(window.location.search);
  if (params.get('demo') !== '1') return;

  const autoStart = params.get('autostart') !== '0';
  const shouldLoop = params.get('loop') === '1';

  // --------------------------------------------------------------------------
  // Scoped Styles (injected ONLY when ?demo=1)
  // --------------------------------------------------------------------------
  const styleEl = document.createElement('style');
  styleEl.id = 'sp-demo-styles';
  styleEl.textContent = `
    .sp-demo-highlight {
      outline: 2px solid #3B55E6 !important;
      outline-offset: 4px !important;
      box-shadow: 0 0 0 6px rgba(59, 85, 230, 0.22) !important;
      transition: outline-color 220ms ease, box-shadow 220ms ease !important;
    }

    .sp-demo-hud {
      position: fixed;
      left: 16px;
      right: 16px;
      bottom: 16px;
      z-index: 9999;
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px 16px;
      max-width: 960px;
      margin-inline: auto;
      padding: 12px 16px;
      background-color: rgba(10, 16, 32, 0.94);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid rgba(242, 245, 255, 0.18);
      border-radius: 16px;
      box-shadow: 0 20px 50px -16px rgba(0, 0, 0, 0.9);
      color: #F2F5FF;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      font-size: 14px;
      line-height: 1.4;
      pointer-events: auto;
    }

    .sp-demo-progress {
      position: absolute;
      top: 0;
      left: 14px;
      right: 14px;
      height: 3px;
      border-radius: 9999px;
      background-color: rgba(242, 245, 255, 0.1);
      overflow: hidden;
    }

    .sp-demo-progress-bar {
      height: 100%;
      width: 0%;
      background-color: #3B55E6;
      transition: width 260ms ease;
    }

    .sp-demo-caption {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: 1 1 260px;
      min-width: 0;
    }

    .sp-demo-step {
      flex-shrink: 0;
      padding: 3px 9px;
      border-radius: 9999px;
      background-color: rgba(59, 85, 230, 0.24);
      border: 1px solid rgba(59, 85, 230, 0.55);
      color: #F2F5FF;
      font-size: 12px;
      font-weight: 700;
      font-variant-numeric: tabular-nums;
    }

    .sp-demo-text {
      display: flex;
      flex-direction: column;
      gap: 1px;
      min-width: 0;
    }

    .sp-demo-text strong {
      font-size: 14px;
      font-weight: 700;
      color: #F2F5FF;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sp-demo-text span {
      font-size: 13px;
      color: #AEB8D0;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .sp-demo-controls {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
    }

    .sp-demo-btn {
      min-height: 36px;
      padding: 0 12px;
      border-radius: 9999px;
      border: 1px solid rgba(242, 245, 255, 0.2);
      background-color: #121A2E;
      color: #F2F5FF;
      font: inherit;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      transition: background-color 140ms ease, border-color 140ms ease;
    }

    .sp-demo-btn:hover {
      background-color: #1A243D;
      border-color: rgba(242, 245, 255, 0.36);
    }

    .sp-demo-btn:focus-visible {
      outline: 2px solid #F2F5FF;
      outline-offset: 2px;
    }

    .sp-demo-btn--primary {
      background-color: #3B55E6;
      border-color: #3B55E6;
    }

    .sp-demo-btn--primary:hover {
      background-color: #4B64F0;
      border-color: #4B64F0;
    }

    /* Lift production toasts above the floating demo HUD while ?demo=1 is active */
    .ui-toast {
      bottom: 96px !important;
    }

    @media (max-width: 600px) {
      .ui-toast {
        bottom: 156px !important;
      }

      .sp-demo-hud {
        left: 10px;
        right: 10px;
        bottom: 10px;
        padding: 10px 12px;
        gap: 10px;
      }

      .sp-demo-text span {
        white-space: normal;
      }

      .sp-demo-controls {
        width: 100%;
        justify-content: flex-end;
      }

      .sp-demo-btn {
        min-height: 40px;
        flex: 1 1 0%;
      }
    }
  `;
  document.head.appendChild(styleEl);

  // --------------------------------------------------------------------------
  // Floating HUD (Caption + Progress + Pause / Restart / Exit)
  // --------------------------------------------------------------------------
  const hud = document.createElement('div');
  hud.className = 'sp-demo-hud';
  hud.setAttribute('role', 'region');
  hud.setAttribute('aria-label', 'SeatPulse demo walkthrough controls');

  const progressTrack = document.createElement('div');
  progressTrack.className = 'sp-demo-progress';
  const progressBar = document.createElement('div');
  progressBar.className = 'sp-demo-progress-bar';
  progressTrack.appendChild(progressBar);

  const caption = document.createElement('div');
  caption.className = 'sp-demo-caption';
  const stepBadge = document.createElement('span');
  stepBadge.className = 'sp-demo-step';
  stepBadge.textContent = '01 / 10';
  const textWrap = document.createElement('div');
  textWrap.className = 'sp-demo-text';
  const captionTitle = document.createElement('strong');
  captionTitle.textContent = 'SeatPulse Demo';
  const captionBody = document.createElement('span');
  captionBody.textContent = 'Preparing walkthrough...';
  textWrap.append(captionTitle, captionBody);
  caption.append(stepBadge, textWrap);

  const controls = document.createElement('div');
  controls.className = 'sp-demo-controls';

  const pauseBtn = document.createElement('button');
  pauseBtn.type = 'button';
  pauseBtn.className = 'sp-demo-btn sp-demo-btn--primary';
  pauseBtn.textContent = autoStart ? 'Pause' : 'Resume';
  pauseBtn.setAttribute('aria-pressed', String(!autoStart));

  const restartBtn = document.createElement('button');
  restartBtn.type = 'button';
  restartBtn.className = 'sp-demo-btn';
  restartBtn.textContent = 'Restart';

  const exitBtn = document.createElement('button');
  exitBtn.type = 'button';
  exitBtn.className = 'sp-demo-btn';
  exitBtn.textContent = 'Exit';

  controls.append(pauseBtn, restartBtn, exitBtn);
  hud.append(progressTrack, caption, controls);
  document.body.appendChild(hud);

  // --------------------------------------------------------------------------
  // Runtime State & Pause-Aware Helpers
  // --------------------------------------------------------------------------
  let runId = 0;
  let paused = !autoStart;
  let exited = false;
  let isComplete = false;
  let currentStepIndex = 0;
  let activeHighlight = null;

  const TOTAL_STEPS = 10;

  function highlight(el) {
    if (activeHighlight) {
      activeHighlight.classList.remove('sp-demo-highlight');
      activeHighlight = null;
    }
    if (el) {
      el.classList.add('sp-demo-highlight');
      activeHighlight = el;
    }
  }

  function setCaption(stepNum, title, body) {
    currentStepIndex = stepNum;
    const padded = String(stepNum).padStart(2, '0');
    const totalPadded = String(TOTAL_STEPS).padStart(2, '0');
    stepBadge.textContent = `${padded} / ${totalPadded}`;
    captionTitle.textContent = title;
    captionBody.textContent = body;
    progressBar.style.width = `${Math.round((stepNum / TOTAL_STEPS) * 100)}%`;
  }

  function isCancelled(id) {
    return exited || id !== runId;
  }

  async function wait(ms, id) {
    let remaining = ms;
    while (remaining > 0) {
      if (isCancelled(id)) return false;
      const slice = Math.min(60, remaining);
      await new Promise((resolve) => window.setTimeout(resolve, slice));
      if (!paused) remaining -= slice;
    }
    return !isCancelled(id);
  }

  async function typeText(inputEl, text, id, perCharMs = 65) {
    if (!inputEl) return false;
    inputEl.value = '';
    inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    for (let i = 0; i < text.length; i += 1) {
      if (!(await wait(perCharMs, id))) return false;
      inputEl.value += text[i];
      inputEl.dispatchEvent(new Event('input', { bubbles: true }));
    }
    inputEl.dispatchEvent(new Event('blur', { bubbles: true }));
    return true;
  }

  function scrollToEl(el, block = 'start') {
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block });
  }

  function resetAppToStart() {
    highlight(null);

    // Close any open modal or drawer
    const detailsModal = document.getElementById('event-details-modal');
    if (detailsModal?.open) detailsModal.close();
    const infoModal = document.getElementById('info-notice-modal');
    if (infoModal?.open) infoModal.close();
    const profileClose = document.querySelector('[data-hook="close-profile-drawer"]');
    const profileDrawer = document.getElementById('profile-drawer');
    if (profileDrawer && !profileDrawer.hidden) profileClose?.click();

    // Reset filters, search & booking (qty, tier, errors, and step state)
    document.querySelector('[data-hook="reset-filters-inline"]')?.click();
    const bookAnother = document.querySelector('[data-hook="book-another"]');
    if (bookAnother) {
      bookAnother.click();
      document.activeElement?.blur?.();
    }

    const searchInput = document.getElementById('site-search-input');
    if (searchInput) {
      searchInput.value = '';
      searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  // --------------------------------------------------------------------------
  // Deterministic Storyboard (10 scenes, ~38 seconds total)
  // --------------------------------------------------------------------------
  async function runStoryboard() {
    const id = ++runId;
    isComplete = false;
    resetAppToStart();

    // Wait briefly so frame 1 settles cleanly
    if (!(await wait(700, id))) return;

    // Step 1: Floating header & featured hero
    setCaption(1, 'SeatPulse', 'Floating glass navigation and featured event hero in ₹.');
    highlight(document.querySelector('.site-header'));
    if (!(await wait(2400, id))) return;
    highlight(document.querySelector('.hero-split'));
    if (!(await wait(2400, id))) return;

    // Step 2: Movies category filter
    const eventsSection = document.getElementById('events');
    scrollToEl(eventsSection, 'start');
    if (!(await wait(900, id))) return;

    setCaption(2, 'Filter: Movies', 'Instant category filtering across 3 movie premieres.');
    const moviesTab = document.querySelector('[data-category="movies"]');
    moviesTab?.click();
    highlight(document.querySelector('[data-hook="category-tabs"]'));
    if (!(await wait(2200, id))) return;

    // Step 3: Concerts category filter
    setCaption(3, 'Filter: Concerts', 'Live concert listings with distinct category accents.');
    document.querySelector('[data-category="concerts"]')?.click();
    if (!(await wait(2200, id))) return;

    // Step 4: Sports category filter
    setCaption(4, 'Filter: Sports', 'Stadium matches and night races with availability badges.');
    document.querySelector('[data-category="sports"]')?.click();
    if (!(await wait(2200, id))) return;

    // Step 5: Live search
    document.querySelector('[data-category="all"]')?.click();
    setCaption(5, 'Live Search', 'Real-time filtering by event title, venue, or category.');
    const searchInput = document.getElementById('site-search-input');
    highlight(document.querySelector('.site-search'));
    if (!(await typeText(searchInput, 'Neon Symphony', id, 70))) return;
    if (!(await wait(2100, id))) return;
    if (!(await typeText(searchInput, '', id, 25))) return;
    if (!(await wait(700, id))) return;

    // Step 6: Event Detail Modal
    setCaption(6, 'Event Details Modal', 'Click any card to inspect venue details and ₹ seating tiers.');
    const concertCard = document.querySelector('.event-card[data-event-id="con-01"]');
    highlight(concertCard);
    if (!(await wait(1100, id))) return;
    highlight(null);
    concertCard?.click();
    if (!(await wait(2200, id))) return;
    document.querySelector('[data-modal-tier="Premium"]')?.click();
    if (!(await wait(1600, id))) return;
    document.querySelector('[data-hook="close-modal"]')?.click();
    if (!(await wait(700, id))) return;

    // Step 7: Spotlight section & tier selection
    const spotlight = document.getElementById('event-preview');
    scrollToEl(spotlight, 'start');
    setCaption(7, 'Spotlight Pricing', 'Compare Standard (₹1,499), Premium (₹2,999), and VIP Pass (₹5,499).');
    highlight(spotlight);
    if (!(await wait(1500, id))) return;
    document.querySelector('[data-spotlight-tier="VIP Pass"]')?.click();
    if (!(await wait(2200, id))) return;

    // Step 8: Booking Step 1 + Live Ticket Stub (8% service fee)
    setCaption(8, 'Ticket Stub Pricing', 'Live calculation: 2 × VIP Pass (₹10,998) + 8% fee (₹880) = ₹11,878.');
    document.querySelector('[data-hook="spotlight-book-btn"]')?.click();
    if (!(await wait(1100, id))) return;
    document.querySelector('[data-hook="qty-increment"]')?.click();
    highlight(document.querySelector('[data-hook="ticket-stub"]'));
    if (!(await wait(3200, id))) return;

    // Step 9: Booking Step 2 — Your details
    setCaption(9, '3-Step Booking', 'Step 2 validates name & email while keeping entered data intact.');
    document.querySelector('[data-hook="step1-next"]')?.click();
    highlight(document.getElementById('booking-step-2'));
    if (!(await wait(600, id))) return;
    if (!(await typeText(document.getElementById('booking-name'), 'Priya Nair', id, 65))) return;
    if (!(await typeText(document.getElementById('booking-email'), 'priya@example.com', id, 55))) return;
    if (!(await wait(1500, id))) return;

    // Step 10: Booking Step 3 — Confirmation
    setCaption(10, 'Confirmation', 'Instant booking reference — Demo only. No payment is taken.');
    document.querySelector('[data-hook="submit-booking-btn"]')?.click();
    highlight(document.getElementById('booking-confirmation'));
    if (!(await wait(3800, id))) return;

    highlight(null);
    isComplete = true;

    if (shouldLoop && !exited && id === runId) {
      runStoryboard();
    }
  }

  // --------------------------------------------------------------------------
  // Controls & Keyboard Shortcuts
  // --------------------------------------------------------------------------
  function togglePause() {
    paused = !paused;
    pauseBtn.textContent = paused ? 'Resume' : 'Pause';
    pauseBtn.setAttribute('aria-pressed', String(paused));
  }

  function exitDemo() {
    exited = true;
    runId += 1;
    highlight(null);
    hud.remove();
    styleEl.remove();
    document.removeEventListener('keydown', onKeyDown);

    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('demo');
    cleanUrl.searchParams.delete('autostart');
    cleanUrl.searchParams.delete('loop');
    window.history.replaceState({}, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
  }

  function onKeyDown(event) {
    // Do not hijack typing inside inputs
    const tag = event.target?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

    if (event.key === 'Escape') {
      const openModal = document.querySelector('dialog[open]');
      if (!openModal) exitDemo();
    } else if (event.key === ' ') {
      event.preventDefault();
      togglePause();
    } else if (event.key === 'r' || event.key === 'R') {
      paused = false;
      pauseBtn.textContent = 'Pause';
      pauseBtn.setAttribute('aria-pressed', 'false');
      runStoryboard();
    }
  }

  pauseBtn.addEventListener('click', togglePause);
  restartBtn.addEventListener('click', () => {
    paused = false;
    pauseBtn.textContent = 'Pause';
    pauseBtn.setAttribute('aria-pressed', 'false');
    runStoryboard();
  });
  exitBtn.addEventListener('click', exitDemo);
  document.addEventListener('keydown', onKeyDown);

  // Public automation API for Playwright / Puppeteer
  window.__SeatPulseDemo = {
    pause: () => { if (!paused) togglePause(); },
    resume: () => { if (paused) togglePause(); },
    restart: () => {
      paused = false;
      pauseBtn.textContent = 'Pause';
      pauseBtn.setAttribute('aria-pressed', 'false');
      runStoryboard();
    },
    exit: exitDemo,
    getState: () => ({ paused, exited, isComplete, currentStepIndex, totalSteps: TOTAL_STEPS })
  };

  // Start walkthrough automatically (unless ?autostart=0)
  runStoryboard();
})();
