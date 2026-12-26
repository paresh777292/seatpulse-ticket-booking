/**
 * Deterministic Playwright Demo Recorder for SeatPulse
 * Outputs raw WebM captures in both 16:9 (LinkedIn/portfolio) and 9:16 (Reels/Shorts).
 *
 * Prerequisites (install in a separate folder or globally so the app stays zero-dependency):
 *   npm install -D playwright
 *   npx playwright install chromium
 *
 * Usage:
 *   node demo/record-demo.mjs --format=16x9
 *   node demo/record-demo.mjs --format=9x16
 *   node demo/record-demo.mjs --format=both
 */

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const OUT_DIR = path.join(__dirname, 'out');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json'
};

const FORMATS = {
  '16x9': {
    label: 'seatpulse-demo-16x9',
    viewport: { width: 1280, height: 720 },
    outputSize: '1920x1080',
    scaleFilter: 'scale=1920:1080:flags=lanczos,fps=30,format=yuv420p'
  },
  '9x16': {
    label: 'seatpulse-demo-9x16',
    viewport: { width: 390, height: 694 },
    outputSize: '1080x1920',
    scaleFilter: 'scale=1080:1920:flags=lanczos,fps=30,format=yuv420p'
  }
};

function parseFormatArg() {
  const arg = process.argv.find((a) => a.startsWith('--format='));
  const val = arg ? arg.split('=')[1] : 'both';
  if (val === 'both') return ['16x9', '9x16'];
  if (FORMATS[val]) return [val];
  throw new Error(`Unknown --format=${val}. Use 16x9, 9x16, or both.`);
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || '/', 'http://127.0.0.1');
      let decodedPath;
      try {
        decodedPath = decodeURIComponent(reqUrl.pathname === '/' ? '/index.html' : reqUrl.pathname);
      } catch {
        res.writeHead(400);
        res.end('Bad request');
        return;
      }

      const normalized = decodedPath.replace(/^[/\\]+/, '');
      const filePath = path.resolve(ROOT_DIR, normalized);
      const rel = path.relative(ROOT_DIR, filePath);

      if (rel.startsWith('..') || path.isAbsolute(rel) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });

    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function hasFfmpeg() {
  const probe = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  return probe.status === 0;
}

function transcodeToMp4(webmPath, mp4Path, spec) {
  const result = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-i', webmPath,
      '-vf', spec.scaleFilter,
      '-c:v', 'libx264',
      '-preset', 'slow',
      '-crf', '18',
      '-movflags', '+faststart',
      mp4Path
    ],
    { stdio: 'inherit' }
  );
  return result.status === 0;
}

// Fallback completion timeout (ms). If the walkthrough exposes estimatedDurationMs,
// we compute Math.max(MIN_COMPLETION_TIMEOUT_MS, estimatedDurationMs + TIMEOUT_BUFFER_MS).
const MIN_COMPLETION_TIMEOUT_MS = 90000;
const TIMEOUT_BUFFER_MS = 45000;
const ESTIMATED_WALKTHROUGH_MS = 38100;

function computeCompletionTimeoutMs(reportedDurationMs) {
  const duration = Number.isFinite(reportedDurationMs) && reportedDurationMs > 0
    ? reportedDurationMs
    : ESTIMATED_WALKTHROUGH_MS;
  return Math.max(MIN_COMPLETION_TIMEOUT_MS, duration + TIMEOUT_BUFFER_MS);
}

