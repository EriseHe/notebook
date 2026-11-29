import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { createHash } from 'node:crypto';
import puppeteer from 'puppeteer';
import { repoRoot } from '../build.mjs';
import { startServer } from '../server.mjs';
import { encodePath } from '../content.mjs';

const lecture = 'content/notes/理论/Programming Languages/3. Lecture 3';
const notes = (await fs.readFile(path.join(repoRoot, lecture + '.md'), 'utf8')).replace(/\r\n/g, '\n');
const blocks = Array.from(notes.matchAll(/^~~~racket\n([\s\S]*?)^~~~$/gm), (match) => match[1]);
const modules = blocks.filter((code) => /^#lang plai-typed\n[\s\S]*\S/.test(code));
assert.ok(modules.length > 2, 'The note contains independent teaching modules and the complete interpreter');
const interpreterIndex = modules.length - 1;
const originals = [
  ['lecture3a.rkt', 'a2d15b1ace9dae4f1dc044920fdc23b6f4d1069dea37ad9d6d6f2602c8670ddb'],
  ['lecture3b.rkt', '3e0811251cc1f5b9336738a3a0b248bcae729cd33de3d3720ef3a1f519c116a6'],
];
const sourceModules = await Promise.all(
  originals.map(([name]) =>
    fs.readFile(path.join(repoRoot, 'docs/lecture-sources/programming-languages', name), 'utf8'),
  ),
);
for (const [index, [name, expected]] of originals.entries()) {
  assert.equal(createHash('sha256').update(sourceModules[index]).digest('hex'), expected, name);
  if (process.env.NOTEBOOK_LECTURE_DIR) {
    const source = await fs.readFile(path.join(process.env.NOTEBOOK_LECTURE_DIR, name), 'utf8');
    assert.equal(source, sourceModules[index], name);
  }
}

assert.equal(modules[interpreterIndex], sourceModules[1], 'The complete interpreter remains unchanged');

const preview = await startServer({ outputDir: path.join(repoRoot, '.quiet-reader/dist'), port: 0 });
let browser;
try {
  browser = await puppeteer.launch({
    browser: process.env.BROWSER_NAME || 'chrome',
    executablePath: process.env.BROWSER_PATH || undefined,
    headless: true,
    args: process.env.CI && process.env.BROWSER_NAME !== 'firefox' ? ['--no-sandbox'] : [],
  });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('response', (response) => {
    if (response.url().startsWith(preview.url) && response.status() >= 400)
      errors.push(`${response.status()} ${response.url()}`);
  });
  await page.setViewport({ width: 390, height: 844 });
  await page.goto(preview.url + encodePath(lecture + '.html'));
  const cells = await page.$$('.racket-runner');
  assert.equal(cells.length, modules.length, 'Each complete teaching module is editable');

  const checkedCell = (index, selector) =>
    `.racket-runner textarea[aria-label="Racket module ${index + 1}"]${selector}`;
  const edit = (index, source) =>
    page.$eval(
      checkedCell(index, ''),
      (editor, text) => {
        editor.value = text;
      },
      source,
    );
  const read = (index) => cells[index].$eval('textarea', (editor) => editor.value);
  const output = (index) => cells[index].$eval('.racket-runner-output', (node) => node.textContent);
  const status = (index) => cells[index].$eval('[role="status"]', (node) => node.textContent);
  const button = (index, name) =>
    cells[index].$eval(`button:nth-child(${name === 'Run' ? 1 : 2})`, (node) => node.click());

  async function waitFor(index, expected) {
    await page.waitForFunction(
      (i) => !document.querySelectorAll('.racket-runner button:first-child')[i].disabled,
      { timeout: 250000 },
      index,
    );
    const text = await output(index);
    assert.equal(await status(index), expected, text);
    return text;
  }

  async function run(index, source, expected = 'Finished', keyboard = false) {
    const start = Date.now();
    await edit(index, source);
    if (keyboard) {
      await cells[index].$eval('textarea', (editor) => editor.focus());
      await page.keyboard.down('Control');
      await page.keyboard.press('Enter');
      await page.keyboard.up('Control');
    } else await button(index, 'Run');
    const result = await waitFor(index, expected);
    console.log(`${expected} in ${((Date.now() - start) / 1000).toFixed(1)}s`);
    return result;
  }

  for (const [index, handle] of cells.entries()) {
    await handle.$eval('summary', (summary) => summary.click());
    assert.equal((await read(index)).trimEnd(), modules[index].trimEnd());
    assert.ok(await handle.$eval('textarea', (node) => node.getBoundingClientRect().right <= innerWidth));
  }
  assert.equal(await cells[0].$eval('pre', (node) => getComputedStyle(node).display), 'none');

  assert.equal(await run(0, modules[0]), '3\n7\n"hello"\n');
  assert.match(await run(0, sourceModules[0]), /^3\n7\n"hello"[\s\S]*'#\(1 2\)[\s\S]*#<procedure:map>/);
  assert.equal(await run(interpreterIndex, modules[interpreterIndex]), '(No output)');
  const cases = blocks.find((code) => code.startsWith("(test (parse '7)"));
  assert.ok(cases);
  const tested = await run(
    interpreterIndex,
    modules[interpreterIndex] + '\n' + cases + "\n(eval (parse '(+ 2 (* 3 4))))\n",
    'Finished',
    true,
  );
  assert.match(tested, /^14$/m);
  assert.equal((tested.match(/^good /gm) || []).length, (cases.match(/^\(test /gm) || []).length);
  assert.doesNotMatch(tested, /\bbad\b|exception/);

  await button(interpreterIndex, 'Reset');
  assert.equal((await read(interpreterIndex)).trimEnd(), modules[interpreterIndex].trimEnd());
  assert.equal(await status(interpreterIndex), 'Ready');
  assert.equal(await cells[interpreterIndex].$eval('pre', (node) => node.hidden), true);

  assert.match(await run(0, '#lang plai-typed\n(+ 3 "hello")', 'Execution failed'), /typecheck failed/i);
  assert.match(
    await run(0, '#lang racket\n(error "example runtime error")', 'Execution failed'),
    /example runtime error/,
  );
  assert.match(await run(0, '#lang racket/base\n(display "<img src=x />")'), /<img src=x \/>/);
  assert.equal(await cells[0].$eval('pre', (node) => node.childElementCount), 0);
  assert.match(await run(0, '#lang racket\n' + 'x'.repeat(65536), 'Input error'), /64 KiB/);

  await edit(0, '#lang racket\n(let loop () (loop))');
  await button(0, 'Run');
  assert.equal(await cells[1].$eval('button', (node) => node.disabled), true);
  await button(0, 'Reset');
  assert.equal(await cells[1].$eval('button', (node) => node.disabled), false);
  assert.equal((await read(0)).trimEnd(), modules[0].trimEnd());
  assert.equal(await status(0), 'Ready');

  assert.match(
    await run(0, '#lang racket\n(display (make-string 80000 #\\x))', 'Limit reached'),
    /Output exceeded/,
  );
  assert.match(await run(0, '#lang racket\n(let loop () (loop))', 'Limit reached'), /timed out/);
  assert.match(
    await run(0, '#lang racket\n(void (make-bytes (* 300 1024 1024) 1))', 'Limit reached'),
    /available resources|timed out/,
  );
  assert.match(
    await run(0, '#lang racket\n(require racket/tcp)\n(tcp-connect "192.0.2.1" 443)', 'Execution failed'),
    /network is unreachable|connect failed/i,
  );
  assert.equal(await run(0, '#lang racket\n(+ 2 3)'), '5\n');
  assert.deepEqual(errors, []);
  const artifacts = path.join(repoRoot, '.preview-artifacts');
  await fs.mkdir(artifacts, { recursive: true });
  await cells[0].screenshot({ path: path.join(artifacts, 'racket-mobile.png') });
  console.log(`Racket browser checks passed in ${await browser.version()}.`);
} finally {
  if (browser) await browser.close();
  await preview.close();
}
