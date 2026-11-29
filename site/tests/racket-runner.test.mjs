import assert from 'node:assert/strict';
import http from 'node:http';
import fs from 'node:fs/promises';
import { test } from 'node:test';
import { handleRacketRequest, runRacket, validateCode } from '../racket-runner.mjs';

test('accepts course dialects and rejects unsupported or oversized source', () => {
  assert.equal(validateCode('#lang plai-typed\n(+ 2 3)'), true);
  assert.equal(validateCode('#lang racket\n(+ 2 3)'), true);
  assert.equal(validateCode('#lang racket/base\n(+ 2 3)'), true);
  assert.equal(validateCode('#lang racket/gui\n(+ 2 3)'), false);
  assert.equal(validateCode('(+ 2 3)'), false);
  assert.equal(validateCode('#lang racket\n' + 'x'.repeat(65536)), false);
});

test('local runner rejects cross-origin requests and enforces opt-in', async () => {
  let calls = 0;
  let enabled = false;
  const server = http.createServer((req, res) =>
    handleRacketRequest(req, res, {
      enabled,
      runner: async () => {
        calls++;
        return { exitCode: 0, stdout: '5\n', stderr: '', error: null };
      },
    }),
  );
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const post = (requestOrigin, code = '#lang racket\n(+ 2 3)') =>
    fetch(origin, {
      method: 'POST',
      headers: { Origin: requestOrigin, 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    });
  try {
    assert.equal((await (await fetch(origin)).json()).enabled, false);
    assert.equal((await post(origin)).status, 403);
    enabled = true;
    assert.equal((await post('https://example.org')).status, 403);
    assert.equal((await post(origin, '#lang unknown\n1')).status, 400);
    assert.equal(calls, 0);
    const result = await post(origin);
    assert.equal(result.status, 200);
    assert.equal((await result.json()).stdout, '5\n');
    assert.equal(calls, 1);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('real Racket runtime: course modules, test cases and errors', {
  skip: process.env.NOTEBOOK_RACKET_TEST !== '1',
  timeout: 90000,
}, async () => {
  const notes = await fs.readFile(
    new URL('../../content/notes/理论/Programming Languages/3. Lecture 3.md', import.meta.url),
    'utf8',
  );
  const blocks = [...notes.matchAll(/^~~~racket\n([\s\S]*?)^~~~$/gm)].map((match) => match[1]);
  const modules = blocks.filter((code) => code.startsWith('#lang plai-typed') && code.trim().split('\n').length > 2);
  assert.equal(modules.length, 2);
  const basics = await runRacket(modules[0]);
  assert.equal(basics.exitCode, 0, JSON.stringify(basics));
  const cases = blocks.find((code) => code.startsWith("(test (parse '7)"));
  assert.ok(cases);
  const arithmetic = await runRacket(modules[1] + '\n' + cases + "\n(eval (parse '(+ 2 (* 3 4))))\n");
  assert.equal(arithmetic.exitCode, 0, JSON.stringify(arithmetic));
  assert.match(arithmetic.stdout, /\b14\b/);
  assert.match(arithmetic.stdout, /good/);
  assert.doesNotMatch(arithmetic.stdout + arithmetic.stderr, /\bbad\b|exception/);
  const normal = await runRacket('#lang racket\n(+ 2 3)\n');
  assert.equal(normal.exitCode, 0, JSON.stringify(normal));
  assert.equal(normal.stdout.trim(), '5');
  const bad = await runRacket('#lang plai-typed\n(+ 3 "hello")\n');
  assert.notEqual(bad.exitCode, 0);
  assert.match(bad.stderr, /type|number|string/i);
});
