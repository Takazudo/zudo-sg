# Deploy Prerequisites

CI deployment of three existing Cloudflare Workers. Routine deploys use the pinned Cloudflare CLI (`cf`).

## Sites

| Worker name | Custom domain | Config |
|---|---|---|
| `zudo-sg` | `zudo-sg.zudolab.dev` (canonical), `zudo-sg.takazudomodular.com` (legacy) | `cloudflare.config.ts` |
| `zudo-sg-demo-site` | `zudo-sg-demo-site.takazudomodular.com` | `apps/demo/cloudflare.config.ts` |
| `zudo-sg-doc` | `zudo-sg-doc.takazudomodular.com` | `doc/cloudflare.config.ts` |

All three sites are fully static (no SSR). If a site adds an SSR route, wire the
ZFB adapter and explicitly configure the generated Worker entrypoint. The docs
CLI's static-directory invocation would exclude the generated script and must
be changed at the same time. Keep private Worker entry files out of public assets
with `.assetsignore`.

---

## 1. Cloudflare account ID

Find your account ID in the Cloudflare dashboard (right sidebar on the Workers
overview page). Install the deployment toolchain first:

```sh
pnpm --dir tools/deploy install --frozen-lockfile
```

The exact CLI version lives in `tools/deploy/package.json`, with transitive
dependencies locked in `tools/deploy/pnpm-lock.yaml`. This private, separate
pnpm workspace installs only deployment tools. CI's `setup-deploy` action uses
Node 26.15.0 and pnpm 12.29.0 from the repository `mise.toml`.

Each wrapper starts the installed CLI in the corresponding site's directory.
It fails if the tools are absent instead of fetching an unreviewed fallback.
Update the manifest and lockfile together on future bumps, then verify a frozen
install and all three dry-run pairs in §5.

Add it as a GitHub Actions secret named `CLOUDFLARE_ACCOUNT_ID`.

---

## Deploy identity — keeping these files in sync

Each site's Worker name and domains are declared in its `cloudflare.config.ts`
and repeated in prose and CI. If a Worker name or domain ever changes, update:

- `cloudflare.config.ts`, `apps/demo/cloudflare.config.ts`, `doc/cloudflare.config.ts` — source of truth for deployed Worker identities
- `DEPLOY.md` (this file) — the Sites table and the existing-domain notes (§3)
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

## 3. Existing domains

Routine production CI uses `cf deploy --no-provision` for all three Workers.
It expects the existing Worker and domains; CI is not the procedure to create
or replace those resources. Preserve both attached root domains, including
the Cloudflare-managed redirect from the legacy hostname to the canonical one.
The redirect preserves path and query. Version aliases are separate from
these custom domains.

## 4. Production updates

Push to `main` to trigger `main-deploy.yml`. CI builds and updates the three
Workers in parallel and checks the existing domains with `scripts/smoke-url.sh`.
If the target is a new account or a Worker is absent, arrange provisioning
separately before enabling the normal update path.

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
node tools/deploy/cf-site.mjs deploy ./dist --dry-run --no-provision
node tools/deploy/cf-site.mjs workers versions create ./dist --dry-run --preview-alias cf-check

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

Each deploy job consumes the existing ZFB build with no rebundling. Preview
version uploads retain the existing aliases and do not change production
traffic. The root, demo, and docs `wrangler.toml` files are rollback references
only, not read by current CI. To return a lane to Wrangler, restore its earlier
workflow and pinned Wrangler toolchain, keeping the same Worker and domains.

All configs are intentionally minimal (no `main`, no `nodejs_compat`) because all three sites are static.
