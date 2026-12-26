# SeatPulse — Movie, Concert & Sports Tickets

A dark-mode, zero-dependency event ticket booking front end built with semantic **HTML5**, modular **CSS3**, and vanilla **JavaScript (ES6+)** — designed to run directly over `file://` or any static HTTP server with no build step or frameworks.

> **Demo Notice:** Demo only. No payment is taken.

---

## Features

- **Floating Glass Navigation & Scroll-Spy:** Ordered `Logo → Links → Search → Profile` with a compact `SeatPulse` SVG mark and active section highlighting (`Home`, `Events`, `Booking`, `Contact`).
- **Asymmetric Split-Screen Hero:** Highlights the featured event (*Neon Symphony Live 2027*, `From ₹1,499`) alongside bespoke flat vector artwork.
- **Slide-Over Profile & Quick Filter Drawer:** Dynamic stats (`Featured Now`, `Partner Venues`, `Instant Pass Delivery`), date/price quick filters, and one-click reset.
- **Event Catalog & Live Discovery:** Responsive 3×3 grid across **9 events** (Movies, Concerts, Sports) with category accents, availability indicators (`Seats Open`, `Fast Filling`, `Only VIP left` with icons), live search, sorting, synced category tabs, and a zero-results empty state.
- **Spotlight & Accessible Details Modal:** Native `<dialog>` event details modal (`View seating and prices`) plus a 2-column `#event-preview` spotlight section comparing **Standard**, **Premium**, and **VIP Pass** tiers in `₹` (`en-IN`).
- **3-Step Booking Flow:** `Event and tickets` (`1–10` quantity stepper) → `Your details` (inline regex/length validation, preserving entered data on Back) → `Confirmation` (`SP-XXXXXX` reference).
- **Perforated Ticket Stub Summary:** Live order calculation showing **Subtotal**, **Service fee (8%)**, and **Total** in `₹`, with `"Pick an event to see your total"` before selection.
- **Accessibility & Responsiveness:** Tested across `375px`, `768px`, and `1440px` with keyboard `Tab` focus trapping, `Esc` dismissal, focus return, explicit `<label for>` associations, `44px` minimum touch targets, and `prefers-reduced-motion` support.

---

## Tech Stack

- **Markup:** Semantic HTML5 (`<header>`, `<nav>`, `<main>`, `<section>`, `<aside>`, `<dialog>`, `<footer>`)
- **Styling:** Vanilla CSS3 with custom properties (`#0A1020` background, `#121A2E` surface, `#3B55E6` primary, `#A78BFA` movies, `#F472B6` concerts, `#34D399` sports), 8px spacing scale, CSS Grid, and Flexbox
- **Logic:** Modular vanilla JavaScript (ES6+) with `Intl.NumberFormat('en-IN')` for INR formatting
- **Typography:** `Inter` and `Plus Jakarta Sans`

---

## Project Structure

```text
.
├── index.html                  # Main SeatPulse application
├── assets/
│   ├── css/
│   │   └── style.css           # Design tokens, layout, components & breakpoints
│   └── js/
│       ├── event-art.js        # 9 flat geometric SVG artworks via renderEventArt()
│       ├── validation.js       # Client-side booking form validators
│       ├── main.js             # State sync, filtering, modals, booking & ticket stub
│       ├── demo-walkthrough.js # Optional walkthrough (activates only on ?demo=1)
│       └── ui.js               # Legacy unlinked file retained for reference
├── demo/
│   ├── README.md               # Optional demo walkthrough notes & scripts
│   ├── record-demo.mjs         # Optional Playwright capture helper
│   └── seatpulse-demo.srt      # Timed subtitle cues
├── colour-picker.html          # Legacy unlinked palette utility
└── layout.css                  # Legacy unlinked layout skeleton
```

---

## Quick Start

Open `index.html` directly in any modern browser — no `npm install` or build step required.

To preview the optional interactive walkthrough without affecting normal sessions, append `?demo=1` to the URL (`index.html?demo=1`). See [demo/README.md](demo/README.md) for optional tooling details.

---

## Credits

Built with **Sysslan IT Solutions** (`@sysslan-it-solutions`).
