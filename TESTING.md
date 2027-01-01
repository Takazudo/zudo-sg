# Testing Strategy

This document maps the [zudo-test-wisdom](https://github.com/Takazudo/zudo-test-wisdom)
framework onto this repo concretely. It is the authoritative reference for what to run,
when, and why.

---

## Archetype

**SSG-emitting-runtime + static docs, pre-release.**

zudo-sg is a documentation site built with zfb 4 with zudo-react islands and zudo-wind CSS. The
generator side is CLI-shaped (T0–T1 sufficient); the emitted runtime (islands, client
router) is covered by T0 unit tests today, with L4 E2E coverage added in T1.

---

## Tiers in Use

| Tier | Status | What runs |
|------|--------|-----------|
| T0 | Active | typecheck + unit tests — inner loop, constant feedback |
| T1 | Active | PR CI gate: lint-tokens + codegen drift + typecheck + unit + root/demo/doc builds + packed consumer proofs + smoke-e2e + dist-checks |
| T2 | Not currently used | Assess a split against measured CI durations as consumer proofs grow |
| T3 | Deferred to release | see below |
| T4 | Local b4push only | convenience pre-push pass (not enforcement) |

---

## Test Levels

| Level | What | Tools | Command |
|-------|------|-------|---------|
| L1 | Unit / logic | vitest | `pnpm test:unit` |
| L4 | E2E browser smoke | Playwright | `pnpm test:e2e` |
| L5 | Visual / computed-style | `/verify-ui` skill | ad-hoc, not in CI |

---

## Commands

Use the Node 26.15.0 and pnpm 12.29.0 pins in `mise.toml` (`mise install`). Run `pnpm install --frozen-lockfile` and
`pnpm check:tooling` before pushing. This runs Oxlint and Oxfmt via the local
Vite+ CLI with task caching off. Reduce the 22-warning baseline as existing
findings are addressed. Formatting starts with the Vite and Vitest configs
and setup files to avoid rewriting legacy source. Run `pnpm fmt` to fix them.
Lefthook continues to format Markdown. `pnpm test:unit` and `pnpm test:slow`
use `vp test` with separate configurations. Keep using `pnpm dev` and
`pnpm build` for the zfb catalog.

### T0 — Inner loop (run constantly while implementing)

```bash
pnpm check                         # peer-floor gate + workspace typecheck, excluding doc/
pnpm --filter @zudo-sg/doc check   # doc/ typecheck; not part of pnpm check
pnpm test:unit                     # vitest unit tests
```

### T1 — Local pre-push gate

```bash
pnpm b4push       # runs all steps below in order
```

Steps in `scripts/run-b4push.sh`:

1. Format check (Markdown/MDX, including tracked skills) —
   `pnpm exec mdx-formatter --check '**/*.md' '**/*.mdx' '.claude/**/*.md'`
2. Design token lint — `pnpm lint:tokens`
3. Codegen drift checks — all `check:*` generators
4. Peer-floor gate and type checking — `pnpm check` (`check:peer-floors` first, then engine, initializer, root, demo-ui, and demo; not `doc/`)
5. Unit tests — `pnpm test:unit`
6. Root build — `pnpm build`
7. Demo build — `pnpm --filter @zudo-sg/demo build`
8. Link checks — root and demo output (`pnpm check:links` and `pnpm check:links:demo`)
9. HTML validation — `pnpm check:html`
10. Playwright e2e — `pnpm test:e2e` (every project in `playwright.config.ts`)
11. Documentation typecheck, build, and link check — `pnpm --filter @zudo-sg/doc check`, `pnpm build:doc`, and `pnpm check:links:doc` (`B4PUSH_SKIP_DOC=1` skips this step)
12. Manual interactive smoke (operator-driven)

The unit tests, root build, demo build, documentation build and Playwright
smoke run directly in CI and on isolated machines without a local queue.
No queue installation is needed for these b4push steps. Keep the host's
resource limits and supervision in place.

Outside CI, the script uses `HEAVY_GUARD` when set to a nonempty path, or
the first executable `scripts/heavy-guard.sh` under `~/.claude` or `~/.codex`.
A configured guard that fails to start fails the step. Only the guard emits
`heavy-guard: verdict=PASS|FAIL|ENV_SUSPECT`. A queue timeout (guard status
75) means the step never ran. The script reports a failed check and exits 1.
On `ENV_SUSPECT`, rerun once. If the step
is still red with no assertion, type or lint error, defer it to CI and
report it as deferred, never as passed. Do not tune a suite's timeouts or worker
counts to fit one machine.

### T1 — CI gate (authoritative)

The `pr-checks.yml` workflow runs on every PR targeting `main` or `base/**` and is
the single source of truth for pass/fail. Jobs cover the b4push steps and
independent packed consumer proofs:

- **lint-tokens** — `pnpm lint:tokens`
- **codegen-drift** — z-index, story registry/category, and UI/root
  token-manifest drift checks
- **typecheck** — `pnpm check` (peer-floor gate, then typecheck; does not include `doc/`)
- **unit** — `pnpm test:unit`
- **styleguide-install** — `pnpm verify:styleguide-install`: packed module-mode
  consumer outside the workspace, non-root base, browser and dev-hydration proof
- **descriptor-host-install** — `pnpm verify:descriptor-host-install`: packed
  framework-free descriptor consumer with an external preview document
- **react-descriptor-host-install** — `pnpm verify:react-descriptor-host-install`:
  packed React 19 descriptor consumer, root/non-root bases, real editor workers
  and browser lifecycle checks (20-minute job budget)
- **retained-lezer-lock** — `pnpm verify:retained-lezer-lock`: packed consumers whose
  lock keeps two copies of a CodeMirror or Lezer package highlight without
  `pnpm dedupe` (#963)
- **astro-react-install** — `pnpm verify:astro-react-install`: packed
  `create-zudo-sg --template astro-react` with the packed React and Vite adapters
- **create-zudo-sg** — `pnpm verify:create-zudo-sg`: packed initializer, generated
  consumer installation, build and dev proof
- **build** — `pnpm build` (produces and caches `dist/`)
- **build-demo** — `pnpm --filter @zudo-sg/demo build` (produces and caches
  `apps/demo/dist`), then `pnpm check:links:demo` against it
- **build-doc** — `pnpm --filter @zudo-sg/doc check`, then `pnpm build:doc`, then `pnpm check:links:doc`
- **smoke-e2e** — `pnpm test:e2e:ci` (Playwright, Chromium only; every project
  in `playwright.config.ts`; needs `build` and `build-demo`). The command does
  not pass `--reporter`. CI writes the list log plus `playwright-report/`
  (HTML, then `report.json`). A failed or cancelled job uploads that directory
  for 7 days. The test step remains the assertion result.
- **dist-checks** — `pnpm check:links` + `pnpm check:html` against `dist/`
  (needs `build`; merged into one job so both checks share a single install)

### Individual checks

```bash
pnpm check                         # peer-floor gate + workspace typecheck, excluding doc/
pnpm check:peer-floors             # first-party peer floors equal the root pins (ADR §13)
pnpm --filter @zudo-sg/doc check   # doc/ typecheck
pnpm test:unit                     # unit tests (vitest)
pnpm build              # build site → dist/
pnpm --filter @zudo-sg/demo build  # build demo site → apps/demo/dist/
pnpm check:links        # broken internal link check (needs dist/)
pnpm check:links:demo   # broken internal link check for the demo (needs apps/demo/dist/)
pnpm check:html         # HTML validation (needs dist/)
pnpm test:e2e           # Playwright smoke (needs dist/ and apps/demo/dist/)
```

### Packed consumer verification

These proofs install packed artifacts in temporary directories outside the
workspace. The engine verifiers ensure that the consumer resolves its installed
package rather than a workspace symlink. Run them when changing public exports,
preview runtime contracts, packaging, or initializer behavior:

```bash
pnpm verify:styleguide-install
pnpm verify:retained-lezer-lock
pnpm verify:descriptor-host-install
pnpm verify:react-descriptor-host-install
pnpm verify:create-zudo-sg
pnpm check:create-template
```

The React proof lives in `fixtures/react-descriptor-host`. Its React/ReactDOM,
editor and preview-bundler dependencies are fixture-owned; they do not enter the
engine manifest, root host runtime, or generated default initializer template.
Its external preview bundle and actual worker/static assets are served from the
built same origin at both `/` and a non-root base. Browser assertions cover
stateful prop updates, ordinary prop Reset versus full fixture reset,
focus/portal/editor lifecycle, retained token/live-CSS state, replay and visible
failures. The fixture's independently installed graph needs its own audit;
application and deployment-tool audits do not cover it.

`publish-zudo-sg.yml` runs the module, vanilla descriptor and React descriptor
proofs before `check-pack` and package publication. Running any verifier locally
does not publish a package or deploy a site. Full local packed/browser runs use
the machine-wide heavy guard, like other browser suites.

### Troubleshooting a stalled starter build

`pnpm verify:create-zudo-sg` runs the installed starter CLI twice, once at
`/` and once at `/reference/` in the separate frozen install. Each build
has a four-minute budget on the POSIX runner. Three cold starter builds
took 14–23 seconds on Linux with four CPUs and 16 GiB of RAM (Node 26.15.0,
pnpm 12.29.0). This leaves over ten times the slowest clean sample per build
and room for setup and the dev proof in the existing 20-minute job.

The verifier reports phase starts and a heartbeat every 30 seconds. The last
package route is a declaration, not a rendering stack trace. A lock file can
remain after a successful build. Check the actual owner before concluding
that another build is waiting. Never delete an active lock. Timeout or
interruption fails the proof even if the child exits zero. The verifier
signals only its own CLI process group and escalates after two seconds.

For full local diagnostics, use a fresh generated host. Finish generation
before starting the build and keep each concurrent trial in its own directory.

```bash
pnpm gen-registry
pnpm gen-token-manifest
ZFB_BUILD_TIMING=1 pnpm exec zfb build --timing
```

Compare with `pnpm build` in the starter, which runs `zfb build` directly.
The workspace root instead runs `scripts/run-root-build.mjs`, which checks
the engine build and image diagnostics. Keep raw logs private. Share only
the phase, elapsed time, diagnostic code and output status.

### Duplicate CodeMirror and Lezer copies

`pnpm verify:retained-lezer-lock` builds three packed hosts side by side and checks
TSX and CSS highlighting, Live CSS and preview isolation in a browser:

- **control**: a clean install works and prints no duplicate notice.
- **retained**: a valid old lock keeps two `@lezer/common` copies. The same tarball
  with only the fix switched off must fail in the known way. An ordinary upgrade to
  the real tarball keeps both copies and works, in `zfb build` and `zfb dev`.
- **wide**: two copies of every package that the engine shares, forced with pnpm
  overrides, work.

Run it through the heavy guard locally. `--keep` leaves the hosts, logs and browser
results in the temporary directory.

### Worktree E2E isolation

The Playwright server contract is checkout-scoped. Every server command is given the
checkout root as its `cwd`, and every generated `webServer` entry sets
`reuseExistingServer: false`. A server that happens to answer the configured URL is
therefore never silently adopted: Playwright must start the command owned by this
checkout, and an occupied target port fails server startup before any test can pass.

The default `playwright.config.ts` owns two static-preview servers. Both use
`zfb preview` and require build output from this checkout: the root server
serves `dist/`, and the demo server serves `apps/demo/dist/`.

#### Port selection

The helper in `scripts/lib/playwright-e2e-server.mjs` resolves one port per server
entry. The two entries, their explicit overrides, CI fallbacks, and local offsets are:

| Entry / surface | Override environment variable | CI fallback | Local offset |
|-----------------|------------------------------|-------------|--------------|
| Root static preview (`playwright.config.ts`) | `ZUDO_SG_SMOKE_PORT` | 4700 | 0 |
| Demo static preview (`playwright.config.ts`) | `ZUDO_SG_DEMO_SMOKE_PORT` | 4701 | 1 |

On a non-CI run without an override, the helper hashes
`fs.realpathSync(checkoutRoot)` with SHA-256, maps the first 32-bit word into one of
2,000 buckets, and assigns a 16-port block starting at `20000 + bucket * 16`. The
entry's local offset above selects its port in that block. This keeps ordinary
worktrees apart while preserving a deterministic port for each checkout. A hash
collision is still possible; because ownership is exclusive, it fails loudly rather
than serving a different checkout, and an explicit override can resolve it.

An override wins in both local and CI environments. Override values must be decimal
integers from 1 through 65,535; invalid values fail during config evaluation.

#### WSL localhost startup stall

On one WSL host (2026-09-24, issue #845), Playwright spent about 141 seconds
after its initial `HTTP GET: http://localhost:<root-port>/` before launching
the root preview command. Its web-server setup checks whether the URL already
responds before starting `zfb preview`. The root server then reached HTTP 200
in about 1.3 seconds, but the demo URL check stalled and the guarded run hit
its 240-second cap without reaching a browser assertion. On that host, a request to an **unbound**
`127.0.0.1:<port>` timed out, while unbound `127.0.0.2:<port>` and
`[::1]:<port>` refused immediately. A bounded `zfb preview --host 127.0.0.2`
probe served HTTP 200. With the override below, both preview servers started
and the standard Playwright smoke project passed 10/10 tests in 6.6 seconds.
The host had a `127.0.0.1 via 169.254.73.152 dev loopback0` route; the observation
does not establish why that route was installed.

If the same unbound-port behavior occurs, run the standard Playwright command
with both preview servers bound to the alternate loopback address:

```bash
ZUDO_SG_E2E_HOST=127.0.0.2 pnpm test:e2e
```

`ZUDO_SG_E2E_HOST` accepts only an IPv4 address in `127.0.0.0/8`. It changes
the URL checked by Playwright and the `zfb preview --host` binding together.
With no override, both servers retain their existing `localhost` behavior.
The usual checkout-specific ports, build preflight, and
`reuseExistingServer: false` still apply. If the alternate address is also
unreachable, inspect local loopback routing and firewall rules before
attributing the delay to `zfb` startup.

#### Build prerequisites and commands

Install dependencies and build both static outputs before running Playwright:

```bash
cd /path/to/zudo-sg-worktree
pnpm install                         # once per worktree

pnpm build
pnpm --filter @zudo-sg/demo build
pnpm test:e2e                        # or: pnpm test:e2e:ci
```

The default config evaluates both `createStaticPreviewServer` calls before
Playwright applies a project filter. If `dist/` is absent, evaluation stops with the
absolute root path and:

```text
[e2e server isolation] Missing static build output: <checkout>/dist
Run `pnpm build` in this checkout before Playwright.
Refusing to attach to any existing server because this run must test this checkout's build.
```

After the root output exists, an absent `apps/demo/dist/` produces the corresponding
demo message and instructs `pnpm --filter @zudo-sg/demo build`. A file at either path
instead of a directory reports `Static build output is not a directory` with the same
checkout-specific build instruction. These checks happen before Playwright can probe
or reuse any URL, so a missing root and a missing demo output are separate failures
to test.

To run in parallel with another checkout, force known, separate target ports. The
override must be applied to the command that loads the matching config:

```bash
ZUDO_SG_SMOKE_PORT=54320 ZUDO_SG_DEMO_SMOKE_PORT=54321 pnpm test:e2e
```

The static command requires both builds listed above and no foreign process on
either target port. `pnpm test:e2e` runs every project below:

| Project | Specs | Surface |
|---------|-------|---------|
| `smoke` | `smoke.spec.ts`, `contact-preview.spec.ts` | Root styleguide, preview iframe, and real MSW contact worker |
| `fragment-history` | `fragment-history.spec.ts` | Browser-created fragment, Back, and Forward |
| `catalog-gallery` | `catalog-gallery.spec.ts` | Component catalogue gallery |
| `foreign-thumbnail-colors` | `foreign-thumbnail-colors.spec.ts` | Foreign thumbnail color contract |
| `tokens-dashboard` | `tokens-dashboard.spec.ts` | Token dashboard |
| `preview-token-panel` | `preview-token-panel.spec.ts` | Preview-token panel and iframe isolation |
| `preview-fidelity` | `preview-fidelity.spec.ts` | Preview fidelity |
| `detail-workbench` | `detail-workbench.spec.ts` | Detail-page workbench |
| `chrome-token-namespace` | `chrome-token-namespace.spec.ts` | `--sg-*` chrome token namespace |
| `demo-smoke` | `demo-smoke.spec.ts`, `demo-transition.spec.ts`, `demo-refresh.spec.ts` | Demo rendering, navigation transitions, and refresh integration |

Failure evidence uses `trace: "retain-on-failure"` and `screenshot: "only-on-failure"`,
so a zero-retry failure still records a trace. Playwright empties `test-results/`
at the start of every run, and the HTML reporter clears its own folder before
writing. Keep each comparison arm outside that wiped directory, and do not put
the report inside the output directory:

```bash
ZUDO_SG_E2E_REPORT_DIR=e2e-evidence/arm-a \
ZUDO_SG_E2E_OUTPUT_DIR=e2e-evidence/arm-a-output \
  pnpm exec playwright test --workers=5 --retries=0
```

`e2e-evidence/` is gitignored. A second arm needs its own two directories. The
config refuses a report path that overlaps the output path. `pnpm test:e2e:ci`
on a machine with `CI` set uses the same reporters as the PR job. A local arm
that sets `ZUDO_SG_E2E_REPORT_DIR` also writes HTML and JSON into that directory.

The Export/Load round-trip in `preview-token-panel.spec.ts` (#995) attaches its
evidence from `finally`, pass or fail. Read these first:

- `round-trip-evidence` (JSON): run identity, the stage that was active when it
  stopped, and per-slot observations (`applied`, `post-reset`,
  `import-after-analyze`, `import-after-load`, `post-load`). Each slot keeps the
  last successful read apart from the latest read error. The import slots
  record the actual checkbox/radio `checked`/`disabled` state and status lines;
  `modeSides: "absent"` means zdtp did not render that fieldset. After a
  failure, `failureReads` holds short (at most 2 s) final reads of the page,
  iframe, and import modal.
- `export-raw` (text): the export bytes as read, saved before any assertion or
  parse.
- `round-trip-diagnostics` (text): console errors, page errors, failed requests.

Evidence that cannot be collected or attached shows up as an `evidence-error`
annotation. It never replaces the test's own error and never fails a passing run.
`e2e/helpers/round-trip-evidence.ts` holds that contract, and
`scripts/__tests__/round-trip-evidence.test.ts` unit-tests it.

---

## Pre-commit Hook (lefthook)

`lefthook.yml` installs a `pre-commit` hook that auto-formats staged `.md` / `.mdx`
files with `@takazudo/mdx-formatter`. The hook is installed automatically on
`pnpm install` via the `prepare` script.

---

## T3 Deferral — Scheduled Re-exam

**T3 (scheduled rich CI) is deferred until release.** This is a deliberate, time-boxed
decision per the test-wisdom execution-tiers guide:

> For a project that has not yet shipped to users, T3 can be deferred. Standing up T3
> early is not cost-justified: hosted-macOS Actions minutes and self-hosted GPU runners
> cost real money for a project nobody uses yet.

For zudo-sg specifically:

- No `exam.yml` nightly workflow is scaffolded.
- No GPU/macOS/WebKit CI lanes.
- Visual regression (L5) and platform-specific keyboard tests run ad-hoc via `/verify-ui`
  and `/headless-browser` skills, not as scheduled CI jobs.

**Adopt T3 at or after first public release**, when the project has users whose
regressions justify the standing infrastructure cost. At that point:

- Add `exam.yml` with a nightly cron trigger.
- Add a macOS runner lane for WebKit / platform-specific tests.
- Wire `scripts/file-exam-issue.sh` for deduplicated failure issue filing.

See [Scheduled Re-exam and Night Exam](https://github.com/Takazudo/zudo-test-wisdom)
for the concrete T3 implementation pattern.

---

## Allowlists

| File | Purpose |
|------|---------|
| `.check-links-allowlist` | Known broken internal links to suppress in `check:links` |
| `.htmlvalidate.json` | html-validate rule configuration |

---

## Adding Tests

- **Logic / data transforms** → add to `src/**/__tests__/` as `*.test.ts`, picked up by vitest automatically.
- **New E2E flows** → add `*.spec.ts` to `e2e/`. Styleguide flows belong in `smoke` or `preview-token-panel` (root preview, CI fallback 4700); demo flows belong in `demo-smoke` (demo preview, CI fallback 4701). Keep new product-specific Composer/Sitemapper tests in the standalone zudo-composer repository.
- **Visual regression** → use `/verify-ui` skill ad-hoc; do not add L5 specs to CI until T3 is set up.
- **Anything asserting DOMPurify output** → put `@vitest-environment jsdom` in the file's leading docblock. The former happy-dom 16.8.1 environment let DOMPurify report `isSupported: true` yet sanitize nothing — `<script>` and `onerror=` passed through verbatim — so XSS assertions there tested a sanitizer that never ran. Happy DOM is now pinned to 21.0.4. That release does not load iframe documents until `enableIframePageLoading` is set, which the Vitest setups do while child-frame navigation stays off. Keep the independent jsdom sanitizer environment and the runtime probe. `packages/demo-ui/src/content/prose-md/markdown-runtime.ts` refuses such a DOM outright (it probes the sanitizer before trusting it) and returns `html: null` with a `sanitize` error diagnostic, so the symptom is a null result rather than unsafe HTML.

## Contact preview worker regression

`pnpm exec playwright test --project smoke --grep 'contact preview MSW'` runs
against both required static builds. It uses the actual MSW 3 worker for contact
POSTs, checks its version and integrity response, exercises success and 500 retry,
variant reset, unhandled browser-fetch bypass, and navigation/scope isolation.
The upgrade test seeds the genuine MSW 2.15.0 generated worker fixture at the same
script URL, removes that asset override, then verifies activation and behavior of
MSW 3.0.13. It never routes contact responses. Regenerate the worker when updating
the runtime with `pnpm exec msw init public --save`; MSW 3 has no postinstall
script to copy it automatically.

The host keeps `msw` and `msw/browser` deferred until island activation. The public
zfb `bundle.external` setting excludes those imports only from neutral page/SSR
processing; the separate browser islands pass bundles them. Existing preview
registrations finish updating before MSW starts, because MSW 3.0.4 otherwise
returns an old worker while updating it in the background. Worker lifetimes are
serialized through asynchronous stop; rejected cleanup is reported and blocks a
replacement until a new document loads. Focused unit tests cover disposal during
imports/startup, delayed/rejected stop, and failed registration updates.

## Component tests

Run `pnpm build`, then `pnpm test:components --list` to check discovery,
`pnpm test:components` to run all hosts, or
`pnpm test:components --grep @sg:input-required:` for exactly one case.
The root suite uses the same preview launcher and port rules as smoke E2E.
Run these commands sequentially. Specs use the `.component.ts` suffix and
live outside `e2e/`. The root fixture is in `component-tests/` and the
packed host cases are in `component-hosts/`. The latter run against fresh
copies of the real engine and React fixtures with a host-owned Playwright
install. A single-case run starts only the selected host.

See the [engine instructions](packages/styleguide/README.md#component-testing).
The smoke job uploads `component-report/` separately. Import `results.json`
on the root site from the same build. Each packed host has its own JSON and
temporary build. Its report will be stale against a later rebuild.
A full run removes the three previous reports before Playwright discovery.
A filtered run clears only the selected host's JSON. Listing alone keeps
all reports. Missing implementations fail discovery before execution.
