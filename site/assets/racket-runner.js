(() => {
  const workerUrl = new URL('./racket/worker.mjs', document.currentScript.src);
  const article = document.getElementById('article-body');
  const moduleHeader = /^#lang[ \t]+(?:racket(?:\/base)?|plai-typed)[ \t]*(?:\n|$)/;
  const editors = [];
  let active = null;
  let compilerCache = null;

  function make(tag, className, text) {
    const element = document.createElement(tag);
    element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  function unlock() {
    clearTimeout(active.timer);
    active.worker.terminate();
    active = null;
    for (const button of editors) button.disabled = false;
  }

  for (const pre of article?.querySelectorAll('pre') ?? []) {
    if (!pre.matches('.racket') && !pre.closest('div.racket') && !pre.querySelector('code.racket')) continue;
    const code = pre.querySelector('code')?.textContent ?? pre.textContent;
    const header = code.match(moduleHeader);
    if (!header || !code.slice(header[0].length).trim()) continue;

    pre.setAttribute('data-racket-runnable', '');
    const details = make('details', 'racket-runner');
    const summary = make('summary', '', 'Edit and run Racket');
    const editor = make('textarea', 'racket-editor');
    editor.value = code;
    editor.rows = Math.min(24, Math.max(8, code.split('\n').length));
    editor.spellcheck = false;
    editor.setAttribute('aria-label', `Racket module ${editors.length + 1}`);
    editor.setAttribute('autocapitalize', 'off');
    editor.setAttribute('autocomplete', 'off');
    editor.setAttribute('wrap', 'off');

    const toolbar = make('div', 'racket-runner-toolbar');
    const run = make('button', '', 'Run');
    const reset = make('button', '', 'Reset');
    run.type = reset.type = 'button';
    const status = make('span', 'racket-runner-status', 'Ready');
    status.setAttribute('role', 'status');
    const output = make('pre', 'racket-runner-output');
    output.setAttribute('aria-label', 'Execution output');
    output.hidden = true;
    toolbar.append(run, reset, status);
    details.append(summary, editor, toolbar, output);
    (pre.closest('div.sourceCode') ?? pre).after(details);
    editors.push(run);

    function show(message, text) {
      status.textContent = message;
      output.textContent = text;
      output.hidden = !text;
    }

    function execute() {
      if (active) return;
      const source = editor.value;
      if (new TextEncoder().encode(source).length > 65536 || !moduleHeader.test(source)) {
        show('Input error', 'Use #lang racket, racket/base or plai-typed. The source limit is 64 KiB.');
        return;
      }
      let worker;
      try {
        worker = new Worker(workerUrl, { type: 'module' });
      } catch {
        show('Runner unavailable', 'This browser could not start the Racket worker.');
        return;
      }
      const job = { worker, run, timer: null };
      active = job;
      for (const button of editors) button.disabled = true;
      show(compilerCache ? 'Preparing Racket…' : 'Preparing Racket for first use…', '');

      function finish(message, text) {
        if (active !== job) return;
        unlock();
        show(message, text);
      }

      job.timer = setTimeout(
        () => finish('Limit reached', 'The Racket runtime took too long to start.'),
        180000,
      );
      worker.addEventListener('error', () =>
        finish('Runner unavailable', 'The Racket worker could not start. Reload the page and try again.'),
      );
      worker.addEventListener('message', ({ data }) => {
        if (active !== job) return;
        if (data.type === 'cache') {
          compilerCache = data.cache;
          return;
        }
        if (data.type === 'running') {
          show('Running…', '');
          clearTimeout(job.timer);
          job.timer = setTimeout(() => finish('Limit reached', 'Execution timed out.'), 60000);
          return;
        }
        if (data.type === 'error') {
          finish('Runner unavailable', data.message);
          return;
        }
        if (data.type !== 'result') return;
        const text = [data.stdout, data.stderr && 'stderr:\n' + data.stderr, data.error]
          .filter(Boolean)
          .join('\n');
        const label = data.error ? 'Limit reached' : data.exitCode === 0 ? 'Finished' : 'Execution failed';
        finish(
          label,
          text || (data.exitCode === 0 ? '(No output)' : `Racket exited with status ${data.exitCode}.`),
        );
      });
      worker.postMessage({ source, cache: compilerCache });
    }

    run.addEventListener('click', execute);
    reset.addEventListener('click', () => {
      if (active?.run === run) unlock();
      editor.value = code;
      show('Ready', '');
    });
    editor.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        execute();
      }
    });
  }

  window.addEventListener('pagehide', () => {
    if (active) {
      const button = active.run;
      unlock();
      const status = button.parentElement.querySelector('[role="status"]');
      status.textContent = 'Ready';
    }
  });
})();
