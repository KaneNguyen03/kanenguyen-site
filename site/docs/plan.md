# The plan

`kanenguyen.com`, Kane's portfolio and blog, built in this repository on ottabase and run wholly on Cloudflare. His
pages are their own static HTML entries in one app, `apps/portfolio`; the framework serves the blog's data, the admin
and sign-in (decision K3). An agent writes one blog post a day, in English and Vietnamese, and it is published once
every automatic check passes (K1, K2, K5).

`main` is upstream `ff3bd080` plus `23a98342`, which removed upstream's GitHub automation and agent entry points. This
page lists the pull requests that build the site, in the order they run. Each is held to the [rules](rules.md); the
evidence behind each is in [what the trial settled](trial-findings.md) (F and R numbers); the choices are in
[decisions](decisions.md) (K and C numbers).

## Order

| Step | #   | Title                                                                                     | Depends on | Runs beside |
| ---- | --- | ----------------------------------------------------------------------------------------- | ---------- | ----------- |
| 1    | 1   | `docs(plan): the plan, the decisions and the rules for kanenguyen.com`                    | none       | none        |
| 2    | 2   | `feat(portfolio): scaffold the app with the blog preset, and its CI`                      | 1          | none        |
| 3    | 3   | `fix(auth): close sign-up and cut the Worker's bindings to what the site uses`            | 2          | none        |
| 4    | 4   | `feat(db): apply the schema as SQL from outside the Worker`                               | 3          | none        |
| 5    | 5   | The Free-plan test on the real account. Not a pull request. Done 17 Dec 2026.             | 4          | 12, 6       |
| 5    | 12  | `chore(upstream): restore the update procedure, write the ledger, rehearse one update`    | 4          | 5, 6        |
| 5    | 6   | `feat(home): Kane's home page as its own HTML entry, with a first-load budget`            | 4          | 5, 12       |
| 6    | 7a  | `feat(pages): about, projects, experience and education`                                  | 6          | none        |
| 7    | 7b  | `feat(pages): contact, and a real 404`                                                    | 7a         | none        |
| 8    | 8a  | `feat(blog): list and post pages in Kane's look, reading the blog API`                    | 7b         | none        |
| 9    | 8b  | `feat(blog): tags in the first HTML for both languages, hreflang, share image`            | 8a         | none        |
| 10   | 8c  | `feat(blog): diagrams, images, and the five existing posts`                               | 8b         | none        |
| 11   | 8d  | `feat(blog): sitemap, feeds and robots at the root`                                       | 8c         | none        |
| 12   | 9a  | `feat(writer-api): key-authenticated drafts and publish, one post a day`                  | 8d         | none        |
| 13   | 9b  | `feat(writer-api): translations, tags and the kept check report`                          | 9a         | none        |
| 14   | 10a | `feat(writer): sources, candidate format, structural checks and a dry run`                | 9b         | none        |
| 15   | 10b | `feat(writer): content checks against the sources, in both languages`                     | 10a        | none        |
| 16   | 10c | `feat(writer): the AI line, publishing, and the scheduled start`                          | 10b        | none        |
| 17   | 11  | `docs(ops): deploy and cutover runbook`                                                   | 10c, 5     | none        |

