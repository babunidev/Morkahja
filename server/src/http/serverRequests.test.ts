import assert from 'node:assert/strict';
import { spawn, type ChildProcess } from 'node:child_process';
import { connect, createServer, type AddressInfo } from 'node:net';
import { networkInterfaces } from 'node:os';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

// The real server process, as the proxy meets it.
const serverDir = fileURLToPath(new URL('../..', import.meta.url));
const MARKER = 'private-body-marker';
let server: ChildProcess;
let port = 0;
let log = '';

function start(env: Record<string, string>): ChildProcess {
  const child = spawn(process.execPath, ['--import', 'tsx', 'src/server.ts'], {
    cwd: serverDir,
    env: { ...process.env, MORKAHJA_API_HOST: '', ...env },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  child.stdout!.on('data', (chunk) => { log += chunk; });
  child.stderr!.on('data', (chunk) => { log += chunk; });
  return child;
}

async function freePort(): Promise<number> {
  const probe = createServer();
  await new Promise<void>((resolve) => { probe.listen(0, '127.0.0.1', resolve); });
  const { port: free } = probe.address() as AddressInfo;
  await new Promise((resolve) => { probe.close(resolve); });
  return free;
}

function reachable(host: string): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host, port, timeout: 2000 });
    const done = (ok: boolean) => { socket.destroy(); resolve(ok); };
    socket.once('connect', () => done(true)).once('error', () => done(false)).once('timeout', () => done(false));
  });
}

function post(path: string, body?: string, headers: Record<string, string> = { 'Content-Type': 'application/json' }): Promise<Response> {
  return fetch(`http://127.0.0.1:${port}${path}`, { method: 'POST', body, headers });
}

before(async () => {
  port = await freePort();
  server = start({ PORT: String(port) });
  for (let i = 0; i < 240 && !(await reachable('127.0.0.1')); i++) {
    assert.equal(server.exitCode, null, log);
    await new Promise((resolve) => { setTimeout(resolve, 250); });
  }
});

after(() => { server.kill(); });

test('listens on loopback only by default', async () => {
  assert.equal(await reachable('127.0.0.1'), true, log);
  const outside = Object.values(networkInterfaces()).flat()
    .find((entry) => entry && entry.family === 'IPv4' && !entry.internal);
  if (outside) {
    assert.equal(await reachable(outside.address), false);
  }
});

test('unreadable requests get a 4xx and their body is not logged', async () => {
  const cases: Array<[string, number, Promise<Response>]> = [
    ['broken JSON', 400, post('/session/bootstrap', `{"${MARKER}": `)],
    ['not an object', 400, post('/session/bootstrap', `"${MARKER}"`)],
    ['too large', 413, post('/session/bootstrap', JSON.stringify({ value: MARKER.repeat(4000) }))],
    ['too large webhook', 413, post('/stripe/webhook', JSON.stringify({ value: MARKER.repeat(10_000) }))],
    ['compressed', 415, post('/session/bootstrap', MARKER, { 'Content-Type': 'application/json', 'Content-Encoding': 'gzip' })],
    ['unknown charset', 415, post('/session/bootstrap', `{"a":"${MARKER}"}`, { 'Content-Type': 'application/json; charset=none' })],
    ['no body', 400, post('/session/bootstrap')],
    ['other content type', 400, post('/session/bootstrap', MARKER, { 'Content-Type': 'text/plain' })],
  ];
  for (const [name, status, request] of cases) {
    const response = await request;
    const text = await response.text();
    assert.equal(response.status, status, `${name}: ${text}`);
    assert.equal(typeof JSON.parse(text).error, 'string', name);
    assert.ok(!text.includes(MARKER), name);
  }
  assert.equal((await fetch(`http://127.0.0.1:${port}/health`)).status, 200);
  assert.ok(log.includes('[POST /session/bootstrap 400] Unreadable request refused'), log);
  assert.ok(!log.includes(MARKER), 'a request body reached the log');
});

test('the process ends when it cannot listen', async () => {
  const second = start({ PORT: String(port) });
  const code = await new Promise((resolve) => { second.once('exit', resolve); });
  assert.equal(code, 1);
});
