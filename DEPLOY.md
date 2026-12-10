# Deploy Prerequisites

One-time setup required before the CI workflows can deploy to Cloudflare Workers.

## Sites

| Worker name | Custom domain | Config |
|---|---|---|
| `zudo-sg` | `zudo-sg.zudolab.dev` | `wrangler.toml` |
| `zudo-sg-demo-site` | `zudo-sg-demo-site.takazudomodular.com` | `apps/demo/wrangler.toml` |
| `zudo-sg-doc` | `zudo-sg-doc.takazudomodular.com` | `doc/cloudflare.config.ts` |

All three sites are fully static (no SSR). If a site adds an SSR route, wire the
ZFB adapter and explicitly configure the generated Worker entrypoint. The docs
CLI's static-directory invocation would exclude the generated script and must
be changed at the same time. Keep private Worker entry files out of public assets
with `.assetsignore`.

---

## 1. Cloudflare account ID

Find your account ID in the Cloudflare dashboard (right sidebar on the Workers overview page) or via:

```sh
node tools/deploy/wrangler.mjs whoami
```

Install the deployment toolchain first:

```sh
pnpm --dir tools/deploy install --frozen-lockfile
```

The exact Wrangler and Cloudflare CLI versions live in `tools/deploy/package.json`, with their
transitive dependencies locked in `tools/deploy/pnpm-lock.yaml`. This private,
separate pnpm workspace installs only deployment tools; it does not install or
run lifecycle scripts for the application workspace. CI's `setup-deploy` action
uses Node 26.13.1 and pnpm 12.26.0 from that manifest.

The wrapper invokes only the installed local binary and always runs from the
repository root. Config paths remain repository-relative; each config's
`assets.directory = "./dist"` remains relative to that config file. It fails
if the tools are absent instead of fetching an unreviewed fallback.

Maintenance #955 initially evaluated Wrangler 4.85.0. Its isolated full and
production audits reported 10 high, 11 moderate, and 6 low findings, including
vulnerable Miniflare dependencies (`undici`, `ws`, and `sharp`). Wrangler is now
pinned to 4.149.0, a same-major update validated with local config dry runs.
Future bumps must update this manifest and its own lockfile together, then run
frozen-install, full/production audits, and the three dry runs in §5. Dependabot
tracks `/tools/deploy` separately from the application workspace.

Add it as a GitHub Actions secret named `CLOUDFLARE_ACCOUNT_ID`.

---

## Deploy identity — keeping these files in sync

Each site's Worker name + custom domain (`zudo-sg` / `zudo-sg-demo-site` / `zudo-sg-doc`) is declared once per `wrangler.toml` but repeated in prose
and CI in several other places. There's no build-time derivation (e.g. generating the smoke
URLs or the doc table below from `wrangler.toml`) — that's a longer-term option, not something
this checklist implements. If a Worker name or domain ever changes, update every file below by hand:

- `wrangler.toml`, `apps/demo/wrangler.toml`, `doc/cloudflare.config.ts` — source of truth for the deployed Worker names, canonical hostnames, and retained aliases
- `DEPLOY.md` (this file) — the Sites table (§Sites) and the DNS records table (§3)
- `.github/workflows/main-deploy.yml` — the header comment (lines 6–8) and every
  `scripts/smoke-url.sh` URL argument
- `README.md` — the four-artifact bullet list under "What this is"
- `CLAUDE.md` (root) — the one-line mention of the doc site's deployed URL
- `doc/src/content/docs/development/deploy.mdx` — the "Public sites" table, which mirrors
  this file's Sites table

Intentionally **not** tracked here (found via the same search, out of scope for this checklist):

- `apps/demo/layouts/site-layout.tsx`, `doc/src/config/settings.ts` — these consume a domain
  for a nav link or `siteUrl` config value; a stale one surfaces as a broken link or wrong
  canonical URL, not a deploy failure, so they're app code, not deploy config. (Root
  `src/config/settings.ts` no longer references the doc domain at all — #649 removed its only
  nav link to it.)
- `doc/src/content/docs/architecture/monorepo-layout.mdx`, `doc/src/content/docs/getting-started/installation.mdx`,
  `doc/src/content/docs/getting-started/introduction.mdx` — narrative prose that mentions a
  domain in passing, not a mapping table that needs active upkeep
- `doc/src/content/docs/architecture/design-tokens.mdx` — matches on `takazudomodular.com` but
  for `zudo-css-wisdom.takazudomodular.com`, an unrelated external site

