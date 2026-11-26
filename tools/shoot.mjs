// Hearth & Ledger — tools/shoot.mjs
// Takes the entry's screenshots: starts serve.ts on a scratch port, drives a
// headless Chrome over the DevTools protocol, and writes the JPEGs listed in
// shots.json into screenshots/. Every shot is a real render of the site's own
// code; the tool fails loudly on a page error, an oversized file or a frame
// that does not match the viewport it was asked for.
//
//   node tools/shoot.mjs
// CHROME_BIN names the browser when the usual places do not hold one.

import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repo = fileURLToPath(new URL('..', import.meta.url));
const SERVER_PORT = 8137;
const CDP_PORT = 9337;
const MAX_BYTES = 256 * 1024;

function findChrome() {
  const candidates = [
    process.env.CHROME_BIN,
    join(homedir(), 'tools', 'chrome-headless-shell-linux64', 'chrome-headless-shell'),
    join(homedir(), '.cache', 'google-chrome-for-testing-headless', 'chrome-headless-shell'),
    '/usr/bin/google-chrome',
    '/usr/bin/chromium'
  ].filter(Boolean);
  for (const path of candidates) if (existsSync(path)) return path;
  const onPath = spawnSync('which', ['google-chrome', 'chromium'], { encoding: 'utf8' }).stdout.trim().split('\n')[0];
  if (onPath) return onPath;
  throw new Error('no Chrome found: set CHROME_BIN to a Chrome or chrome-headless-shell binary');
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForHttp(url, tries = 60) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json().catch(() => ({}));
    } catch { /* not up yet */ }
    await sleep(250);
  }
  throw new Error('never came up: ' + url);
}

/* A minimal DevTools-protocol client over the browser websocket. */
function cdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const listeners = [];
    ws.addEventListener('message', (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve: ok, reject: fail } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) fail(new Error(msg.error.message));
        else ok(msg.result);
      } else if (msg.method) {
        for (const fn of listeners) fn(msg);
      }
    });
    ws.addEventListener('open', () => {
      resolve({
        send(method, params = {}, sessionId) {
          const id = nextId++;
          return new Promise((ok, fail) => {
            pending.set(id, { resolve: ok, reject: fail });
            ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
          });
        },
        on(fn) { listeners.push(fn); },
        close() { ws.close(); }
      });
    });
    ws.addEventListener('error', reject);
  });
}

/* Width and height out of a JPEG's start-of-frame marker, so the tool can
   prove each shot is the size shots.json asked for. */
function jpegSize(buf) {
  let i = 2;
  while (i < buf.length - 9) {
    if (buf[i] !== 0xff) { i++; continue; }
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xc3) {
      return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error('no size marker in JPEG');
}

async function main() {
  const shots = JSON.parse(readFileSync(join(repo, 'shots.json'), 'utf8'));
  const chrome = findChrome();

  const server = spawn('node', [join(repo, 'serve.ts'), '--port', String(SERVER_PORT)], { stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless', '--no-sandbox', '--disable-gpu', '--hide-scrollbars',
    '--force-device-scale-factor=1', '--remote-debugging-port=' + CDP_PORT,
    '--user-data-dir=' + join(repo, 'tools', '.chrome-profile'),
    'about:blank'
  ], { stdio: 'ignore' });

  try {
    await waitForHttp(`http://127.0.0.1:${SERVER_PORT}/`);
    const version = await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/version`);
    const cdp = await cdpClient(version.webSocketDebuggerUrl);

    const { targetId } = await cdp.send('Target.createTarget', { url: 'about:blank' });
    const { sessionId } = await cdp.send('Target.attachToTarget', { targetId, flatten: true });
    await cdp.send('Page.enable', {}, sessionId);
    await cdp.send('Runtime.enable', {}, sessionId);
    await cdp.send('Log.enable', {}, sessionId);

    const pageErrors = [];
    let loaded = null;
    cdp.on((msg) => {
      if (msg.sessionId !== sessionId) return;
      if (msg.method === 'Page.loadEventFired') loaded && loaded();
      if (msg.method === 'Runtime.exceptionThrown') {
        pageErrors.push(msg.params.exceptionDetails.text + ' ' + (msg.params.exceptionDetails.exception?.description ?? ''));
      }
      if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
        pageErrors.push('log: ' + msg.params.entry.text);
      }
    });

    for (const shot of shots) {
      const { width, height } = shot.viewport;
      await cdp.send('Emulation.setDeviceMetricsOverride',
        { width, height, deviceScaleFactor: 1, mobile: width < 500 }, sessionId);
      const loadWait = new Promise((r) => { loaded = r; });
      await cdp.send('Page.navigate', { url: `http://127.0.0.1:${SERVER_PORT}/${shot.path}` }, sessionId);
      // A move between hash routes is a same-page navigation and fires no
      // load event; the view draws itself on hashchange, so a short wait is
      // as good as the event there. Full loads resolve on the event itself.
      await Promise.race([loadWait, sleep(1800)]);
      await sleep(450); // let the view draw and the ring chart settle

      let quality = 85;
      let data = null;
      for (;;) {
        const shot1 = await cdp.send('Page.captureScreenshot',
          { format: 'jpeg', quality, captureBeyondViewport: false }, sessionId);
        data = Buffer.from(shot1.data, 'base64');
        if (data.length <= MAX_BYTES || quality <= 45) break;
        quality -= 15;
      }
      if (data.length > MAX_BYTES) throw new Error(`${shot.file}: ${data.length} bytes, over the 256 KiB cap`);
      const size = jpegSize(data);
      if (size.width !== width || size.height !== height) {
        throw new Error(`${shot.file}: rendered ${size.width}x${size.height}, wanted ${width}x${height}`);
      }
      writeFileSync(join(repo, 'screenshots', shot.file), data);
      console.log(`${shot.file}: ${size.width}x${size.height}, ${data.length} bytes, jpeg q${quality}`);
    }

    cdp.close();
    if (pageErrors.length) throw new Error('page errors:\n' + pageErrors.join('\n'));
    console.log('all shots rendered with no page errors');
  } finally {
    browser.kill('SIGKILL');
    server.kill('SIGKILL');
  }
}

main().catch((err) => { console.error(err.message); process.exit(1); });
