# The database: first setup and migrations

The schema reaches D1 as a SQL file applied from outside the Worker, with `wrangler d1 execute --file`; the setup steps
after it, Roles, Owner and Launch, run inside the Worker. Entry 4 built it so when the trial had 50 as the most D1
queries one Worker request may send on Cloudflare's Free plan (F10). The framework's own first setup sends 183 in one
request (the setup page's Database step, `POST /__bootstrap__/api/init`, F10), and its migrator sends 125 on a
database that is already up to date (the admin page's Migrate button, `POST /api/ottaorm/init`, F13).

The figure of 50 is out of date: Cloudflare gives 1,000 queries for one Worker invocation on Free ([D1
limits](https://developers.cloudflare.com/d1/platform/limits/), read on 29 December 2026), and both send fewer. The SQL
file stays the way in for other reasons. Its import and the steps after it ran on a real account on Free ([the
records](decisions.md#the-free-plan-tests-records-17-dec-2026)); the framework's own setup was not tried there. A
migration's file can be read before it is applied. And neither button is one to press on the live site, for what it does
there ([below](#which-init-each-procedure-uses)).

The Free-plan test (entry 5) and the runbook (entry 11) apply the file to the real account. A builder or reviewer runs
only the local steps (`--local`); every `--remote` command below is the runbook's.

Commands run in `apps/portfolio`, after `HUSKY=0 pnpm install --frozen-lockfile`, `pnpm build:pkg` and
`pnpm otta build portfolio` (`wrangler dev --env production` serves `dist`), with `TURBO_TELEMETRY_DISABLED=1` and
`WRANGLER_SEND_METRICS=false`. `$W` stands for `--env production --config wrangler.production.jsonc`, the filled
config of [the Free-plan test](free-plan-test.md#names).

## Which init each procedure uses

| Procedure                          | Init                                         | Where it runs                                                                    | KV                                                                   |
| ---------------------------------- | -------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Writing `db/init.sql`              | The setup page's, `POST /__bootstrap__/api/init` | `wrangler dev` on an empty local database in a temporary folder, then discarded | It wipes the whole KV namespace first: the temporary local one only. |
| Writing a migration                | The migrator's, `POST /api/ottaorm/init`     | `wrangler dev` on a local copy of production's database                          | It does not wipe KV; it records package installs in the local one.  |
| First setup and migrations in production | Neither                                 | `wrangler d1 execute --remote --file` applies the file; no init request is sent | Untouched by the file; setup's last step writes the platform state.  |

Never press the setup page's Database step or the admin page's Migrate button on the live site. The Database step wipes
the live KV namespace (sessions, caches, rate counts) before it starts (`apps/portfolio/worker/bootstrap/routes.ts:405`);
once setup is done, the page no longer offers it. The Migrate button is refused there, since `MIGRATION_SECRET` is not
set (`apps/portfolio/worker/lib/db-utils.ts:59-62`): leave it unset.

Never run `pnpm db:push`: drizzle-kit plans to drop `organizations` and `scheduled_tasks`, which the Drizzle schema does
not export (review of entry 2). No SQL here is produced or applied through drizzle-kit.

## What `db/init.sql` holds

The database the setup page's Database step leaves, dumped: 34 tables, 106 indexes, the platform state
`BOOTSTRAPPING`, the 7 core migrations marked as run, 12 permissions, and the roles `admin`, `editor` and `viewer`, whose
ids the migrator fixes. It leaves out what the later setup steps write: the other roles, the brand kit, the layout
route mappings and the `scheduled_tasks` row for the audit-log prune, which Roles (`seed`) creates in production as it
does on any install. That row runs only from the cron trigger, which entry 3 removed, so nothing runs it by itself;
the admin's Cron page can still run it by hand.

The dump replaces each random id with a numbered fixed one of the same shape, in the order it first appears (the 12
permission ids, 32 hexadecimal characters each; any version 4 UUID), and every millisecond time with the commit time
of the commit the file is generated on. So the same commit always gives the same bytes.

## Writing `db/init.sql` again

Needed when the framework's schema changes (an upstream update, entry 12). On the commit before the generated one:

1. Move `.dev.vars` and `.dev.vars.production` aside if they exist: the script passes its own random secrets, and
   Wrangler would read those files instead.
2. `node db/schema-sql.ts init --at "$(git log -1 --format=%ct)"`. It starts `wrangler dev --local --env production`
   on an empty database in a temporary folder, sends the setup page's init, stops if the answer is not 200 with
   `success: true` and no errors, then dumps, normalises, writes `db/init.sql` and removes the folder.
3. Run it again in a second fresh install and compare the two files byte for byte.
4. Commit the file alone, with `Generated-by: node apps/portfolio/db/schema-sql.ts init --at <that time>`. The reviewer
   regenerates it on the parent commit with nothing ignored.

## First setup

On a new, empty D1 database (the Free-plan test's steps 2 to 7 hold the account side: create, fill the config, deploy,
secrets):

1. `wrangler d1 execute ottabase-portfolio-db --remote $W --file db/init.sql`; record the exit status.
2. Deploy, and set `AUTH_SECRET`, `AUTH_URL` and `BOOTSTRAP_OWNER_SECRET`.
3. Open `<address>/__bootstrap__` with the setup token. It opens past Database (more than 5 tables). If it opens on
   Database, the import did not take: stop, and do not press it.
4. Press Roles (`seed`), then Owner (`create-owner`, where Kane types his own email and password), then Launch
   (`finalize`). Then delete `BOOTSTRAP_OWNER_SECRET`.

Each step's D1 queries, counted locally with `wrangler dev --env production` on a database made from `init.sql`
(entry 4's verification comment; the trial counted the same, F11):

| Request                                  | Queries |
| ---------------------------------------- | ------: |
| `POST /__bootstrap__/api/seed`           |      28 |
| `POST /__bootstrap__/api/create-owner`   |      41 |
| `POST /__bootstrap__/api/finalize`       |       6 |
| The owner signs in (`POST /api/auth/callback/credentials`) | 21 |

## A migration

When an update changes the schema of a live site. The files hold production's rows (accounts, password hashes): keep
them out of the repository and every temporary folder, in the run's evidence folder (`$E` below, a folder outside the
checkout), and delete the exports when the run is recorded. From the export to step 4, change nothing on the live site:
the file replays what the migrator did to the export, not the checks it made, so a row added in between can be added
twice.

1. Export production: `wrangler d1 export ottabase-portfolio-db --remote $W --output "$E/current.sql"`.
2. Locally, with the update's code checked out and built, and `.dev.vars` and `.dev.vars.production` moved aside as for
   `init.sql`: `node db/schema-sql.ts migration "$E/current.sql" "$E/migration.sql"`. In a new folder beside `migration.sql`,
   which it removes at the end, it loads `current.sql` into an empty local database,
   runs the migrator (`POST /api/ottaorm/init`) with the query counter recording, stops if the answer is not 200 with
   `success: true` and no errors, and writes every statement that request sent except reads (`SELECT`, `EXPLAIN`,
   `PRAGMA` without a value), with its parameters written in. It dumps the local copy before and after the migrator and
   prints `migrator: up to date` only when the two dumps are the same, indexes and rows included; otherwise it prints
   what the migrator added (tables, columns, migrations) and how many statements of the dump changed.
3. Read `migration.sql`. Most of it is `CREATE ... IF NOT EXISTS`, which changes nothing where the object exists.
4. Apply it: `wrangler d1 execute ottabase-portfolio-db --remote $W --file "$E/migration.sql"`.
5. Check: export again and run step 2 on the new export. It must print `migrator: up to date`.

The file is right only for the database it was made from: write it from a fresh export just before applying it. It
cannot carry every value: the script stops on a blob parameter, a NUL byte or a statement over D1's 100 KB limit makes
the apply fail (locally it rolled back), a lone UTF-16 surrogate is stored as U+FFFD, and a number bound into a text or
untyped column is stored as the file writes it (`1`), where the migrator's own bound write gives `1.0` or a REAL.

## The query counter

`worker/lib/d1-counter.ts` counts the D1 queries of each request, a batch or an exec as one. It is on only for a
request to `127.0.0.1` or `localhost` (`wrangler dev --local` keeps the request's own host), and only when `wrangler dev`
is started with `--var D1_QUERY_COUNTER:count` (one `[d1-count] <method> <path> <status> queries=<n>`
line per request) or `--var D1_QUERY_COUNTER:sql` (also one `[d1-sql]` line per statement with its parameters: they
can hold password hashes and tokens, so keep such logs private). No `wrangler.jsonc` environment sets the variable, and
a test fails if one does; unset, every request goes straight to the Worker's own handler. The count is one counter for
the whole Worker, read before and after each request, so it is right only for requests sent one at a time, as the
scripts and the setup page send them. It does not see a query sent through `withSession()`, or one deferred past the
response with `ctx.waitUntil`; the framework's counted paths use neither (review of entry 4).
