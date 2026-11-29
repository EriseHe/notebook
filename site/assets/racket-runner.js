(() => {
  const script = document.currentScript;
  const endpoint = new URL('../api/racket', script.src);
  const article = document.getElementById('article-body');
  if (!article) return;

  const make = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const modules = [...article.querySelectorAll('pre')]
    .filter(
      (pre) =>
        pre.matches('.racket, .sourceCode.racket') ||
        pre.querySelector('code.racket') ||
        pre.parentElement?.matches('.racket'),
    )
    .map((pre) => ({ pre, code: pre.querySelector('code')?.textContent || pre.textContent }))
    .filter(({ code }) => /^#lang[ \t]+(?:racket(?:\/base)?|plai-typed)[ \t]*\r?\n[\s\S]*\S/.test(code));
  if (!modules.length) return;

  const banner = make('p', 'racket-runner-note');
  article.prepend(banner);

  function explain(message) {
    banner.textContent = message;
  }

  async function initialize() {
    if (!['127.0.0.1', 'localhost'].includes(location.hostname)) {
      explain('Racket execution is available only in the opt-in local preview. The published site is read-only.');
      return;
    }
    try {
      const response = await fetch(endpoint, { cache: 'no-store' });
      const status = await response.json();
      if (!response.ok || !status.enabled) {
        explain('Racket runner disabled. See docs/racket-runner.md for local setup.');
        return;
      }
    } catch {
      explain('Local Racket runner unavailable.');
      return;
    }
    explain('Edit and run complete Racket modules below. Each run starts a fresh process; snippets do not share definitions.');
    modules.forEach(({ pre, code }, index) => {
      const details = make('details', 'racket-runner');
      const summary = make('summary', '', 'Edit and run Racket');
      const editor = make('textarea', 'racket-editor');
      editor.value = code;
      editor.spellcheck = false;
      editor.setAttribute('aria-label', `Racket module ${index + 1}`);
      editor.setAttribute('autocapitalize', 'off');
      editor.setAttribute('autocomplete', 'off');
      editor.rows = Math.min(24, Math.max(8, code.split('\n').length));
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
      const container = pre.closest('div.sourceCode') || pre;
      container.after(details);

      async function execute() {
        if (run.disabled) return;
        run.disabled = reset.disabled = true;
        status.textContent = 'Running…';
        output.hidden = false;
        output.textContent = '';
        try {
          const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code: editor.value }),
            signal: AbortSignal.timeout(20000),
          });
          const result = await response.json();
          const sections = [];
          if (result.stdout) sections.push(result.stdout);
          if (result.stderr) sections.push('stderr:\n' + result.stderr);
          if (result.error) sections.push(result.error);
          const success = response.ok && result.exitCode === 0 && !result.error;
          status.textContent = success ? 'Finished' : 'Execution failed';
          output.textContent = sections.join('\n') || (success ? '(No output)' : 'No output received.');
        } catch {
          status.textContent = 'Connection failed';
          output.textContent = 'Could not reach the local runner or the request timed out.';
        } finally {
          run.disabled = reset.disabled = false;
        }
      }

      run.addEventListener('click', execute);
      reset.addEventListener('click', () => {
        editor.value = code;
        output.hidden = true;
        output.textContent = '';
        status.textContent = 'Ready';
      });
      editor.addEventListener('keydown', (event) => {
        if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
          event.preventDefault();
          execute();
        }
      });
    });
  }
  initialize();
})();