---

## 2. API token

Create a Cloudflare API token with the **Workers Scripts:Edit** permission:

1. Go to https://dash.cloudflare.com/profile/api-tokens
2. Click **Create Token** → use the **Edit Cloudflare Workers** template
3. Scope it to your account (or restrict to the three Workers if preferred)
4. Copy the token value

Add it as a GitHub Actions secret named `CLOUDFLARE_API_TOKEN`.

---

## 3. DNS records — no manual step

**There is no manual DNS step.** Because the `zudolab.dev` and `takazudomodular.com` zones are managed by Cloudflare and each `wrangler.toml` declares its custom domain with `custom_domain = true`, `wrangler deploy` (run by CI) creates the DNS record **and** provisions the TLS cert for that hostname automatically on the first deploy — there is nothing to add in the dashboard.

| Worker | Custom domain | Created by |
|---|---|---|
| `zudo-sg` | `zudo-sg.zudolab.dev` | `wrangler deploy` (auto) |
| `zudo-sg-demo-site` | `zudo-sg-demo-site.takazudomodular.com` | `wrangler deploy` (auto) |
| `zudo-sg-doc` | `zudo-sg-doc.takazudomodular.com` | `wrangler deploy` (auto) |

The `CLOUDFLARE_API_TOKEN` (§2) must be able to manage DNS for the applicable zone for auto-provisioning to succeed. For the root site, keep both custom domains attached to the same Worker: `zudo-sg.zudolab.dev` is canonical and `zudo-sg.takazudomodular.com` serves existing links. The demo and contributor docs hostnames are unchanged.

---

## 4. First deploy

Push to `main` to trigger `main-deploy.yml`. On the very first deploy, wrangler provisions the Workers, creates the custom domain bindings, and creates the DNS records + TLS certs (§3). Subsequent pushes to `main` update all three Workers in parallel.

DNS + cert propagation on that first deploy is not instant (it can take a minute or two before the hostname resolves), so the post-deploy smoke gates retry with backoff via `scripts/smoke-url.sh` instead of failing on the first `curl`. A first deploy is therefore green once provisioning completes, not red on the propagation window.

---

## Pull request previews

Every pull request from a branch in this repository into `main` triggers
`preview-deploy.yml`. GitHub checks out the pull request's synthetic merge ref,
so the preview includes the proposed changes applied to `main` at the time that
workflow run starts.

The workflow uploads the styleguide, demo, and documentation builds as Worker
versions under a stable `pr-<number>` alias. A sticky PR comment links all three
deployments. Later pushes to the same pull request update those URLs instead of
creating new aliases or comments.

Fork and Dependabot pull requests skip this deployment workflow because
Cloudflare secrets and a write-capable GitHub token are intentionally
unavailable to those runs. The ordinary PR checks still validate those
contributions. Preview uploads do not publish a production Worker version or
change a custom domain.

---

## 5. Validate Cloudflare configs locally (dry-run)

```sh
# Validate root site config
node tools/deploy/wrangler.mjs deploy --dry-run --config wrangler.toml

# Validate demo site config
node tools/deploy/cf-demo.mjs deploy ./dist --dry-run --no-provision
node tools/deploy/cf-demo.mjs workers versions create ./dist --dry-run --preview-alias cf-check

# Validate doc site config
node tools/deploy/cf-doc.mjs deploy ./dist --dry-run --no-provision
node tools/deploy/cf-doc.mjs workers versions create ./dist --dry-run --preview-alias cf-check
```

Build the corresponding site before its dry run (`pnpm build`,
`pnpm --filter @zudo-sg/demo build`, or `pnpm build:doc`), so its assets exist.
`--dry-run` validates the config and assets without publishing a Worker or
requiring Cloudflare credentials. The wrappers use the exact installed versions
from §1.

The doc job deploys the existing ZFB-built `doc/dist` as static assets.
The version-upload command retains the existing Preview alias and does not
change traffic. The demo likewise uses cf for its existing assets-only Worker and
stable preview aliases. Its old `apps/demo/wrangler.toml` stays as a rollback
reference. The root styleguide still uses Wrangler. The old `doc/wrangler.toml` is
retained only for rollback and is not read by either deploy workflow. To return to
Wrangler on docs, revert the CLI migration, keeping the same Worker identity
and domain.

All configs are intentionally minimal (no `main`, no `nodejs_compat`) because all three sites are static.
