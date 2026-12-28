import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { WebSocket } from 'ws';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const SERVER_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let child;
let baseUrl;
const sockets = new Set();

async function freePort() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const { port } = server.address();
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  return port;
}

async function waitForServer() {
  const deadline = Date.now() + 10_000;
  let lastError;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${baseUrl}/health`);
      if (response.ok) return await response.json();
    } catch (error) { lastError = error; }
    await delay(100);
  }
  throw new Error(`Arena server did not become ready: ${lastError ?? 'health timeout'}`);
}

function connect() {
  const socket = new WebSocket(`${baseUrl.replace(/^http/, 'ws')}/ws`);
  sockets.add(socket);
  socket.on('close', () => sockets.delete(socket));
  return once(socket, 'open').then(() => socket);
}

function waitForType(socket, type, timeoutMs = 4000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      socket.off('message', onMessage);
      reject(new Error(`Timed out waiting for WebSocket message: ${type}`));
    }, timeoutMs);
    function onMessage(raw) {
      let message;
      try { message = JSON.parse(raw.toString()); } catch { return; }
      if (message.type !== type) return;
      clearTimeout(timer);
      socket.off('message', onMessage);
      resolve(message);
    }
    socket.on('message', onMessage);
  });
}

function sendAndWait(socket, payload, type) {
  const response = waitForType(socket, type);
  socket.send(JSON.stringify(payload));
  return response;
}

before(async () => {
  const port = await freePort();
  baseUrl = `http://127.0.0.1:${port}`;
  child = spawn(process.execPath, ['src/index.js'], {
    cwd: SERVER_DIR,
    env: { ...process.env, PORT: String(port) },
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  let stderr = '';
  child.stderr.setEncoding('utf8');
  child.stderr.on('data', (chunk) => { stderr += chunk; });
  try {
    await waitForServer();
  } catch (error) {
    child.kill('SIGKILL');
    throw new Error(`${error.message}\n${stderr}`);
  }
});

after(async () => {
  for (const socket of sockets) socket.terminate();
  if (child && child.exitCode === null) {
    const exited = once(child, 'exit');
    child.kill('SIGTERM');
    await Promise.race([exited, delay(3000).then(() => child.kill('SIGKILL'))]);
  }
});

test('health endpoint reports the running arena process', async () => {
  const response = await fetch(`${baseUrl}/health`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const body = await response.json();
  assert.deepEqual({ ok: body.ok, service: body.service }, {
    ok: true,
    service: 'neon-ascendant-arena',
  });
  assert.equal(typeof body.queued, 'number');
  assert.equal(typeof body.rooms, 'number');
});

test('two WebSocket clients match, receive authoritative state, and report a forfeit', async () => {
  const first = await connect();
  const firstQueued = sendAndWait(first, { type: 'join', name: 'First' }, 'queued');
  const queued = await firstQueued;
  assert.equal(queued.position, 1);
  assert.equal(queued.timeoutSeconds, 60);

  const second = await connect();
  const firstMatched = waitForType(first, 'matched');
  const firstState = waitForType(first, 'state');
  const secondMatched = sendAndWait(second, { type: 'join', name: 'Second' }, 'matched');
  const [matchA, matchB] = await Promise.all([firstMatched, secondMatched]);
  assert.equal(matchA.roomId, matchB.roomId);
  assert.notEqual(matchA.playerId, matchB.playerId);
  assert.equal(matchA.players.length, 2);
  assert.equal(matchB.timeLeft, 120);

  await firstState;

  const forfeitResult = waitForType(first, 'result');
  const left = sendAndWait(second, { type: 'leave' }, 'left');
  await Promise.all([forfeitResult, left]);
  assert.equal(first.readyState, WebSocket.OPEN);
  first.close();
  second.close();
});

test('unknown HTTP routes return a clean 404 response', async () => {
  const response = await fetch(`${baseUrl}/not-a-route`);
  assert.equal(response.status, 404);
  assert.deepEqual(await response.json(), { error: 'not_found' });
});
