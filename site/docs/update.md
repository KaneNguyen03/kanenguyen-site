# Taking an ottabase update

How this repository takes a later upstream release without losing the site's work. It is upstream's own procedure
(`ff3bd080:.claude/skills/ottabase-update/SKILL.md`), rewritten for this repository: its scripts live in
[`site/update/`](../update/), copied unchanged, and its ledger names what the site owns. An update lands as its own
`chore(upstream)` pull request, held to the [rules](rules.md) like any other. Nothing in it is pushed by the scripts,
deployed or sent to Cloudflare.

## The model

- **Base:** [`.ottabase-upstream.json`](../../.ottabase-upstream.json) names the upstream commit this repository last
  took (`public.commit`). It is never derived from history: updates are applied file by file, not merged, so
  `git merge-base` with upstream stays at `ff3bd080` after every update.
- **Apps map:** `"apps": {"otta-web": "portfolio"}` (F30). Upstream's changes to its template app land in
  `apps/portfolio`, not in `apps/otta-web`. `apps/otta-web` stays as it is (C24) and goes stale; removing it later
  takes an entry of its own, as C24's way out (a) describes.
- **Ledger:** [`OTTABASE_LOCAL.md`](../../OTTABASE_LOCAL.md). Its `owned` rows are paths an update lists and never
  writes. A `patch` row is a recorded change inside an upstream file, with the marker `ottabase-local: <id>` at each
  place ([rules](rules.md#upstream-files-and-site-files)). `node site/update/check.mjs` fails when a `patch` row has no
  marker left (lost), when a marker has no row (unrecorded), or when a row with a backticked id is malformed;
  `site-ledger.yml` runs it on every pull request. It does not notice a path missing from the ledger, and it reads a
  row whose id lost its backticks as prose. So the `ledger` job does not guard the `owned` rows: with one removed,
  `check.mjs` still exits 0.
- **The update** is what upstream changed from the base to the new commit, applied file by file on top of this
  repository, with a three-way fallback. Never `git merge` upstream, and never make a file "match" upstream's newest:
  without the base, a site change and an upstream change look the same.

## The scripts

All four need only git and Node, and run from the repository's root. They reach no network: the clone is made by hand.
They are upstream's code, so read a new version before running it.

| Script               | Reads                                                                                | Writes                                                                              |
| -------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `apply.mjs`          | the clone's diff between two commits, `.ottabase-upstream.json`'s `apps`, the ledger | the working tree (each changed file), `.upstream/run/<clone>/`; it resets the index |
| `check.mjs`          | the ledger, and `git grep` for markers outside Markdown and `llms*.txt`              | nothing                                                                             |
| `ledger.mjs`         | the ledger (a module the other two import)                                           | nothing                                                                             |
| `regression-map.mjs` | the diff from the base to a commit of this repository, the working tree              | `.upstream/run/regression-map.md`                                                   |

Upstream keeps them in `.claude/skills/ottabase-update/scripts/`, which the ledger owns, so a new version arrives in
the `owned` list, never applied. Copy it into `site/update/` in a `Copied-from` commit before the apply that uses it.

## 1. Before

1. `git status --porcelain` prints nothing. `.upstream` is in `.gitignore` and `.prettierignore` (it is).
2. `node site/update/check.mjs` exits 0.
3. Clone upstream in full, never shallow (the three-way fallback needs the base's files), and record the new commit:

    ```sh
    [ -d .upstream/ottabase ] || git clone https://github.com/ottabase/ottabase.git .upstream/ottabase
    git -C .upstream/ottabase fetch origin --prune
    BASE=$(node -p "require('./.ottabase-upstream.json').public.commit")
    NEW=$(git -C .upstream/ottabase rev-parse origin/main)
    ```

    There is no `packages/pro` here, so upstream's Pro steps do not apply.

## 2. Read what changed

```sh
git -C .upstream/ottabase log --oneline $BASE..$NEW
git -C .upstream/ottabase diff $BASE $NEW -- CHANGELOG.md
```

Make the list before applying anything:

- **Security**, every entry under the CHANGELOG's "Security" heading and any fix about auth, sessions, permissions or
  isolation: each one lands, by hand where it falls in a file the site changed. Security fixes go first: when the gap is
  large, land them in an update of their own.
- **Breaking:** renamed packages, removed exports, changed config shapes, a new `packageManager` or Node version.
- **Manual steps:** new bindings, variables or secrets, and Cloudflare settings. These go in the pull request for Kane,
  never done from a worktree.
- **Schema:** here the schema goes in as SQL from outside the Worker (entry 4; [database](database.md) says why), never
  by the Worker's own `ottaorm/init`. An update that changes the framework's schema writes `apps/portfolio/db/init.sql` again
  ([database](database.md#writing-dbinitsql-again)), and production moves by
  [the migration](database.md#a-migration), which is Kane's to run.

A gap with a breaking release in the middle is taken in steps, one per breaking release.

## 3. Apply

```sh
node site/update/apply.mjs .upstream/ottabase $BASE $NEW
```

It prints six counts and writes six lists in `.upstream/run/ottabase/`. Work them in this order:

- **owned:** upstream changed a path the ledger owns; nothing was written. Read the change
  (`git -C .upstream/ottabase diff $BASE $NEW -- <upstream path>`) and carry over by hand what matters:
  - `apps/portfolio/cloudflare-env.d.ts` is `wrangler types` output that entry 3 edited by hand, so it cannot be
    regenerated. Carry a new binding over by hand only when `wrangler.jsonc` gets it too.
  - `apps/portfolio/index.html` is Kane's page; the framework's shell is `app.html`. Carry a change into `app.html` if
    it belongs to the shell.
  - `.claude/**`, `CLAUDE.MD`, `.codex` and upstream's `.github` automation stay deleted. A security fix in one of them
    is named in the pull request.
- **conflict:** markers in the file. Resolve by owner ([rules](rules.md#upstream-files-and-site-files)):
  - `apps/portfolio/**` is the site's: keep its side, and bring in upstream's intent. Code for a package the app does
    not install (`apps/portfolio/ottabase/packages.ts`; the blog preset stripped the rest) stays out, `otta:only`
    blocks and imports included. A security fix in a package it does install is ported.
  - `packages/**` and root tooling are upstream's: take upstream's side, then re-apply a recorded `patch` with its
    marker.
  - `README.md`, `CHANGELOG.md`, `docs/`: keep both sides. The `## Docs` line that links `site/docs/` stays.

  A file with a conflict also took upstream's other hunks, applied cleanly: read its whole diff, not only the markers.
  In the rehearsal of 23 Dec 2026, `apps/portfolio/wrangler.jsonc` took two rate-limiter bindings for packages the app
  does not install, outside its one conflict.
- **clean:** applied. Read the diff of everything under `apps/portfolio/`: new files that belong to a package the app
  does not install arrive here too (the rehearsal of 23 Dec 2026 found `ottabase/packages/mcp.ts` and its tests), and
  are removed.
- **failed:** upstream's change could not be applied, and the file is as it was. Either the file is gone here, mostly
  because the blog preset removed it: it stays removed, unless the change is a security fix. Or the site changed a file
  that upstream deletes or rewrites: read upstream's change and port its intent into the site's file by hand.
- **skipped:** files of an app this repository does not have. A renamed app missing from `apps` lands here.
- **generated:** `pnpm-lock.yaml` is never patched. It is made again by `HUSKY=0 pnpm install`, in its own commit with a
  `Generated-by` trailer ([rules](rules.md#size)). `llms.txt` and `llms-full.txt` are copied from `$NEW`
  (`git -C .upstream/ottabase show $NEW:llms.txt > llms.txt`).

Then search the site's code for every name a breaking entry renamed or removed. Upstream's procedure also has a step
for template copies under `packages/*/app/`. It has nothing to act on here: no package has that folder at `ff3bd080`
or at `ac45abba`.

## 4. Check

The gates are the `portfolio` job's steps (`.github/workflows/site-ci.yml`), with `HUSKY=0 pnpm install` first and
`node site/update/check.mjs` last. A test is never weakened or skipped to pass. A failure that is upstream's own (it
fails in `.upstream/ottabase` too) is named in the pull request, unfixed.

The schema: `db/init.sql` is written again on the update's branch, as [database](database.md#writing-dbinitsql-again)
says. If it changes, it is committed as that page says, and the pull request lists
[the migration](database.md#a-migration) for Kane.

The `portfolio` job installs the pnpm named by `packageManager` and the Node named by `.nvmrc`, so an update that moves
either moves that job with it. The `ledger` job runs on the runner's own Node. A change to
`.github/workflows/site-*.yml` is the site's own, in its own entry.

Then the regression map, with the commit before the update:

```sh
node site/update/regression-map.mjs .upstream/ottabase $BASE <commit before the update>
```

It lists every line the site added since the base that is no longer in the same file, and every file the site changed
that is gone. Each entry gets one verdict in the pull request: superseded (upstream does the same now), regression
(restored, with a test) or judgment (left for Kane). Bindings and variables are compared by hand:
`git -C .upstream/ottabase diff $BASE $NEW -- apps/otta-web/wrangler.jsonc apps/otta-web/.env.example`.

## 5. Record

`.ottabase-upstream.json`: `public.commit` becomes `$NEW`, `committedAt` its date
(`git -C .upstream/ottabase show -s --format=%cI $NEW`), `syncedAt` the day of the update. `apps` stays. A ledger row
that upstream now covers goes, with its markers. The pull request lists, in this order: base and new commit, the six
counts, each conflict, owned and failed file and what was kept, each ledger row and how it landed, the regression map's
verdicts, each security fix and how it landed, what Kane must do, and each gate's result.

`.upstream/` is never committed. It can stay for the next update or be deleted.