async function main() {
  let playwright;
  try {
    playwright = await import('playwright');
  } catch (err) {
    if (err?.code === 'ERR_MODULE_NOT_FOUND') {
      console.error('Playwright is not installed. Run: npm install -D playwright && npx playwright install chromium');
    } else {
      console.error('Failed to load Playwright:', err?.message || err);
    }
    process.exit(1);
  }

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const selectedFormats = parseFormatArg();
  const { server, url } = await startStaticServer();
  const browser = await playwright.chromium.launch({ headless: true });
  const ffmpegAvailable = hasFfmpeg();

  try {
    for (const key of selectedFormats) {
      const spec = FORMATS[key];
      const tempDir = path.join(OUT_DIR, `_tmp-${key}`);
      fs.mkdirSync(tempDir, { recursive: true });

      console.log(`\nRecording ${key} (${spec.viewport.width}x${spec.viewport.height})...`);
      const context = await browser.newContext({
        viewport: spec.viewport,
        deviceScaleFactor: 2,
        recordVideo: {
          dir: tempDir,
          size: spec.viewport
        }
      });

      const page = await context.newPage();
      const diagnostics = { consoleErrors: [], pageErrors: [], failedRequests: [] };

      page.on('console', (msg) => {
        const type = msg.type();
        const text = msg.text();
        if (type === 'error' || type === 'warning') {
          diagnostics.consoleErrors.push(`[${type}] ${text}`);
          console.error(`[${key} console.${type}] ${text}`);
        }
      });
      page.on('pageerror', (err) => {
        const message = err?.stack || err?.message || String(err);
        diagnostics.pageErrors.push(message);
        console.error(`[${key} pageerror] ${message}`);
      });
      page.on('requestfailed', (req) => {
        const failureText = req.failure()?.errorText || 'unknown error';
        const entry = `${req.method()} ${req.url()} (${failureText})`;
        diagnostics.failedRequests.push(entry);
        console.warn(`[${key} requestfailed] ${entry}`);
      });

      let savedVideo = null;
      try {
        await page.goto(`${url}/index.html?demo=1`, { waitUntil: 'networkidle' });

        // Wait briefly for deferred demo script to register its API
        await page.waitForFunction(
          () => Boolean(window.__SeatPulseDemo && typeof window.__SeatPulseDemo.getState === 'function'),
          undefined,
          { timeout: 10000 }
        );

        const initialState = await page.evaluate(() => window.__SeatPulseDemo.getState());
        const completionTimeoutMs = computeCompletionTimeoutMs(initialState?.estimatedDurationMs);
        console.log(
          `[${key}] Walkthrough initialized (totalSteps=${initialState?.totalSteps ?? '?'}, timeout=${completionTimeoutMs}ms).`
        );

        // Playwright signature is waitForFunction(fn, arg, options) — pass undefined as arg!
        await page.waitForFunction(
          () => window.__SeatPulseDemo && window.__SeatPulseDemo.getState().isComplete === true,
          undefined,
          { timeout: completionTimeoutMs }
        );

        const finalState = await page.evaluate(() => window.__SeatPulseDemo.getState());
        console.log(`[${key}] Walkthrough completed:`, finalState);

        // Hold the final Confirmation frame briefly
        await page.waitForTimeout(800);
        savedVideo = page.video();
      } catch (err) {
        let demoState = null;
        try {
          demoState = await page.evaluate(() => window.__SeatPulseDemo?.getState?.() ?? null);
        } catch (stateErr) {
          demoState = { errorReadingState: stateErr?.message || String(stateErr) };
        }
        console.error(`[${key}] Recording failed. window.__SeatPulseDemo?.getState():`, demoState);
        console.error(`[${key}] Diagnostics summary:`, diagnostics);
        throw err;
      } finally {
        await context.close();
      }

      const rawWebm = await savedVideo.path();
      const targetWebm = path.join(OUT_DIR, `${spec.label}.webm`);
      fs.copyFileSync(rawWebm, targetWebm);
      fs.rmSync(tempDir, { recursive: true, force: true });
      console.log(`Saved WebM: ${targetWebm}`);

      if (ffmpegAvailable) {
        const targetMp4 = path.join(OUT_DIR, `${spec.label}.mp4`);
        console.log(`Transcoding ${spec.outputSize} MP4 via FFmpeg...`);
        if (transcodeToMp4(targetWebm, targetMp4, spec)) {
          console.log(`Saved MP4: ${targetMp4}`);
        }
      } else {
        console.log('FFmpeg not found — see demo/README.md for MP4 polish commands.');
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
