# Racket on the Notebook

Open **Edit and run Racket** beneath an independent teaching module or the complete arithmetic interpreter in Lecture 3. Use Run or Ctrl/Command + Enter. Reset restores the code from the note and clears the output. Reset also cancels an active run. The arithmetic module defines an interpreter. Append the examples from Section 3.5 to exercise it.

In an Obsidian note, add the YAML property `racket-runner: true` to enable editors for complete fenced `racket` modules declaring `#lang plai-typed`, `#lang racket`, or `#lang racket/base`. Snippets retain their ordinary code formatting. Editor changes live in the current page. The note stays editable in Markdown as before.

## Architecture

GitHub Pages serves the reader and the runtime files. A browser worker uses [v86](https://github.com/copy/v86) to boot a minimal 32-bit Linux guest with the genuine Racket BC 7.9 executable from Debian. The BC build is small enough to download on demand and uses the official Racket compiler and runtime. The guest includes the headless Racket core and the libraries needed by PLAI-Typed. Graphical packages, a package manager service, and installation of additional libraries are outside this runner’s scope.

The worker fetches the six runtime source files of [upstream PLAI-Typed](https://github.com/mflatt/plai-typed/tree/07fd70cdf2678bc27e4d95346a7d5a2906410f99) directly from GitHub at a pinned commit, without credentials or a referrer. It verifies each SHA-256 hash before loading the compiler. The first run downloads roughly 21 MiB of runtime assets and compiles the package. The page reuses the verified package and its compiled bytecode in memory on subsequent runs. Every submitted module gets a new guest and process. The submission and its results stay in the browser.

The guest runs the program as UID 65534 with no host-mounted filesystem or network relay. The worker accepts bounded responses over an emulated serial port. The editor renders all output as text. One execution can run per page. Limits are 64 KiB of UTF-8 source, 64 KiB of combined output, 256 MiB of guest RAM, and 8 MiB of writable scratch space. The guest limits open files and processes. The page terminates the worker after 180 seconds of preparation or 60 seconds of execution, whichever stage expires. Preparation includes download, Linux boot, and first-time package compilation.

### Remote hosting options

| Option | Tradeoff |
| --- | --- |
| GitHub Pages + browser worker | Runs actual Racket within the visitor’s browser. Uses the existing site deployment, with no separate execution infrastructure or per-run server costs. First use is slower and requires WebAssembly, workers, and access to GitHub’s raw asset host. |
| Google Cloud Run with a fresh nested sandbox per request | Runs native Racket at server speed. Preview sandboxes block outbound traffic by default. A public API would need a billing-backed project, request quotas, bounded concurrency, and a deployment check for isolation and egress. Free-tier usage still permits charges above the allowance. [Sandbox docs](https://docs.cloud.google.com/run/docs/code-execution) · [Pricing](https://cloud.google.com/run/pricing) |
| Cloudflare Containers | Can run native Racket in a separately hosted service. The container product starts on Workers Paid and would still need an isolation and abuse-control design for public submissions. [Pricing](https://developers.cloudflare.com/containers/platform/pricing/) |
| A browser language subset | Libraries such as WebRacket target a subset of Racket. The lecture modules need the upstream PLAI-Typed reader, macros, and typechecker. [WebRacket](https://github.com/soegaard/webracket) |

The browser worker avoids a public submission endpoint and lets the existing GitHub Pages deployment serve this feature. The previous opt-in Docker endpoint and its image were removed. The Docker CI failure was caused by optional documentation setup requiring SQLite. [Failed runtime job](https://github.com/EriseHe/notebook/actions/runs/46231896170/job/141249320780)

## Local verification

```sh
npm ci
npm run setup
npm run format:check
npm test
npm run test:browser
npm run test:racket
```

The build downloads and verifies pinned guest components on the first build containing an opt-in note. The download cache lives in `.tools/racket-downloads/`. Builds publish the guest and emulator assets alongside existing reader assets. The Racket test runs against the built website and asserts the exact SHA-256 digests of both archived originals and checks that the full arithmetic interpreter in Lecture 3 is unchanged. Set `NOTEBOOK_LECTURE_DIR` to the directory containing the originals to also compare the files directly. Set `BROWSER_NAME=firefox` and `BROWSER_PATH` to select a local Firefox. The GitHub Actions matrix covers Chrome and Firefox.

The suite exercises both originals, every Section 3.5 test, the result `14` for `(+ 2 (* 3 4))`, compile and runtime errors, absent output, keyboard execution, mobile layout, cancellation and reset, output escaping, network isolation, and the source, output, memory, and execution-time limits.

## Runtime sources

The runtime pins and verification digests are in `site/racket/build-runtime.mjs` and `site/assets/racket/worker.mjs`. The deployed runtime’s [source notices](../site/assets/racket/SOURCES.txt) identify the redistributed components.
