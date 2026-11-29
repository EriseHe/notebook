# Experimental Racket runner

This experiment adds an editable, executable cell to complete Racket modules on opt-in note pages. It uses the actual Racket executable, not a JavaScript approximation. It is intentionally local-only; GitHub Pages cannot run Docker or Racket, and the hosted website does not send code to localhost or any third-party service.

## Setup

Install Docker Desktop (or Docker Engine on Linux), start it, and from the repository root run:

```sh
docker build -t notebook-racket:local site/racket
npm ci
npm run setup
NOTEBOOK_RACKET=1 npm run preview
```

On PowerShell, replace the last command with:

```powershell
$env:NOTEBOOK_RACKET = '1'
npm run preview
```

Open the printed local preview URL, then Notes → 理论 → Programming Languages → Lecture 3. Open "Edit and run Racket" beneath one of the two complete modules and click Run (or Ctrl/Command + Enter). Reset restores the exact text extracted from the original code block; the Markdown is never modified. Run the original arithmetic interpreter with the additional expression `(eval (parse '(+ 2 (* 3 4))))` appended; the expected result is 14. For the full tests, copy the tests in Section 3.5 into that same editor.

Each run starts a new container and executes a standalone file. A definition in one cell is not in scope in another cell. The original arithmetic module alone may produce no output because it only defines functions. Ordinary snippets are still displayed as normal code blocks.

## Verification

```sh
npm test
NOTEBOOK_RACKET_TEST=1 node --test site/tests/racket-runner.test.mjs
```

The second command requires the built Docker image and exercises the two full lecture modules and appended tests, ordinary Racket, and a compile error. Without the environment flag, only HTTP/validation tests run. On PowerShell use `$env:NOTEBOOK_RACKET_TEST = '1'` before the command.

## Boundaries

The existing preview binds to 127.0.0.1. The execution route is off unless NOTEBOOK_RACKET=1, requires the exact loopback host and same-origin JSON for POST, and limits concurrent runs to one. The container is unprivileged, has no host mounts or network, has a read-only root and a bounded temporary filesystem, and is subject to CPU, memory, process, execution-time and output limits. Docker itself must be trusted. This is not a public multi-tenant service or a formally verified sandbox; do not expose the preview over the network or use it to execute arbitrary untrusted code. No remote credentials, API keys, or external code-execution provider are required.

To enable the editor on another note, add the YAML boolean property `racket-runner: true` and include a complete fenced Racket module starting with `#lang racket`, `#lang racket/base`, or `#lang plai-typed`. The original code is preserved for reading and copying.

To deploy a public execution service later, use a separately hosted authenticated and rate-limited execution API with an independently reviewed isolation boundary. This branch does not deploy such a service.
