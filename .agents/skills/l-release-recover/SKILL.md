---
name: l-release-recover
description: "Finish an interrupted engine or initializer release of the SAME version from its durable state (retry the unchanged tag, re-run finalization or the coordinator). Never bumps, re-tags or prepares. Use for 'recover the release', 'resume the release', or a failed publish/finalize."
---

# l-release-recover

Finishes one release that already started. It follows RELEASE.md
"Recovery" and is limited to the unfinished stages of **the same package and
version**.

## Refuse

- no package or no version given, or `status` reports `prepare` (nothing
  started: use `l-release`);
- any new version, bump, changelog edit, `prepare` or release commit;
- moving, deleting or re-creating a tag, or a tag at another commit;
- `stop` (uncertain registry, foreign or mismatched provenance): report and
  leave it to the owner.

## Steps

1. `node scripts/release/release.mjs preflight`, then
   `status --package <key> --version X.Y.Z`. Registry state decides, not the
   Actions colour.
2. Continue at the reported stage only:
   - `tag` — the release commit is on `main` without a tag: re-dispatch
     `release.yml` with the **same** package, version and candidate SHA.
   - `publish` — tag exists, version not on npm: re-run the publisher at the
     unchanged tag (`gh run rerun <id>` or dispatch the publisher at the tag).
     A failure that needs a code fix is not recoverable here: report that the
     next version must go through `l-release`.
   - `finalize` — published with matching provenance, no Release: re-run only
     the failed `finalize` job.
   - coordinator failed after the tag: re-run it with the same inputs; the
     tag and dispatch jobs reuse what exists.
   - `done` — nothing to do.
3. Re-run `status` and `publisher-runs`, and report publish and finalize
   outcomes apart, with the exact run ids.

Recovering the engine never starts the initializer; recover or release it
separately.
