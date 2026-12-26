/* ============================================================================
   SeatPulse — Bespoke Flat Event Card Artwork (assets/js/event-art.js)
   Renders the 9 unique flat geometric vector artworks matching the user's
   uploaded reference screenshot (zero gradients, zero glow filters, file:// safe).
     - Movies:   Orbit/filmstrip (mov-01), Clapperboard (mov-02), Compass (mov-03)
     - Concerts: Equalizer (con-01), Vinyl record (con-02), Microphone (con-03)
     - Sports:   Football pitch (spt-01), Basketball (spt-02), Track curve (spt-03)
   Exposes:
     - window.renderEventArt(event, variant)  // variant: "card" | "banner"
     - window.SeatPulseArt = { renderEventArt }
   ============================================================================ */

(() => {
  'use strict';

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    Object.entries(attrs).forEach(([key, val]) => {
      el.setAttribute(key, String(val));
    });
    return el;
  }

  function addAll(parent, nodes) {
    nodes.forEach((n) => parent.appendChild(n));
  }

  const ART_BUILDERS = {
    // Movie 1: Orbital planet, dashed ring, angled orbit, filmstrip perforations
    'mov-01': (svg) => {
      addAll(svg, [
        svgEl('circle', { cx: 222, cy: 96, r: 56, fill: '#111E33' }),
        svgEl('circle', { cx: 222, cy: 96, r: 56, fill: 'none', stroke: '#3D3AF8', 'stroke-width': 3 }),
        svgEl('circle', { cx: 222, cy: 96, r: 36, fill: 'none', stroke: '#2445EB', 'stroke-width': 2, 'stroke-dasharray': '8 6' }),
        svgEl('ellipse', { cx: 222, cy: 96, rx: 82, ry: 18, fill: 'none', stroke: '#8B89FF', 'stroke-width': 2 }),
        svgEl('rect', { x: 26, y: 138, width: 96, height: 10, rx: 5, fill: '#2445EB' }),
        svgEl('rect', { x: 26, y: 156, width: 62, height: 6, rx: 3, fill: '#A5B4CB', opacity: '0.45' }),
        svgEl('rect', { x: 284, y: 20, width: 12, height: 10, rx: 2, fill: '#08111F' }),
        svgEl('rect', { x: 284, y: 40, width: 12, height: 10, rx: 2, fill: '#08111F' }),
        svgEl('rect', { x: 284, y: 60, width: 12, height: 10, rx: 2, fill: '#08111F' }),
        svgEl('rect', { x: 284, y: 130, width: 12, height: 10, rx: 2, fill: '#08111F' }),
        svgEl('rect', { x: 284, y: 150, width: 12, height: 10, rx: 2, fill: '#08111F' }),
        svgEl('rect', { x: 284, y: 170, width: 12, height: 10, rx: 2, fill: '#08111F' }),
        svgEl('circle', { cx: 88, cy: 64, r: 2.5, fill: '#F1F5F9' }),
        svgEl('circle', { cx: 122, cy: 44, r: 2, fill: '#8B89FF' }),
        svgEl('circle', { cx: 52, cy: 92, r: 2, fill: '#A5B4CB' })
      ]);
    },

    // Movie 2: Hinged striped clapperboard
    'mov-02': (svg) => {
      addAll(svg, [
        svgEl('rect', { x: 78, y: 68, width: 164, height: 92, rx: 8, fill: '#111E33', stroke: '#3D3AF8', 'stroke-width': 2.5 }),
        svgEl('polygon', { points: '74,64 238,40 242,60 78,84', fill: '#2445EB' }),
        svgEl('polygon', { points: '102,60 120,57 110,79 92,82', fill: '#F1F5F9' }),
        svgEl('polygon', { points: '148,53 166,50 156,72 138,75', fill: '#F1F5F9' }),
        svgEl('polygon', { points: '194,46 212,43 202,65 184,68', fill: '#F1F5F9' }),
        svgEl('rect', { x: 102, y: 102, width: 116, height: 8, rx: 4, fill: '#8B89FF', opacity: '0.7' }),
        svgEl('rect', { x: 102, y: 122, width: 76, height: 8, rx: 4, fill: '#A5B4CB', opacity: '0.45' })
      ]);
    },

    // Movie 3: Compass dial
    'mov-03': (svg) => {
      addAll(svg, [
        svgEl('circle', { cx: 160, cy: 100, r: 56, fill: '#111E33', stroke: '#2445EB', 'stroke-width': 3 }),
        svgEl('circle', { cx: 160, cy: 100, r: 42, fill: 'none', stroke: '#8B89FF', 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }),
        svgEl('polygon', { points: '160,48 171,100 160,152 149,100', fill: '#3D3AF8' }),
        svgEl('polygon', { points: '108,100 160,89 212,100 160,111', fill: '#F1F5F9' }),
        svgEl('circle', { cx: 160, cy: 100, r: 7, fill: '#08111F' }),
        svgEl('rect', { x: 28, y: 42, width: 40, height: 6, rx: 3, fill: '#2445EB', opacity: '0.6' }),
        svgEl('rect', { x: 252, y: 152, width: 40, height: 6, rx: 3, fill: '#8B89FF', opacity: '0.55' })
      ]);
    },

    // Concert 1: 9-bar equalizer
    'con-01': (svg) => {
      addAll(svg, [
        svgEl('rect', { x: 44, y: 122, width: 16, height: 44, rx: 4, fill: '#2445EB' }),
        svgEl('rect', { x: 72, y: 88, width: 16, height: 78, rx: 4, fill: '#3D3AF8' }),
        svgEl('rect', { x: 100, y: 56, width: 16, height: 110, rx: 4, fill: '#8B89FF' }),
        svgEl('rect', { x: 128, y: 96, width: 16, height: 70, rx: 4, fill: '#2445EB' }),
        svgEl('rect', { x: 156, y: 42, width: 16, height: 124, rx: 4, fill: '#F1F5F9' }),
        svgEl('rect', { x: 184, y: 74, width: 16, height: 92, rx: 4, fill: '#3D3AF8' }),
        svgEl('rect', { x: 212, y: 50, width: 16, height: 116, rx: 4, fill: '#8B89FF' }),
        svgEl('rect', { x: 240, y: 94, width: 16, height: 72, rx: 4, fill: '#2445EB' }),
        svgEl('rect', { x: 268, y: 118, width: 16, height: 48, rx: 4, fill: '#3D3AF8' }),
        svgEl('line', { x1: 28, y1: 176, x2: 292, y2: 176, stroke: '#A5B4CB', 'stroke-width': 2, opacity: '0.35' })
      ]);
    },

    // Concert 2: Vinyl record & tonearm
    'con-02': (svg) => {
      addAll(svg, [
        svgEl('circle', { cx: 148, cy: 100, r: 64, fill: '#08111F', stroke: '#3D3AF8', 'stroke-width': 3 }),
        svgEl('circle', { cx: 148, cy: 100, r: 46, fill: 'none', stroke: '#A5B4CB', 'stroke-width': 1, opacity: '0.28' }),
        svgEl('circle', { cx: 148, cy: 100, r: 34, fill: 'none', stroke: '#A5B4CB', 'stroke-width': 1, opacity: '0.28' }),
        svgEl('circle', { cx: 148, cy: 100, r: 22, fill: '#2445EB' }),
        svgEl('circle', { cx: 148, cy: 100, r: 6, fill: '#F1F5F9' }),
        svgEl('circle', { cx: 240, cy: 48, r: 10, fill: '#111E33', stroke: '#8B89FF', 'stroke-width': 2.5 }),
        svgEl('line', { x1: 234, y1: 56, x2: 196, y2: 124, stroke: '#F1F5F9', 'stroke-width': 4, 'stroke-linecap': 'round' }),
        svgEl('rect', { x: 188, y: 118, width: 14, height: 10, rx: 2, fill: '#3D3AF8' })
      ]);
    },

    // Concert 3: Studio condenser microphone
    'con-03': (svg) => {
      addAll(svg, [
        svgEl('circle', { cx: 160, cy: 100, r: 68, fill: 'none', stroke: '#2445EB', 'stroke-width': 2, opacity: '0.5' }),
        svgEl('circle', { cx: 160, cy: 100, r: 50, fill: 'none', stroke: '#3D3AF8', 'stroke-width': 2.5 }),
        svgEl('rect', { x: 142, y: 54, width: 36, height: 58, rx: 18, fill: '#F1F5F9' }),
        svgEl('line', { x1: 149, y1: 74, x2: 171, y2: 74, stroke: '#1B1F42', 'stroke-width': 3 }),
        svgEl('line', { x1: 149, y1: 86, x2: 171, y2: 86, stroke: '#1B1F42', 'stroke-width': 3 }),
        svgEl('path', { d: 'M128 96a32 32 0 0 0 64 0', fill: 'none', stroke: '#8B89FF', 'stroke-width': 4, 'stroke-linecap': 'round' }),
        svgEl('line', { x1: 160, y1: 128, x2: 160, y2: 152, stroke: '#8B89FF', 'stroke-width': 4 }),
        svgEl('rect', { x: 136, y: 150, width: 48, height: 8, rx: 4, fill: '#2445EB' })
      ]);
    },

    // Sport 1: Football pitch diagram
    'spt-01': (svg) => {
      addAll(svg, [
        svgEl('rect', { x: 44, y: 32, width: 232, height: 136, rx: 6, fill: '#08111F', stroke: '#2445EB', 'stroke-width': 3 }),
        svgEl('line', { x1: 160, y1: 32, x2: 160, y2: 168, stroke: '#8B89FF', 'stroke-width': 2 }),
        svgEl('circle', { cx: 160, cy: 100, r: 24, fill: 'none', stroke: '#8B89FF', 'stroke-width': 2 }),
        svgEl('circle', { cx: 160, cy: 100, r: 4, fill: '#F1F5F9' }),
        svgEl('rect', { x: 44, y: 68, width: 38, height: 64, fill: 'none', stroke: '#3D3AF8', 'stroke-width': 2 }),
        svgEl('rect', { x: 238, y: 68, width: 38, height: 64, fill: 'none', stroke: '#3D3AF8', 'stroke-width': 2 }),
        svgEl('rect', { x: 44, y: 84, width: 16, height: 32, fill: 'none', stroke: '#F1F5F9', 'stroke-width': 2 }),
        svgEl('rect', { x: 260, y: 84, width: 16, height: 32, fill: 'none', stroke: '#F1F5F9', 'stroke-width': 2 })
      ]);
    },

    // Sport 2: Basketball
    'spt-02': (svg) => {
      addAll(svg, [
        svgEl('circle', { cx: 160, cy: 100, r: 56, fill: '#2445EB' }),
        svgEl('circle', { cx: 160, cy: 100, r: 56, fill: 'none', stroke: '#F1F5F9', 'stroke-width': 2.5 }),
        svgEl('line', { x1: 104, y1: 100, x2: 216, y2: 100, stroke: '#08111F', 'stroke-width': 3.5 }),
        svgEl('line', { x1: 160, y1: 44, x2: 160, y2: 156, stroke: '#08111F', 'stroke-width': 3.5 }),
        svgEl('path', { d: 'M122 58a62 62 0 0 1 0 84', fill: 'none', stroke: '#08111F', 'stroke-width': 3.5 }),
        svgEl('path', { d: 'M198 58a62 62 0 0 0 0 84', fill: 'none', stroke: '#08111F', 'stroke-width': 3.5 }),
        svgEl('rect', { x: 44, y: 42, width: 12, height: 116, rx: 6, fill: '#3D3AF8', opacity: '0.55' }),
        svgEl('rect', { x: 264, y: 42, width: 12, height: 116, rx: 6, fill: '#8B89FF', opacity: '0.55' })
      ]);
    },

    // Sport 3: Checkered racing track curve
    'spt-03': (svg) => {
      addAll(svg, [
        svgEl('path', { d: 'M24 156 C92 156 112 68 202 68 L296 68', fill: 'none', stroke: '#08111F', 'stroke-width': 34, 'stroke-linecap': 'round' }),
        svgEl('path', { d: 'M24 156 C92 156 112 68 202 68 L296 68', fill: 'none', stroke: '#8B89FF', 'stroke-width': 2.5, 'stroke-dasharray': '10 8' }),
        svgEl('rect', { x: 196, y: 42, width: 12, height: 12, fill: '#F1F5F9' }),
        svgEl('rect', { x: 208, y: 42, width: 12, height: 12, fill: '#08111F' }),
        svgEl('rect', { x: 220, y: 42, width: 12, height: 12, fill: '#F1F5F9' }),
        svgEl('rect', { x: 196, y: 54, width: 12, height: 12, fill: '#08111F' }),
        svgEl('rect', { x: 208, y: 54, width: 12, height: 12, fill: '#F1F5F9' }),
        svgEl('rect', { x: 220, y: 54, width: 12, height: 12, fill: '#08111F' }),
        svgEl('rect', { x: 196, y: 66, width: 12, height: 12, fill: '#F1F5F9' }),
        svgEl('rect', { x: 208, y: 66, width: 12, height: 12, fill: '#08111F' }),
        svgEl('rect', { x: 220, y: 66, width: 12, height: 12, fill: '#F1F5F9' }),
        svgEl('circle', { cx: 96, cy: 126, r: 10, fill: '#2445EB' }),
        svgEl('circle', { cx: 96, cy: 126, r: 4, fill: '#F1F5F9' })
      ]);
    }
  };

  const CATEGORY_FALLBACK = {
    movies: 'mov-01',
    concerts: 'con-01',
    sports: 'spt-01'
  };

  /**
   * Render flat event artwork matching the uploaded SeatPulse reference cards.
   * Preserves optional event.image overlay with automatic error fallback.
   * @param {{ id?: string, category?: string, image?: string }} event
   * @param {'card' | 'banner'} [variant='card']
   * @returns {HTMLElement}
   */
  function renderEventArt(event, variant = 'card') {
    const safeVariant = variant === 'banner' ? 'banner' : 'card';
    const category =
      event?.category === 'movies' || event?.category === 'concerts' || event?.category === 'sports'
        ? event.category
        : 'movies';

    const builder = ART_BUILDERS[event?.id] || ART_BUILDERS[CATEGORY_FALLBACK[category]];

    const tile = document.createElement('div');
    tile.className = `sp-artwork-tile sp-artwork-tile--${category} sp-artwork-tile--${safeVariant}`;
    tile.dataset.artCategory = category;
    tile.setAttribute('aria-hidden', 'true');

    const svg = svgEl('svg', {
      class: 'sp-artwork-svg',
      viewBox: '0 0 320 200',
      preserveAspectRatio: 'xMidYMid meet',
      'aria-hidden': 'true',
      focusable: 'false'
    });
    builder(svg);
    tile.appendChild(svg);

    const imageSrc = typeof event?.image === 'string' ? event.image.trim() : '';
    if (imageSrc) {
      const img = document.createElement('img');
      img.className = 'event-art-img';
      img.src = imageSrc;
      img.alt = '';
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('error', () => {
        img.remove();
      });
      tile.appendChild(img);
    }

    return tile;
  }

  window.renderEventArt = renderEventArt;
  window.SeatPulseArt = { renderEventArt };
})();