Entries that wait for Kane ([Open for Kane](decisions.md#open-for-kane)): 6 cannot merge before O10; 8c cannot merge
before O2 and O3; 9a
cannot start before O1; 10a
cannot merge before O4; 10b cannot start before O8, nor merge before O4's thresholds; 10c cannot merge before O1, O2
and O9; 11 cannot merge before O5 and O7. O2 and O3 are asked when 8c is briefed, since 8c needs them and everything
after it waits on 8c; O10 is asked when 6 is briefed.

Only the three in step 5 run at the same time: 5 changes no file, and the "May touch" globs of 12 and 6 are disjoint
([the check](#checking-the-may-touch-globs)). The site goes live in 11; the writer's scheduled runs start after it.

## Changes to the proposed order

- **7, 8, 9 and 10 are split** (7a and 7b; 8a to 8d; 9a and 9b; 10a to 10c), because each would pass about 600
  hand-written lines. Each entry gives its estimate and what it rests on.
- **12 moves up**, to run after 4 and beside 6, not last:
  - the ledger's `owned` rows must exist before any update runs: the removed `CLAUDE.MD`, which on a case-insensitive
    disk is the same file as this repository's `CLAUDE.md`, the removed automation, and Kane's `index.html` (F31);
  - upstream moves about 85 commits a month (F32), so each month without the procedure makes the first update larger;
  - the cutover (11) should go out on a recent base, which needs the procedure before 11;
  - its paths are disjoint from 6's.
- **6 depends on 4**, not only on 3: both change `apps/portfolio/cloudflare-worker.ts`.
- **5 runs beside 12 and 6**: it changes no file.

## The entries

Commands assume a worktree on the entry's branch, with `TURBO_TELEMETRY_DISABLED=1` and `WRANGLER_SEND_METRICS=false`
set, after `HUSKY=0 pnpm install --frozen-lockfile` and `pnpm build:pkg`
([rules](rules.md#what-a-builder-may-do-without-asking)). "Local database" means `wrangler dev` and
`wrangler d1 execute --local`, both with `--env production` so they reach the same database (F12). Line estimates count
hand-written lines as the [rules](rules.md#size) define them; they are estimates, and the entry says what each rests on.

### 1. `docs(plan): the plan, the decisions and the rules for kanenguyen.com`

- **Delivers:** this page, [trial findings](trial-findings.md), [decisions](decisions.md), [rules](rules.md), the
  [index](README.md), the root `CLAUDE.md`, and one line in `README.md`'s `## Docs` list.
- **May touch:** `site/docs/**`, `CLAUDE.md`, `README.md` (one line).
- **Must not change:** any other path.
- **Verification:** every source cited here exists and says what is cited; every link resolves; the glob check below;
  the private-detail scan from the rules.
- **Leaves:** everything else.

### 2. `feat(portfolio): scaffold the app with the blog preset, and its CI`

- **Delivers:**
  - `pnpm otta new web portfolio --preset blog`, committed as generated, and the re-locked `pnpm-lock.yaml` as a second
    generated commit (F3). `pnpm build:pkg` runs before `pnpm env:secrets` (F4).
  - `.github/workflows/site-ci.yml`, on pull requests and pushes to `main`, `permissions: contents: read`, no secrets,
    no deploy. Node from `.nvmrc` (24, decision C22); pnpm 10.27.0 (the root `package.json`'s `packageManager`);
    `TURBO_TELEMETRY_DISABLED=1`, `WRANGLER_SEND_METRICS=false`, `HUSKY=0` (F1, F2). Steps: frozen install;
    `pnpm build:pkg`; the app's six type-check configs one at a time (`type-check:app`, `:test`, `:worker`,
    `:worker-test`, `:wiring-test`, `:tooling`; F5); `pnpm otta lint portfolio`, failing on errors (F6);
    `pnpm otta test portfolio`; `pnpm otta build portfolio`. Third-party actions pinned to a full commit SHA.
  - The one stale test, `blog-seo-inject.test.ts`'s `og:image` case (F7), skipped with a title that names 8b.
  - `site/checks/`: the size count, the copy check and the private-detail scan of the [rules](rules.md#size) as
    scripts, `count.sh`, `copy-check.sh` and `scan.sh`, doing what the rules' provisional snippets do; and
    `site/checks/test.sh`, which builds scratch repositories, runs every seeded case of both reviews of entry 1 (their
    lists are in its review and verification comments) and exits non-zero on any wrong result. CI runs
    `bash site/checks/test.sh`. In the same pull request the three snippets in `rules.md` give way to the scripts'
    names, with what each check must do kept in words. Here rather than in an entry of its own: CI arrives here, so
    the checks are tested from its first run, and the entry stays under 600 lines.
- **Depends on:** 1.
- **May touch:** `apps/portfolio/**`, `pnpm-lock.yaml`, `.github/workflows/site-ci.yml`, `site/checks/**`,
  `site/docs/rules.md` (its three provisional snippets only).
- **Must not change:** the root `package.json` (its `defaultApp` stays `otta-web`; commands name the app),
  `pnpm-workspace.yaml`, `.nvmrc`, `apps/otta-web/**`, every other upstream path.
- **Verification:**
  - The reviewer re-runs the generator and `HUSKY=0 pnpm install` on the parent commit and diffs against the generated
    commits: empty.
  - CI passes on the head commit; its log shows Node 24, six type-check steps, `0 errors` from lint, the test totals
    and the build. Any test failing on Node 24 is named in the body with its cause.
  - Live: `pnpm otta dev portfolio`; `GET /api/health` answers with `"name": "portfolio"`
    ([`docs/NEW_APP.md`](../../docs/NEW_APP.md), section 5).
  - `bash site/checks/test.sh` passes in CI; the reviewer breaks one line of each script on a scratch branch and sees
    it fail.
- **Leaves:** the app as open as the template (3), the schema route (4), every public page (6 on).
- **Size:** about 450 hand-written lines (estimate: about 100 for the workflow and the skip, about 80 for the three
  scripts, which exist as snippets, and about 270 for the seeded tests); the rest is generated.

### 3. `fix(auth): close sign-up and cut the Worker's bindings to what the site uses`

- **Delivers:**
  - `signupRole: 'member'` in `apps/portfolio/ottabase/ottabase.config.ts`, with the app test that pins the default
    (`trial:patches/02-item4-signups-member-role.patch`, F15).
  - Public registration closed: `POST /api/auth/register` refused in `apps/portfolio/worker/routes/router.ts`, the
    sign-up link and page gone from the app's UI, no OAuth provider configured (K10).
  - `pnpm otta strip comments portfolio`, as a generated commit (K11).
  - `apps/portfolio/wrangler.jsonc` edited in place to decision C6's set, at the top level and in every environment,
    with the app's binding types changed to match (F17).
  - The app's `src/router.tsx` no longer calls `usePageViewTracking()` (C7, F18).
  - In the body: what the scheduled handler does in this app and what stops without the cron; which routes the two rate
    limiters guard and at what limit (5 uses it).
- **Depends on:** 2.
- **May touch:** `apps/portfolio/**`, `pnpm-lock.yaml`.
- **Must not change:** `apps/portfolio/vite.config.ts`, `apps/portfolio/index.html`, `packages/**`, every other
  upstream path.
- **Verification:** CI. Live, on a fresh local database set up through the bootstrap API:
  1. `POST /api/auth/register` is refused and the `users` table gains no row
     (`wrangler d1 execute OBCF_D1 --local --env production --command "select count(*) from users"`).
  2. The owner signs in; `GET /api/admin/users` is 200; the admin UI in a browser shows no sign-up link.
  3. `GET` and an empty `POST` on `/api/ottaorm/users` and `/api/ottaorm/audit_logs`, anonymous and as the owner: the
     status of each is recorded (F16).
  4. `wrangler dev`'s start-up table lists exactly C6's bindings.
  5. `/login`, `/admin` and `/blog` in a browser send no `POST /api/analytics/track`, and the Worker log shows no 503.
  6. `POST /api/files` with `purpose=media` answers 503 `STORAGE_UNAVAILABLE` (uploads are off, F17).
- **Leaves:** no account exists before this lands, so none needs removing (F15's caveat); sign-in's other protections
  stay as the template has them.
- **Size:** about 450 to 525 (estimate). Editing `wrangler.jsonc` in place deletes its removed binding blocks, about
  300 to 375 lines with their comments (294 by one count of the template's file, 375 by the first review's), and the
  count includes deletions; about 150 more for `trial:patches/02-item4-signups-member-role.patch` (one line), the
  route change, the UI and the tests.

### 4. `feat(db): apply the schema as SQL from outside the Worker`

- **Delivers:**
  - `apps/portfolio/db/init.sql`: the schema as SQL, generated by a script in `apps/portfolio/db/` from the framework's
    own migrator, run once against an empty local database and dumped (the trial's route: F10, F11,
    `trial:d1-workaround/`). A dump holds random values and the times it was made. The trial's has 15 random ids:
    3 role ids, shaped as UUIDs, and 12 permission ids, 32 uppercase hex characters each from `hex(randomblob(16))`
    (`packages/ottaorm/src/migrations/index.ts:391` onward); and 38 thirteen-digit millisecond times
    (`trial:d1-workaround/init.sql`). So the script then replaces each random id, of either kind, with a fixed one of
    the same shape, numbered in the order it first appears, and every millisecond time with the base commit's commit
    time, so that running it again gives the same bytes. Any other value that differs between two runs on the same
    commit is a fault in the script, and the reviewer's byte-for-byte comparison shows it.
  - A script that writes a migration as SQL: load the current production schema into a local database, run the
    framework's migrator (`POST /api/ottaorm/init`) against it, and write exactly the statements it sent. Applying a
    file to production is a runbook step (11), never a builder's.
  - A D1 query counter and recorder for local runs (as `trial:patches/01-d1-query-counter-instrumentation.patch`), on only when a variable that no deployed
    configuration sets is passed to `wrangler dev`.
  - Tests for the scripts in `apps/portfolio/db/`, with `'db/**/*.{test,spec}.{ts,tsx}'` added to the `include` of
    `apps/portfolio/vitest.config.ts`, which as the template has it collects only `src/`, `__tests__/`, `ottabase/` and
    `worker/` (`apps/otta-web/vitest.config.ts:27-32`). CI's existing step, `pnpm otta test portfolio`, then runs them.
  - `site/docs/database.md`: first setup and a migration, step by step, and its line in the [index](README.md).
- **Depends on:** 3.
- **May touch:** `apps/portfolio/db/**`, `apps/portfolio/vitest.config.ts`, `apps/portfolio/cloudflare-worker.ts`,
  `apps/portfolio/worker/lib/**`, `site/docs/database.md`, `site/docs/README.md`.
- **Must not change:** `packages/**` (no batching patch: the SQL route needs no upstream change, trial report section
  3), `apps/portfolio/wrangler.jsonc`.
- **Verification:**
  - The reviewer regenerates `init.sql` on the parent commit: identical byte for byte, with nothing ignored.
  - CI's test log lists the files in `apps/portfolio/db/`.
  - Live: on an empty local database,
    `wrangler d1 execute OBCF_D1 --local --env production --file apps/portfolio/db/init.sql` exits 0; then `seed`,
    `create-owner` and `finalize` each answer 200 with at most 50 queries; the owner signs in with at most 50; the
    counts are in the comment (the trial's were 28, 41, 6 and 21: F11).
  - A migration: drop one table from a copy, run the migration script, apply its file, and the readiness check reports
    the database up to date; a second run on the up-to-date copy writes only statements that change nothing.
- **Leaves:** the run against the real account (5) and production steps (11).
- **Size:** about 400 (estimate: two scripts, the counter, tests).

### 5. The Free-plan test on the real account (not a pull request)

Its own runbook: [the Free-plan test](free-plan-test.md). The coordinator runs it with a token Kane creates (K4, K9),
from a clean checkout of `main` at 4's merge commit, never from a builder's worktree, on the `workers.dev` address only.

- **Records:** first setup through 4's SQL file and the framework's setup page, where Kane types his own owner
  password; the CPU of sign-ins on addresses with no account, after a warm-up and spaced so the limiter is not what is
  measured, and whether Kane's own sign-ins work; the sign-in limiter refusing within 20 quick tries; KV read back after
  the Worker wrote it. Each is recorded raw, with what it suggests and what could mislead. It hands down no verdict.
- **Decides nothing itself:** whether to pay for Workers Paid is Kane's, from the records (O6, answered as
  [K15](decisions.md#kanes-decisions)).
- **Leaves:** nothing on the account. The teardown runs whenever the test ends, also after a stop at any step, and
  removes what exists then, unless Kane says to keep something. The records, dated, go into [decisions](decisions.md).
- **Done:** on 17 December 2026, and torn down the same day. Its records:
  [the Free-plan test's records](decisions.md#the-free-plan-tests-records-17-dec-2026). From them Kane chose to stay on
  Free (K15).

### 12. `chore(upstream): restore the update procedure, write the ledger, rehearse one update`

- **Delivers:**
  - `site/update/`: `apply.mjs`, `check.mjs`, `ledger.mjs`, `regression-map.mjs`, copied unchanged from
    `ff3bd080:.claude/skills/ottabase-update/scripts/` (a `Copied-from` commit). Not restored under `.claude/`, where
    agents load skills without being asked (the reason `23a98342` removed it).
  - `site/docs/update.md`: the update runbook, rewritten from `ff3bd080:.claude/skills/ottabase-update/SKILL.md` for
    this repository and these paths, and its line in the [index](README.md).
  - `.ottabase-upstream.json`: base `ff3bd080` with its `committedAt`, and `"apps": {"otta-web": "portfolio"}` (F30).
  - `OTTABASE_LOCAL.md`, `owned` rows for `site/**`, `CLAUDE.md`, `CLAUDE.MD`, `.claude/**`, `.codex`,
    `.github/workflows/**`, `.github/dependabot.yml`, `.github/CODEOWNERS`, `.github/FUNDING.yml` and
    `apps/portfolio/index.html` (F31). No `patch` rows: the plan changes no upstream code.
  - `.github/workflows/site-ledger.yml`: runs `node site/update/check.mjs` on pull requests.
  - `apps/otta-web` stays as it is (C24, the coordinator's: it is upstream's template, not Kane's, and deleting it
    later is one commit). The update runbook says that, under the `apps` map, upstream's template changes reach
    `apps/portfolio` instead of it, so it goes stale.
- **Depends on:** 4. **Runs beside:** 5, 6.
- **May touch:** `site/update/**`, `site/docs/update.md`, `site/docs/README.md`, `OTTABASE_LOCAL.md`,
  `.ottabase-upstream.json`, `.github/workflows/site-ledger.yml`.
- **Must not change:** `apps/**`, `packages/**`, `.gitignore` and `.prettierignore` (both already list `.upstream`).
- **Verification:**
  - The copy check on the scripts commit prints nothing; `node site/update/check.mjs` exits 0.
  - Rehearsal, on a local branch that is never pushed: clone upstream into `.upstream/ottabase`, apply `ff3bd080` to
    upstream's `main` of that day with `node site/update/apply.mjs`, and record that commit's id, so the run can be
    repeated, with the six list counts, every conflict and how it would be resolved, the gates, and the regression
    map's entries.
  - In a scratch copy of the upstream clone, one synthetic commit changes `apps/otta-web/index.html` and `CLAUDE.MD`;
    `apply.mjs` lists both under `owned` and writes neither (corr. #36).
- **Leaves:** landing an update, as its own `chore(upstream)` pull request after the rehearsal; security fixes found
  in the rehearsal go first.
- **Size:** about 250 (estimate: the runbook is a document; the JSON, the ledger and the workflow are short).

### 6. `feat(home): Kane's home page as its own HTML entry, with a first-load budget`

- **Delivers:**
  - A `Copied-from` commit: the home page's import closure from `KaneNguyen03/Porfolio@6a54247` into
    `apps/portfolio/src/kane/`, keeping each file's path under `src/` so the copy check holds (the trial's 23 source files
    and assets, `trial:patches/06-port-verbatim-copy-of-porfolio-sources.patch`; the rest of the page's 14 files and
    `Footer.tsx`: F35), its `index.html` into `apps/portfolio/index.html`, and the public files the page uses.
  - The framework's `index.html` renamed to `app.html`; the trial's A3 changes on top (F22; `trial:patches/08-port-attempt-a3-own-entry-final.patch`, `trial:patches/09-port-edits-on-top-of-porfolio.patch`):
    the entry, the link shim, two Vite inputs, a 4 KB inline limit for `src/kane`, `manualChunks` as a function naming
    `vendor` and `icons`, the Worker and dev-server fallback to `/app`, and the framework route `/` sending the browser
    to `/`.
  - Dependencies, at the versions the current site's `package-lock.json` resolves: `framer-motion` 12.42.2, `three`
    0.187.0, `@types/three` 0.187.0, and `lucide-react` 0.563.0 under an npm alias for Kane's pages only, so the
    framework keeps its own (the icon glyphs were the visible difference: F20).
  - `apps/portfolio/scripts/first-load.mjs`, run by CI after the build: the gzipped size of every entry's script, its
    `modulepreload`s and stylesheets; it fails above 192,081 bytes (C13), if the editor chunk is preloaded, or if
    three.js is in the entry (the trial's method, `trial:logs/103-port-a3-final-first-load.txt`).
- **Depends on:** 4. **Runs beside:** 5, 12.
- **Waits for Kane:** cannot merge before O10 (where the framework's pages load their fonts from).
- **May touch:** `apps/portfolio/src/kane/**`, `apps/portfolio/index.html`, `apps/portfolio/app.html`,
  `apps/portfolio/public/**`, `apps/portfolio/vite.config.ts`, `apps/portfolio/cloudflare-worker.ts`,
  `apps/portfolio/src/router.tsx`, `apps/portfolio/package.json`, `apps/portfolio/tsconfig*.json`,
  `apps/portfolio/scripts/**`, `pnpm-lock.yaml`, `.github/workflows/site-ci.yml`.
- **Must not change:** `apps/portfolio/worker/**`, `apps/portfolio/ottabase/**`, `apps/portfolio/wrangler.jsonc`,
  `apps/portfolio/db/**`, `pnpm-workspace.yaml`, every upstream path.
- **Verification:**
  - CI, with the budget step's per-file sizes and total in the comment; the copy check prints nothing.
  - Live, against a local build: the current site (a scratch clone at `6a54247`, built and previewed) and the port
    shot at 1440×900 and 390×844, light and dark, full page; differences only inside the animated canvas. The theme
    and language toggles persist across a reload. `/`'s first HTML carries Kane's title, description, canonical and
    Open Graph tags; no framework script, stylesheet or provider loads on `/`; three.js is requested only after load;
    `/admin` and `/login` still get the framework app. The headless browser this needs is an install the brief must
    name. A real browser on a high-DPI screen needs a person and real hardware, which an agent reviewer lacks: Kane
    checks it on his own devices once the site is live (11), and until then it is listed as not verified.
- **Leaves:** the other pages (7a, 7b), the blog (8a on).
- **Size:** about 550 (estimate: the two patches add 475 and remove 98 lines by `git apply --numstat`, part of them the copied
  `index.html`; plus the budget script). Over 600, it splits into 6a (entry, chunks, fallback) and 6b (the rest of the
  page and the budget).

### 7a. `feat(pages): about, projects, experience and education`

- **Delivers:** a `Copied-from` commit with the four pages' closures (4, 5, 4 and 5 files: F35); `about.html`,
  `projects.html`, `experience.html` and `education.html`, each with its own title, description, canonical and Open
  Graph tags in the first HTML (the values Kane's `SEO.tsx` sets today); Vite inputs; the shared header and footer;
  the budget for every entry.
- **Depends on:** 6.
- **May touch:** `apps/portfolio/src/kane/**`, `apps/portfolio/about.html`, `apps/portfolio/projects.html`,
  `apps/portfolio/experience.html`, `apps/portfolio/education.html`, `apps/portfolio/public/**`,
  `apps/portfolio/vite.config.ts`, `apps/portfolio/scripts/**`.
- **Must not change:** `apps/portfolio/index.html`, `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/worker/**`,
  `apps/portfolio/ottabase/**`, `apps/portfolio/wrangler.jsonc`.
- **Verification:** CI and the copy check. Live: `/about`, `/projects`, `/experience` and `/education` each answer 200
  from static assets with their own tags in the first HTML (`curl`); shots against the current site as in 6; links
  between pages; theme and language carry across them.
- **Leaves:** contact and 404 (7b).
- **Size:** about 350 (estimate: four entries from the current `index.html`, inputs, the budget, tests).

### 7b. `feat(pages): contact, and a real 404`

- **Delivers:**
  - `contact.html` with the current EmailJS form (6 files, F35; `@emailjs/browser` 4.4.1, the version the current site's `package-lock.json` resolves). Its three EmailJS values
    are build-time variables set where the build runs, never committed; the current site's committed `.env` is not
    carried over (F36). The form behaves as today.
  - `404.html`, and a Worker rule: an HTML path with no static asset gets the framework shell (`app.html`) only when
    it is one of the framework's own routes, listed from the app's route tree; every other path gets `404.html` with
    status 404.
- **Depends on:** 7a.
- **May touch:** `apps/portfolio/src/kane/**`, `apps/portfolio/contact.html`, `apps/portfolio/404.html`,
  `apps/portfolio/vite.config.ts`, `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/worker/**`,
  `apps/portfolio/package.json`, `pnpm-lock.yaml`, `apps/portfolio/scripts/**`.
- **Must not change:** `apps/portfolio/ottabase/**`, `apps/portfolio/wrangler.jsonc`, `apps/portfolio/db/**`.
- **Verification:** CI and the copy check. Live: `curl -s -o /dev/null -w '%{http_code}'` on an unknown path prints
  404 and the body is Kane's 404; `/admin` and `/login` answer 200 with the framework shell; the contact form,
  submitted with the network intercepted, builds the EmailJS request; no email is sent.
- **Leaves:** unknown blog posts (8a).
- **Size:** about 350 (estimate).

### 8a. `feat(blog): list and post pages in Kane's look, reading the blog API`

- **Delivers:** `blog.html` and `blog-post.html` in Kane's look, from his current blog pages; they read
  `/api/blog/posts` and `/api/blog/posts/by-slug/<slug>?lang=<en|vi>` and render with `@ottabase/ottarenderer`,
  restyled by a stylesheet scoped to the post body, without the framework's global styles (F19). The Worker serves the
  two documents at `/blog`, `/vi/blog`, `/blog/<slug>` and `/vi/blog/<slug>` (K12); an unknown or unpublished slug, or
  a Vietnamese address for a post with no translation, gets `404.html` with status 404. The post page shows the author's
  name from the post's author record, or from its `meta.byline` when it has none, so it works under either answer to O1.
- **Depends on:** 7b.
- **May touch:** `apps/portfolio/src/kane/**`, `apps/portfolio/blog.html`, `apps/portfolio/blog-post.html`,
  `apps/portfolio/worker/**`, `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/vite.config.ts`,
  `apps/portfolio/scripts/**`.
- **Must not change:** `packages/**` (the site serves its own pages rather than fixing the framework's),
  `apps/portfolio/ottabase/**`, `apps/portfolio/wrangler.jsonc`.
- **Verification:** CI. Live, with two posts published locally (one in both languages, one in English only): each
  address answers as above; header, paragraph, list, code, table and quote render in Kane's fonts and colours, shot at
  both sizes, light and dark; the budget holds for both entries, or the body gives the reason and decisions records the
  exception.
- **Leaves:** tags in the first HTML (8b).
- **Size:** about 450 (estimate).

### 8b. `feat(blog): tags in the first HTML for both languages, hreflang, share image`

- **Delivers:** the app's own injector (`apps/portfolio/worker/lib/blog-seo-inject.ts`, from the template), extended
  to the four blog addresses: `<html lang>`, title, description,
  canonical, `og:*` with the share image (C11), `twitter:*`, JSON-LD `Article` (its author named as on the post page, 8a), and `hreflang` alternates for each
  language that exists plus `x-default` (English), in the first HTML (F26). The `og:image` test skipped in 2 is
  brought back or replaced.
- **Depends on:** 8a.
- **May touch:** `apps/portfolio/worker/**`, `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/public/**`,
  `apps/portfolio/src/kane/**`.
- **Must not change:** `packages/**`, `apps/portfolio/ottabase/**`, `apps/portfolio/wrangler.jsonc`.
- **Verification:** CI, with a test per tag and language. Live: `curl` the first HTML of `/blog/<slug>` and
  `/vi/blog/<slug>`; each has its language's tags and `<html lang>`, and the two point at each other.
- **Leaves:** diagrams, images and the old posts (8c); sitemap and feeds (8d).
- **Size:** about 350 (estimate).

### 8c. `feat(blog): diagrams, images, and the five existing posts`

- **Delivers:**
  - The site's override of the code block: `mermaid` code is drawn as a diagram in Kane's two themes, with Mermaid
    11.16.0 (the version the current site's `package-lock.json` resolves) loaded only on a post that has one (C9).
  - Images: `data.image` only, from the site's static assets (C10, R2).
  - A converter from the current site's `src/data/blog.en.ts` and `blog.vi.ts` to the blog's blocks, and its output as
    a generated import file: text unchanged, angle brackets escaped so `Partial<T>` survives, diagrams as `mermaid`
    code. Each post keeps its current slug, so its `/blog/<slug>` link keeps working (K12), and carries the AI line
    (K13) in O2's wording, under the author O3 names. Importing it into production is a runbook step (11).
- **Waits for Kane:** cannot merge before O2 and O3 are answered.
- **Depends on:** 8b.
- **May touch:** `apps/portfolio/src/kane/**`, `apps/portfolio/db/**`, `apps/portfolio/public/**`,
  `apps/portfolio/package.json`, `pnpm-lock.yaml`, `apps/portfolio/vite.config.ts`.
- **Must not change:** `packages/**`, `apps/portfolio/worker/**`, `apps/portfolio/ottabase/**`.
- **Verification:** CI; the reviewer re-runs the converter on the parent commit: identical output. Live: the five
  posts, imported into a local database, render in both languages with their diagrams in light and dark; Mermaid is
  not requested on a post without one.
- **Size:** about 450 (estimate).

### 8d. `feat(blog): sitemap, feeds and robots at the root`

- **Delivers:** `/sitemap.xml` built by the site: every public page and every published post in each of its
  languages, with reciprocal alternates and `x-default`, well formed (F27, R3). `/rss.xml` in English and `/vi/rss.xml`
  in Vietnamese. `/robots.txt` from the current site, pointing at the new sitemap (C12). `fast-xml-parser` 5.2.5,
  already in `pnpm-lock.yaml`, as a dev dependency for the test.
- **Depends on:** 8c.
- **May touch:** `apps/portfolio/worker/**`, `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/public/**`,
  `apps/portfolio/package.json`, `pnpm-lock.yaml`.
- **Must not change:** `packages/**`, `apps/portfolio/src/**`.
- **Verification:** CI, with a test that parses the sitemap and both feeds and checks every alternate is returned by
  its partner. Live: the three files answer 200 with the right content type and list the five posts.
- **Size:** about 400 (estimate).

### 9a. `feat(writer-api): key-authenticated drafts and publish, one post a day`

- **Delivers:** the trial's route as the start (`trial:patches/03-item6-blog-writer-route.patch`, F28): a key from a Worker secret of at least 32
  characters, compared in constant time, closed when unset; payloads checked at the boundary against the block types
  and shapes the writer may send; drafts created through the `Post` model; publish with a version snapshot; at most
  one writer post published per UTC day (C14), a second refused; the app's rate limiter in front; posts under the
  agent's own author, never Kane's account (K14).
  - **The author, as O1 is answered:** (a) a user record: 9a adds `apps/portfolio/db/agent-author.sql`, which creates a
    user with the agent's name and no password and no other way to sign in, so Kane stays the only one who can (K10).
    9a's tests apply it locally; 11's runbook applies it to production through 4's route. (b) a byline: no record;
    writer posts have no author (`authorId` may be empty, `packages/ottablog/src/ottaorm-models/Post.ts:68`) and carry
    the byline, a setting in `apps/portfolio/ottabase/`, in their `meta`. Either way the name is a setting.
  - **The AI line, checked here too:** publish refuses a writer post unless, in each language it has, its last block
    is a paragraph that starts with the AI line's wording for that language (O2, kept as a setting) and links at least
    one source. The checking script's own check (10c) is the first; this one holds if that script is wrong or the key
    leaks.
  - **The day's limit counts publishes only:** a draft that failed its checks, or was refused at publish, uses
    nothing.
  - **A switch on the site:** a setting the writer routes read on every draft and publish, refusing both when it is
    off. Kane turns it on and off in the admin; one key-authenticated call turns it off, which 10c makes after two
    failed runs in a row ([the writer study](writer-study.md), "OPERATIONS, kill switch without a deploy").
- **Depends on:** 8d.
- **Waits for Kane:** cannot start before O1 (what the agent's author is, and its name): the two answers need different
  code.
- **May touch:** `apps/portfolio/worker/**`, `apps/portfolio/ottabase/**`, `apps/portfolio/db/**`.
- **Must not change:** `packages/**`, `apps/portfolio/src/**`, `apps/portfolio/wrangler.jsonc` (the key is a secret,
  not a variable).
- **Verification:** CI, with a test per case. Live: the trial's scenario again (`trial:logs/62-blog-writer-demo.txt`:
  401, 400, 201, 404 while a draft, 200 on publish) plus a second publish on the same day refused; each call's query
  count from 4's counter.
- **Size:** about 450 (estimate: that patch adds 178 lines; the day rule, the block checks and the tests the
  rest).

### 9b. `feat(writer-api): translations, tags and the kept check report`

- **Delivers:** a Vietnamese translation for a writer post; tags; the check report stored in an app-owned table,
  readable only with the key or by the owner, never through the public API. The report records a hash of the content
  it checked, in both languages; publish is refused for a post with no stored report, one that did not pass, or one
  whose current content, in either language, no longer matches that hash. The hash is taken over the content as it
  will be published, the AI line included: the checking script adds the line, then hashes, then sends (10c), and
  publish recomputes it. A translation added to or changed on a post that is already published is refused: after
  publishing, corrections are Kane's, in the admin. The new table ships as a migration through 4's route.
- **Depends on:** 9a.
- **May touch:** `apps/portfolio/worker/**`, `apps/portfolio/ottabase/**`, `apps/portfolio/db/**`.
- **Must not change:** `packages/**`, `apps/portfolio/src/**`.
- **Verification:** CI. Live: create, translate, tag, store a passing report, publish; the post and its translation
  are public at both addresses; the report is in no public response; a failing report blocks publish; a draft edited
  after its report passed, in either language, is refused at publish until a new report covers it. The migration
  file applies to a local copy of 4's schema (this is where F13's open point, a migration that changes the schema, is
  verified).
- **Size:** about 450 (estimate).

### 10a. `feat(writer): sources, candidate format, structural checks and a dry run`

- **Delivers:** `site/writer/`, Node's standard library only (C18):
  - the allow-list of sources, each with its host, path pattern, feed and licence class, started from the blog-job
    study's list ([the writer study](writer-study.md); the list itself is Kane's answer to O4);
  - discovery (items at most 48 hours old, nothing repeated) and fetching (HTTPS GET, allow-listed paths only, private
    addresses refused, size and time caps);
  - the candidate post as a strict JSON format, in the block types 9a accepts;
  - the structural checks: format, every link on the allow-list and fetched in this run with 200, structure and
    length, and a screen of source text for instructions aimed at the agent. The screen's look for bidi-control and
    tag characters reads the extracted text before normalization removes them: as copied in
    [the writer study](writer-study.md), check C11 reads `T`, which `N` has already cleaned, so it could never fire;
  - a dry run that runs everything against a local Worker and publishes nothing; this entry has no publish code;
  - `site/docs/writer.md`, and its line in the [index](README.md).
- **Depends on:** 9b.
- **Waits for Kane:** cannot merge before O4 (the source list) is answered.
- **May touch:** `site/writer/**`, `site/docs/writer.md`, `site/docs/README.md`, `.github/workflows/site-ci.yml`.
- **Must not change:** `apps/**`, `packages/**`.
- **Verification:** unit tests, `site/writer/**/*.test.mjs` on Node's own runner, which this entry adds to CI as the step
  `node --test "site/writer/**/*.test.mjs"`: a good candidate passes, and each broken one fails exactly its check. Live: three dry
  runs on three days' real feeds, their reports in the comment.
- **Size:** about 550 (estimate, from the check definitions in [the writer study](writer-study.md)).

### 10b. `feat(writer): content checks against the sources, in both languages`

- **Delivers:** quotations verbatim and capped by licence class; overlap with each source capped; every number,
  version, date and API name found in a cited source; a second model, with no tools, labels each sentence against the
  sources, and code verifies every quotation it gives; no topic repeated within a window. The English post is written
  from the sources and the Vietnamese one from the English: the claim and hard-token checks run on both, the overlap
  check on the English. Thresholds start from [the writer study](writer-study.md)'s values and are set from dry runs.
- **Depends on:** 10a.
- **Waits for Kane:** cannot start before O8 (the second model and its budget), nor merge before O4's thresholds.
- **May touch:** `site/writer/**`, `site/docs/writer.md`.
- **Must not change:** `apps/**`, `packages/**`.
- **Verification:** unit tests per check, as in 10a, run by the CI step 10a adds; dry runs with the new checks, their measured values against the
  thresholds in the comment.
- **Size:** about 600 (estimate).

### 10c. `feat(writer): the AI line, publishing, and the scheduled start`

- **Delivers:**
  - The AI line (K6, wording O2), in the post's language, listing the sources it cites, added by the checking script
    at the end of the post; the model never writes it. The script adds it before it takes the content's hash, so the
    report covers the line, and 9a and 9b check both again at publish.
  - Publishing through 9a and 9b only when every check passed (K1); a post that fails stays a draft with its report.
  - One message to Kane per run, quiet days included, where O9 says.
  - Stopping: the file `STOP` in the state folder of the writer's installed copy. It belongs to the checking script's
    OS user; that user, the coordinator and Kane can create it, the writing agent's user cannot. The script reads it
    at the start of every run and creates it itself after two failed runs in a row ([the writer
    study](writer-study.md), "OPERATIONS, after two failed days"). The schedule itself is switched off in the
    scheduler, by the coordinator or Kane. On the site, 9a's switch stops drafts and publishes whatever the build server
    does, and the script turns it off itself after two failed runs in a row. Rotating the site key is
    `wrangler secret put` of a new key and the same key into the checking script's key file, done by whoever O5 names for
    production, never from a worktree.
  - A failed day: the post stays a draft with its report, for Kane to read or delete in the admin. The writer does not
    try it again, that day or later (its topic stays blocked), and it does not count against the one-post-a-day limit,
    which counts publishes only (9a).
  - The scheduled start: the scheduler starts the writing agent on the build server (K2) from an installed copy of a
    merged commit, never a worktree, as its own OS user, with the site key readable only by the checking script's user
    ([the writer study](writer-study.md)'s two-user split). Creating those users is a root action on the build server: Kane's, asked
    first. The scheduler entry is created switched off; 11 switches it on after the cutover.
- **Depends on:** 10b.
- **Waits for Kane:** cannot merge before O1 (the agent's name), O2 (the AI line) and O9 (the message's channel).
- **May touch:** `site/writer/**`, `site/docs/writer.md`.
- **Must not change:** `apps/**`, `packages/**`.
- **Verification:** CI, with the unit tests run by the step 10a adds. Live, against a local Worker: a passing run publishes one post with the AI line
  in both languages and its sources; a failing run leaves a draft and its report; a second run the same day is
  refused; the stop file stops the next run.
- **Size:** about 400 (estimate).

### 11. `docs(ops): deploy and cutover runbook`

- **Delivers:** `site/docs/runbook.md`, and its line in the [index](README.md): the resources (D1, KV, the
  rate-limiter ids, the Worker), the secrets and build variables, first setup through 4's SQL, the five posts' import, the agent's author record if O1's answer is (a) (`apps/portfolio/db/agent-author.sql` from 9a),
  the deploy command, the custom domain in `apps/portfolio/wrangler.jsonc`, moving `kanenguyen.com`'s name servers to
  Cloudflare (only Kane can, at the registrar), switching the writer's schedule on, retiring the old hosting once the
  new site has served as long as O7 says, and rollback for each step (the previous Worker version; the old name servers
  while the old hosting still exists). It follows 5's outcome. If the upstream base is more than a month old, an update
  (12) lands first.
- **Depends on:** 10c, and 5's result.
- **Waits for Kane:** cannot merge before O5 (who deploys) and O7 (when the old hosting goes). O6 is answered: the
  Free plan (K15).
- **May touch:** `site/docs/runbook.md`, `site/docs/README.md`, `apps/portfolio/wrangler.jsonc`.
- **Must not change:** every other path.
- **Verification:** the reviewer follows the runbook on a fresh local database with local flags in place of
  `--remote`, through first setup, the posts' import and the first sign-in; every secret it names is read by the code
  (`grep`); every forward step has its rollback. The real run is done by whoever O5 names, after merge.
- **Size:** a document, plus a few lines of configuration.

## Checking the "May touch" globs

Two things must hold: every glob matches a path that exists now or that its own entry or an earlier one creates, and no
path can match two entries that run at the same time (12 and 6). This reads the globs from this page, takes today's
paths from Git, maps the template's paths to `apps/portfolio` for what 2 creates, and adds the paths each later entry
names as new. For the overlap it compares the globs themselves: a path matched by two globs starts with both their
literal prefixes (the text before the first `*`, `?` or `[`), so if neither prefix starts with the other, no path,
listed or not, can match both. Run from the repository root:

```sh
python3 -I - site/docs/plan.md <<'EOF'
import fnmatch, re, subprocess, sys
text = open(sys.argv[1], encoding="utf-8").read()
order = ["1", "2", "3", "4", "12", "6", "7a", "7b", "8a", "8b", "8c", "8d", "9a", "9b", "10a", "10b", "10c", "11"]
together = [("12", "6")]
git = subprocess.run(["git", "ls-files"], capture_output=True, text=True, check=True).stdout.split()
template = [p.replace("apps/otta-web/", "apps/portfolio/", 1) for p in git if p.startswith("apps/otta-web/")]
created = {
    "2": template + ["pnpm-lock.yaml", ".github/workflows/site-ci.yml", "site/checks/scan.sh"],
    "4": ["apps/portfolio/db/init.sql", "site/docs/database.md"],
    "12": ["site/update/apply.mjs", "site/docs/update.md", "OTTABASE_LOCAL.md", ".ottabase-upstream.json",
           ".github/workflows/site-ledger.yml"],
    "6": ["apps/portfolio/src/kane/entry.tsx", "apps/portfolio/app.html", "apps/portfolio/scripts/first-load.mjs"],
    "7a": [f"apps/portfolio/{n}.html" for n in ("about", "projects", "experience", "education")],
    "7b": ["apps/portfolio/contact.html", "apps/portfolio/404.html"],
    "8a": ["apps/portfolio/blog.html", "apps/portfolio/blog-post.html"],
    "10a": ["site/writer/run.mjs", "site/docs/writer.md"],
    "11": ["site/docs/runbook.md"],
}
globs = {}
for block in re.split(r"(?m)^### ", text.split("## The entries", 1)[1])[1:]:
    may = re.search(r"\*\*May touch:\*\*(.*?)(?=\n- \*\*|\Z)", block, re.S)
    if may:
        globs[block.split(".", 1)[0]] = re.findall(r"`([^`]+)`", may.group(1))
match = lambda g, p: fnmatch.fnmatchcase(p, g.replace("**", "*"))
bad = 0
for i, pr in enumerate(order):
    known = set(git) | {p for earlier in order[: i + 1] for p in created.get(earlier, [])}
    for g in globs[pr]:
        n = sum(match(g, p) for p in known)
        bad += n == 0
        print(f"{pr:4} {g:42} {n}")
prefix = lambda g: re.split(r"[*?\[]", g, maxsplit=1)[0]
for a, b in together:
    shared = [(x, y) for x in globs[a] for y in globs[b] if prefix(x).startswith(prefix(y)) or prefix(y).startswith(prefix(x))]
    bad += len(shared)
    print(f"{a} and {b} may share a path through:", shared or "no pair of globs")
print("entries checked:", sorted(globs) == sorted(order), "problems:", bad)
raise SystemExit(1 if bad or sorted(globs) != sorted(order) else 0)
EOF
```

`fnmatch`'s `*` also crosses `/`, so a `**` glob matches everything under its folder, and any glob matches at least the
paths Git would match. The prefix test can report a pair that could never really meet; it never misses one that can.
