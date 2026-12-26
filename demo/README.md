# SeatPulse Demo Video Workflow & Presentation Assets

Non-intrusive, deterministic recording setup for **SeatPulse** (Movie, Concert & Sports Tickets). Normal user sessions are **100% untouched** unless `?demo=1` is present in the URL.

---

## 1. Interactive Preview (Zero Setup)

Open SeatPulse directly in any browser with the demo flag:

```text
index.html?demo=1
```

Optional flags:
- `index.html?demo=1&autostart=0` — loads paused so you can frame your recorder first
- `index.html?demo=1&loop=1` — continuously replays the walkthrough (great for kiosk / booth loops)

Keyboard controls (when not typing inside a form input):
- **`Space`** — Pause / Resume
- **`R`** — Restart from Scene 1
- **`Esc`** — Exit demo mode (closes any open modal first)

---

## 2. Deterministic Storyboard (~38 seconds)

| Scene | Approx. Time | Showcase | Key Values / UI State |
| --- | --- | --- | --- |
| 01 | `00:00 – 00:06` | Floating glass header & featured hero | `Neon Symphony Live 2027` · `From ₹1,499` |
| 02 | `00:06 – 00:09` | Category filter: **Movies (3)** | Orbit, Clapperboard & Compass artwork |
| 03 | `00:09 – 00:11` | Category filter: **Concerts (3)** | Equalizer, Vinyl & Studio Microphone |
| 04 | `00:11 – 00:13` | Category filter: **Sports (3)** | Pitch, Basketball & Checkered Track |
| 05 | `00:13 – 00:17` | Live search typing `"Neon Symphony"` | Instant title/venue/category filtering |
| 06 | `00:17 – 00:23` | Event Detail Modal (`con-01`) | `21:9` banner, `Premium ₹2,999` tier |
| 07 | `00:23 – 00:26` | Spotlight pricing section | `Standard ₹1,499` / `Premium ₹2,999` / **`VIP Pass ₹5,499`** |
| 08 | `00:26 – 00:31` | Booking Step 1 + **Ticket stub** | `2 × VIP Pass`: `₹10,998` + `8%` fee `₹880` = **`₹11,878`** |
| 09 | `00:31 – 00:34` | Booking Step 2 — validation & details | `Priya Nair` · `priya@example.com` |
| 10 | `00:34 – 00:38` | Booking Step 3 — confirmation | `SP-XXXXXX` · `"Demo only. No payment is taken."` |

Pre-timed closed captions are ready in [seatpulse-demo.srt](./seatpulse-demo.srt).

---

## 3. Automated Recording (`record-demo.mjs`)

To keep the SeatPulse front end **zero-dependency**, install Playwright in a temporary folder or global tools directory (not required for running `index.html`):

```powershell
# Optional Windows installs (PowerShell)
winget install Gyan.FFmpeg

# In a separate tooling directory (or temporary folder):
npm install -D playwright
npx playwright install chromium
```

Run the recorder from the project root:

```powershell
# Export both 16:9 (LinkedIn/portfolio) and 9:16 (Reels/Shorts)
node demo/record-demo.mjs --format=both

# Or export a single cut
node demo/record-demo.mjs --format=16x9
node demo/record-demo.mjs --format=9x16
```

Outputs are saved in `demo/out/`:
- `seatpulse-demo-16x9.webm` → `seatpulse-demo-16x9.mp4` (`1920×1080`, 30fps, H.264 `yuv420p`)
- `seatpulse-demo-9x16.webm` → `seatpulse-demo-9x16.mp4` (`1080×1920`, 30fps, H.264 `yuv420p`)

---

## 4. FFmpeg Post-Production Recipes

If FFmpeg wasn't installed during capture, run these manually against the `.webm` files:

### 16:9 LinkedIn / Portfolio Master (`1920×1080` MP4)
```powershell
ffmpeg -y -i demo/out/seatpulse-demo-16x9.webm `
  -vf "scale=1920:1080:flags=lanczos,fps=30,format=yuv420p" `
  -c:v libx264 -preset slow -crf 18 -movflags +faststart `
  demo/out/seatpulse-demo-16x9.mp4
```

### 9:16 Reels / Shorts Vertical Cut (`1080×1920` MP4)
```powershell
ffmpeg -y -i demo/out/seatpulse-demo-9x16.webm `
  -vf "scale=1080:1920:flags=lanczos,fps=30,format=yuv420p" `
  -c:v libx264 -preset slow -crf 18 -movflags +faststart `
  demo/out/seatpulse-demo-9x16.mp4
```

### Optional: Burned-In SRT Captions
```powershell
ffmpeg -y -i demo/out/seatpulse-demo-16x9.mp4 `
  -vf "subtitles=demo/seatpulse-demo.srt:force_style='FontName=Inter,FontSize=20,PrimaryColour=&H00FFF5F2,BackColour=&H990A1020,BorderStyle=3,MarginV=36'" `
  -c:v libx264 -crf 19 -movflags +faststart `
  demo/out/seatpulse-demo-16x9-captioned.mp4
```

### Extract Poster Thumbnail (Scene 1 Hero Frame)
```powershell
ffmpeg -y -ss 00:00:02 -i demo/out/seatpulse-demo-16x9.mp4 -frames:v 1 demo/out/seatpulse-poster.png
```

### Lightweight README / Portfolio GIF Preview
```powershell
ffmpeg -y -t 10 -i demo/out/seatpulse-demo-16x9.mp4 `
  -vf "fps=12,scale=960:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse" `
  demo/out/seatpulse-preview.gif
```

---

## 5. Presentation Copy (Ready to Post)

### LinkedIn / Portfolio Description (16:9)
> Built **SeatPulse** — a fast, dark-mode front-end ticket booking app for **movies, concerts, and sports** using pure HTML5, CSS custom properties, and vanilla JavaScript (zero frameworks, zero CDNs for assets).
>
> Highlights:
> - Floating glass navigation with active scroll-spy & slide-over profile/filter drawer
> - Instant live search, sorting & category filters across 9 bespoke event cards
> - Native accessible `<dialog>` modals with keyboard `Tab` trapping, `Esc` close & focus return
> - 3-step booking flow preserving form data when navigating Back, with inline client-side validation
> - Perforated **Ticket stub** order summary with live `₹` (`en-IN`) totals + `8%` service fee
>
> Built with **Sysslan IT Solutions** (`@sysslan-it-solutions`). Demo only — no real payment is processed.

### Reels / Shorts Caption (9:16)
> Smooth dark-mode ticketing UI built in pure HTML, CSS & JS 🎟️  
> Live search • Category filters • 3-step booking • Perforated `₹` Ticket stub with 8% fee.  
> `#webdev #frontend #uidesign #javascript #seatpulse`

### Video Alt Text
> Screen recording of the SeatPulse dark-mode web app showing the floating header, Neon Symphony Live 2027 hero, category filtering across Movies, Concerts, and Sports, live search, the Event Details modal, ₹ pricing tiers, a 3-step booking form with inline validation, and a live perforated Ticket stub calculating Subtotal ₹10,998 plus 8% service fee ₹880 for a Total of ₹11,878, ending on the confirmation card.
