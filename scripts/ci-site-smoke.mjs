// CI owns one preview process for readiness, the existing HTTP smoke, and cleanup.
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { get } from 'node:http';
import { createServer } from 'node:net';
import { resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

const host = '127.0.0.1';
const port = 4173;
const url = `http://${host}:${port}`;
const scripts = JSON.parse(readFileSync('package.json', 'utf8')).scripts;
if (scripts.preview !== 'vite preview' || scripts['test:site'] !== 'node scripts/site-smoke.mjs') {
  throw new Error('CI preview or site:smoke command changed; update this harness to keep the same checks.');
}

// Refuse a pre-existing server instead of testing or terminating an unrelated process.
function assertFreePort() {
  return new Promise((ok, fail) => {
    const probe = createServer();
    probe.once('error', fail);
    probe.listen(port, host, () => probe.close(ok));
  });
}

function isHttpReady() {
  return new Promise((ok) => {
    const req = get(url, { timeout: 1000 }, (res) => {
      res.resume();
      res.on('end', () => ok(res.statusCode === 200 && /text\/html/i.test(res.headers['content-type'] ?? '')));
      res.on('error', () => ok(false));
    });
    req.on('timeout', () => req.destroy());
    req.on('error', () => ok(false));
  });
}

const running = (child) => child.pid && child.exitCode === null && child.signalCode === null;
function waitForExit(child, ms) {
  if (!running(child)) return Promise.resolve(true);
  return new Promise((ok) => {
    const finished = () => { clearTimeout(timer); ok(true); };
    const timer = setTimeout(() => { child.off('exit', finished); ok(false); }, ms);
    child.once('exit', finished);
  });
}

let server;
try {
  await assertFreePort();
  server = spawn(process.execPath, [resolve('node_modules/vite/bin/vite.js'), 'preview', '--host', host, '--port', String(port), '--strictPort'], { stdio: 'inherit' });
  let spawnError;
  server.once('error', (err) => { spawnError = err; });
  const deadline = Date.now() + 60_000;
  let ready = false;
  while (Date.now() < deadline) {
    if (spawnError) throw spawnError;
    if (!running(server)) throw new Error(`Preview stopped before readiness (${server.exitCode ?? server.signalCode}).`);
    if (await isHttpReady() && running(server)) { ready = true; break; }
    await delay(250);
  }
  if (!ready) throw new Error(`Preview did not return HTTP 200 HTML within 60 seconds: ${url}`);
  console.log(`CI preview ready: ${url}`);
  // Exactly the existing package.json test:site command, with the owned base URL.
  const result = spawnSync(process.execPath, [resolve('scripts/site-smoke.mjs'), url], { stdio: 'inherit', timeout: 180_000 });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} catch (err) {
  console.error(err);
  process.exitCode = 1;
} finally {
  if (server && running(server)) {
    server.kill();
    if (!(await waitForExit(server, 3000))) {
      server.kill('SIGKILL');
      if (!(await waitForExit(server, 3000))) {
        console.error('Owned preview process did not terminate.');
        process.exitCode = 1;
      }
    }
  }
}
