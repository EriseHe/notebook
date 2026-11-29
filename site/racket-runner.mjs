import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';

const MAX_CODE = 64 * 1024;
const MAX_OUTPUT = 64 * 1024;
const TIMEOUT = 15000;
const IMAGE = 'notebook-racket:local';
let busy = false;

function reply(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  response.end(JSON.stringify(body));
}

export function validateCode(code) {
  return (
    typeof code === 'string' &&
    Buffer.byteLength(code) <= MAX_CODE &&
    /^#lang[ \t]+(?:racket(?:\/base)?|plai-typed)[ \t]*\r?\n/.test(code)
  );
}

export function runRacket(code) {
  if (!validateCode(code)) return Promise.reject(new Error('Invalid Racket module.'));
  return new Promise((resolve) => {
    const name = 'notebook-racket-' + randomUUID();
    const args = [
      'run',
      '--rm',
      '--interactive',
      '--pull=never',
      '--name',
      name,
      '--network=none',
      '--log-driver=none',
      '--read-only',
      '--tmpfs',
      '/tmp:rw,nosuid,nodev,mode=1777,size=32m',
      '--memory=512m',
      '--memory-swap=512m',
      '--cpus=1',
      '--pids-limit=64',
      '--cap-drop=ALL',
      '--security-opt=no-new-privileges',
      '--user=65534:65534',
      '--env=HOME=/tmp',
      IMAGE,
      '/bin/sh',
      '-c',
      'cat > /tmp/program.rkt && exec timeout -s KILL 10s racket /tmp/program.rkt',
    ];
    const child = spawn('docker', args, { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
    const stdout = [];
    const stderr = [];
    let size = 0;
    let failure = '';
    let settled = false;
    let timer;

    function finish(exitCode) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({
        exitCode,
        stdout: Buffer.concat(stdout).toString('utf8'),
        stderr: Buffer.concat(stderr).toString('utf8'),
        error: failure || null,
      });
    }

    function abort(message) {
      if (settled || failure) return;
      failure = message;
      child.kill('SIGKILL');
      const cleanup = spawn('docker', ['rm', '-f', name], {
        stdio: 'ignore',
        windowsHide: true,
      });
      cleanup.on('error', () => {});
      const cleanupTimer = setTimeout(() => cleanup.kill('SIGKILL'), 2000);
      cleanup.on('close', () => clearTimeout(cleanupTimer));
      finish(null);
    }

    function capture(chunk, target) {
      if (settled) return;
      const available = MAX_OUTPUT - size;
      if (available > 0) target.push(chunk.subarray(0, available));
      size += chunk.length;
      if (size > MAX_OUTPUT) abort('Output exceeded 64 KiB.');
    }

    child.stdout.on('data', (chunk) => capture(chunk, stdout));
    child.stderr.on('data', (chunk) => capture(chunk, stderr));
    child.stdin.on('error', () => {});
    child.on('error', () => {
      failure = 'Docker is unavailable. Install/start Docker and build the local image.';
      finish(null);
    });
    child.on('close', (exitCode) => {
      if (exitCode === 137 || exitCode === 124) failure = 'Time or memory limit exceeded.';
      if (exitCode === 125 && !failure)
        failure = 'Docker could not start the local image. Check the error output and setup.';
      finish(exitCode);
    });
    timer = setTimeout(() => abort('Execution timed out.'), TIMEOUT);
    child.stdin.end(code);
  });
}

async function readBody(request) {
  // Allow JSON escaping overhead without permitting an unbounded request.
  const limit = MAX_CODE * 6 + 1024;
  const chunks = [];
  let bytes = 0;
  for await (const chunk of request) {
    bytes += chunk.length;
    if (bytes > limit) throw new Error('Request is too large.');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export async function handleRacketRequest(request, response, options = {}) {
  const enabled = options.enabled ?? process.env.NOTEBOOK_RACKET === '1';
  const runner = options.runner ?? runRacket;
  const host = request.headers.host;
  const port = request.socket.localPort;
  const allowedHosts = [`127.0.0.1:${port}`, `localhost:${port}`];
  if (!allowedHosts.includes(host)) {
    reply(response, 403, { error: 'Local preview only.' });
    return;
  }
  if (request.method === 'GET') {
    reply(response, 200, { enabled });
    return;
  }
  if (request.method !== 'POST') {
    reply(response, 405, { error: 'Method not allowed.' });
    return;
  }
  if (!enabled) {
    reply(response, 403, { error: 'Enable the local Racket runner first.' });
    return;
  }
  // Reject cross-origin requests, DNS rebinding and simple cross-site form submissions.
  if (
    request.headers.origin !== `http://${host}` ||
    !/^application\/json(?:\s*;|$)/i.test(request.headers['content-type'] || '')
  ) {
    reply(response, 403, { error: 'Same-origin JSON requests only.' });
    return;
  }
  if (busy) {
    reply(response, 429, { error: 'Another program is running.' });
    return;
  }
  busy = true;
  request.setTimeout(5000, () => request.destroy());
  try {
    let body;
    try {
      body = await readBody(request);
    } catch {
      if (!response.destroyed) reply(response, 400, { error: 'Invalid or oversized JSON request.' });
      return;
    }
    if (!validateCode(body?.code)) {
      reply(response, 400, { error: 'Use #lang racket, racket/base or plai-typed; maximum 64 KiB.' });
      return;
    }
    request.setTimeout(0);
    const result = await runner(body.code);
    if (!response.destroyed) reply(response, 200, result);
  } catch {
    if (!response.destroyed) reply(response, 500, { error: 'Runner failed.' });
  } finally {
    busy = false;
    request.setTimeout(0);
  }
}
