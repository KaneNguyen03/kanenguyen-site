# The Free-plan test (entry 5)

Kane chose to try the Free plan first, on his real Cloudflare account (decision K4), with a limited token he creates and
the coordinator runs (K9). This is the first thing that touches that account, and it is not a pull request, so this page
is written to be followed step by step without guessing. It looks at three things, records what it sees, then removes
everything it made.

1. Does first setup complete on Free, through the SQL route of entry 4?
2. Does a sign-in stay inside Free's 10 ms of CPU per request?
3. Do KV and the sign-in rate limiter exist and work on Free?

It hands down no verdict. Each observation is recorded raw, as the request, the response, the CPU figure or the count,
and [What is recorded](#what-is-recorded-and-how-to-read-it) says what each suggests and what could make it misleading.
Whether to pay for Workers Paid is Kane's decision (O6, answered as [K15](decisions.md#kanes-decisions)), made from
those records; this page computes no pass or fail.

Code lines below are read in this repository at `de47fd47`, the merge of entry 3, in `apps/portfolio`, the app this test
deploys; a path that starts with `packages/` or `apps/otta-web/` is read from the repository's root at the same commit.

## Who does what

| Who         | Does                                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Kane        | Confirms the plan and that no resource has these names (step 0); creates and later revokes the token; opens the setup address the coordinator sends him, which carries the setup token, and types his own owner password into the framework's setup page (step 7); signs in three times (step 8); reads the CPU figures (step 8); decides, from the records, anything that spends money or keeps anything. |
| Coordinator | Runs every command, from a clean checkout of `main` at entry 4's merge commit in its own folder, never from a builder's worktree; keeps the evidence; runs the teardown. |
| No agent    | Ever sees Kane's owner password. The only sign-ins an agent sends use addresses that have no account (step 8).                              |

Run it after entry 4 merges, beside 12 and 6a. It uses the `workers.dev` address only, never `kanenguyen.com`.

## Names

| What                   | Name                                                                          | Where the name comes from                                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Worker                 | `portfolio-production`: Wrangler adds `-production` to the config's `name` when it deploys `--env production` | `name` in `apps/portfolio/wrangler.jsonc` (C1); the framework's own deploy passes `--env` (`packages/cli/src/commands/deploy.ts:619-628`). Step 5 records the name Wrangler prints, and the teardown uses that. |
| D1 database            | `ottabase-portfolio-db`                                                       | `env.production`'s `database_name`, which `otta new` renames per app ([`docs/NEW_APP.md`](../../docs/NEW_APP.md), section 2)   |
| KV namespace           | `portfolio-kv`                                                                | The framework's title rule for production, `<worker name>-kv` (`packages/scripts/src/cli/cf-app.ts:136`)                     |
| Rate limiters          | `OBCF_RATE_LIMITER` (10 requests per 60 s) and `OBCF_RATE_LIMITER_UPLOADS` (60 per 60 s), with the `namespace_id`s in the generated `wrangler.jsonc` | `wrangler.jsonc:136-156` and `224-239`. The scaffold replaces the template's ids with ones no other app in `apps/` holds (`packages/cli/src/commands/new.ts:505-538`). |
| Filled config          | `apps/portfolio/wrangler.production.jsonc`, on the coordinator's disk only    | `.gitignore` ignores `wrangler.*.jsonc`                                                                                     |
| Evidence               | `free-plan-test/` in the coordinator's evidence folder                         | [rules](rules.md#evidence)                                                                                                  |

## The token

Kane creates one API token for this account, with an expiry of two days, and these rights and no others:

| Right (account level)        | Used by                                                                 |
| ---------------------------- | ----------------------------------------------------------------------- |
| Workers Scripts: Edit        | step 5 (deploy), step 6 (secrets), the teardown (delete the Worker)     |
| D1: Edit                     | step 2 (create), step 4 (import), the teardown (delete)                 |
| Workers KV Storage: Edit     | step 2 (create), step 10 (read back), the teardown (delete)             |
| Workers Tail: Read           | steps 8 and 9 (`wrangler tail`)                                         |

No zone right and no billing right. The coordinator keeps the token and the account id only in its shell's environment
(`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) for this run: never in a file, the repository, a log or a message.
The right names are as Cloudflare's token page showed them when this was written; they are checked again when Kane
creates the token.

If a step fails for lack of a right, the test stops there. The coordinator tells Kane which right the step needed, and
the [teardown](#teardown) runs for what exists; if Kane adds the right and wants the test run again, it starts again
from step 0. Nobody else widens the token.

## Secrets

| Secret                   | Generated by                                                                                 | Kept                                                                                     | Why                                                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `AUTH_SECRET`            | The coordinator: `openssl rand -base64 48`, piped straight into `wrangler secret put`        | In the Worker only; never written down. Gone with the Worker at teardown.                | Signs sessions. Production has no fallback (`wrangler.jsonc:186-189`).                                                     |
| `AUTH_URL`               | The `workers.dev` address step 5 prints                                                      | In the Worker                                                                            | The framework's deploy sets it the same way (`packages/cli/src/commands/deploy.ts:657`).                                                             |
| `BOOTSTRAP_OWNER_SECRET` | The coordinator, the same way, into a shell variable                                         | In the Worker until step 7 ends, then deleted. Handed to Kane once, on the coordinator's private channel with him, never on GitHub. | Every setup call must carry it in `X-Bootstrap-Secret`, and production refuses setup without it (`worker/bootstrap/routes.ts:98-118`). Once deleted, the setup page is locked. |

Not set, on purpose: `MIGRATION_SECRET` (the test runs no migration), `CRON_SECRET` (entry 3 removes the cron),
`TURNSTILE_SECRET_KEY` (the bot check runs only when it is set, `worker/lib/turnstile.ts:13`, and step 8's scripted
sign-ins need it off), `BLOG_PREVIEW_SECRET` (falls back to `AUTH_SECRET`, `worker/lib/utils.ts:143-144`),
`AI_CREDENTIAL_SECRET` (the blog preset has no AI package). Kane's owner password is not a secret any command handles:
he types it into the setup page.

Every `wrangler` below is the checkout's own Wrangler, the app's dev dependency (`apps/otta-web/package.json:164`) at
the version `pnpm-lock.yaml` pins, run in `apps/portfolio` as `pnpm exec wrangler …` once step 1 has installed it. No
Wrangler installed elsewhere on the machine is used. Paths in these commands are relative to `apps/portfolio`, and
`$W` stands for `--env production --config wrangler.production.jsonc`.

## Steps

0. **Check before anything is created.** Kane confirms, in his dashboard, that the account's Workers plan is Free, and
   that it has no Worker, D1 database or KV namespace with the names above. If the plan is Paid, stop: Free cannot be
   measured there, and Kane decides what to do. Nothing exists yet, so nothing is torn down.
1. **Build, then check the account.** In a clean checkout of `main` at entry 4's merge commit, with
   `TURBO_TELEMETRY_DISABLED=1` and `WRANGLER_SEND_METRICS=false`: `HUSKY=0 pnpm install --frozen-lockfile`,
   `pnpm build:pkg`, `pnpm otta build portfolio`. Then, with the token set, `wrangler --version`, `wrangler whoami`,
   `wrangler d1 list` and `wrangler kv namespace list`; record the version and that none of the names exists.
2. **Create.** `wrangler d1 create ottabase-portfolio-db` and `wrangler kv namespace create portfolio-kv`; record both
   ids.
3. **Fill the config.** Copy `wrangler.jsonc` to `wrangler.production.jsonc` and, in `env.production` only, put the two
   ids in place of the D1 and KV placeholders. Change nothing else.
4. **Schema, from outside the Worker.**
   `wrangler d1 execute ottabase-portfolio-db --remote $W --file db/init.sql`. Record its exit status.
5. **Deploy.** `wrangler deploy $W`. Record the Worker name, the address and the bindings it prints. If Wrangler asks
   to register a `workers.dev` subdomain, stop (and tear down): that is an account setting, and Kane decides.
6. **Secrets.** `openssl rand -base64 48 | wrangler secret put AUTH_SECRET $W`; the address from step 5 into `AUTH_URL`
   the same way; then `BOOTSTRAP_OWNER_SECRET` from a shell variable. Send the setup token to Kane.
7. **Setup, by Kane.** In production `<address>/__bootstrap__` answers 401 until the setup token is on the address as
   its `secret` query parameter (`worker/bootstrap/routes.ts:113`), percent-encoded: with a base64 token as it is, the
   page can still answer 401, since a `+` in a query reads as a space, and on 17 December 2026 it did. The coordinator sends Kane that
   full address, the way it sends the token (step 6); the token field (`worker/bootstrap/pages.ts:998`) is inside the
   page that opens, and the page fills it from the address (`worker/bootstrap/pages.ts:1265-1266`). The page resumes at the first step that still has work
   (`worker/bootstrap/pages.ts:1843-1862`): after step 4 the Database step is already done (more than 5 tables), and so is Roles if the
   import seeded them (5 roles or more). If it opens on Database, stop: the import did not take, and pressing that
   button would run `init` (183 queries in the trial, above the 50 it had for Free, which is out of date: F10), so the test stops and the teardown runs. Otherwise Kane presses the remaining steps: Roles if shown
   (`seed`), Owner, where he types his email and his own password (`worker/bootstrap/pages.ts:1133-1139`; the request carries them,
   `worker/bootstrap/routes.ts:528-552`), and Launch (`finalize`). Before Kane starts, the coordinator calls
   `GET <address>/__bootstrap__/api/status` with the `X-Bootstrap-Secret` header and records `bindings`: once the state
   is READY, the call returns the state and a time and nothing else. After Launch it calls it again, records `state`,
   and runs `wrangler secret delete BOOTSTRAP_OWNER_SECRET $W`.
8. **Sign-in CPU.** The coordinator starts `wrangler tail <worker> --format json`, writing to the evidence folder. The
   tail is not complete under a burst (step 9), so before a result rests on it, the coordinator checks that it recorded
   a request the coordinator sent itself. Sign-ins are sent the way the trial did (`trial:tools/auth.sh:8-14`: `GET /api/auth/csrf`, then
   `POST /api/auth/callback/credentials` with `email`, `password` and `csrfToken`), each with its own address that has
   no account and the same wrong password, one every 10 seconds:
   - first one warm-up, `cpu-00@example.invalid`, left out of the count: an isolate computes the framework's dummy hash
     on its first such sign-in (`packages/auth/src/crypto.ts:128-133`), so that request costs two hashes, not one;
   - then twenty counted ones, `cpu-01@example.invalid` to `cpu-20@example.invalid`. An address without an account
     still costs one full password hash, the same work as a real sign-in (`packages/auth/src/backend-handler.ts:204-209`);
   - 10 seconds apart stays under the sign-in limiter's 10 per 60 seconds per address of origin
     (`worker/routes/auth.ts:957-978`, `wrangler.jsonc:224-231`), and one try per address stays under the cap of 10
     tries per address in 15 minutes (`packages/auth/src/factors.ts:280-305`); no real account collects a failed try.

   Then Kane signs in at `<address>/login` three times in his own browser and says whether each worked. In his
   browser a sign-in with his password and a visit while a session is still live look alike, and on 17 December 2026
   "signed in three times" was read both ways. A sign-in with a password shows in the tail as a
   `POST /api/auth/callback/credentials` and in KV as a new `auth:usr:<user id>:sess:<session id>` key; a visit with a
   live session makes neither. A sign-in followed by a sign-out leaves an `auth:usr:<user id>:revoked-jti:<session id>`
   key instead of the `sess` key (`packages/auth/src/session-store.ts:989-1000`). The tail's check above does not show
   that it caught his requests, so a sign-in of his with no credentials call in the tail is told apart by step 10's key
   list, and is recorded as unknown if that list is not whole. He reads the Worker's CPU time per request (median and
   highest) on its Metrics page in the dashboard and reports the figures.
   Those figures pool every request the Worker served in the period, page loads and the warm-up included; the tail's
   entry for each sign-in is the per-request figure to read.
9. **The sign-in rate limiter.** After a full minute's pause, twenty sign-ins inside 20 seconds, again each with its own
   address (`limit-01@example.invalid` to `limit-20@example.invalid`), recording each answer's status and code. The
   limiter answers 429 with code `RATE_LIMITED` (`worker/lib/rate-limiting.ts:177-178`); a 429 with code
   `TOO_MANY_ATTEMPTS` would be the per-address cap instead (`packages/auth/src/backend-handler.ts:270-278`), which one
   try per address rules out. The record of this step is the client's answers: the tail is not complete under a burst,
   and on 17 December 2026 it recorded 23 of this step's 40 requests.
10. **KV, written by the Worker and read back.** At the end of setup the Worker writes the platform state to its KV
    through the binding (`worker/bootstrap/routes.ts:811`, `worker/bootstrap/state-resolver.ts:57-69`). The coordinator
    reads that key back: `wrangler kv key get "_ottabase:platform_state" --namespace-id <kv id> --remote` (the key's name,
    `worker/bootstrap/types.ts:61`), and records the output. It then lists the keys,
    `wrangler kv key list --namespace-id <kv id> --remote`, and keeps the list whole, with placeholders for the user id
    and session id in each key's name and for the browser string, IP address and place each session carries
    (`packages/auth/src/session-store.ts:558-563`): a new `sess` key, or a `revoked-jti` key after a sign-out, is how
    step 8 tells a sign-in with a password from a visit.
11. **Teardown**, below.

The uploads limiter, `OBCF_RATE_LIMITER_UPLOADS`, is not exercised: uploads are off without R2 (C6, F17), and reaching
that limiter takes a signed-in user making more than 60 uploads a minute. The test records only that the deploy accepted
the binding.

## What is recorded, and how to read it

| Observation                      | Recorded raw                                                                                                        | Suggests                                                                                       | Could mislead                                                                                                                                                                                                       |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First setup                      | Step 4's command, exit status and output; each setup call the page made, with its answer; step 7's status response  | Whether the SQL route and the setup page complete on Free                                      | A refusal for the query count and a fault in `init.sql` look alike at first; the output says which. A fault in the file goes back to entry 4.                                                                     |
| Sign-in CPU                      | For the warm-up and each of the 20: the request time, the answer's status and code, and the tail's entry for it (outcome, and CPU time if the tail shows it); Kane's 3 sign-ins, worked or not; the dashboard's median and highest CPU time | Whether a sign-in fits Free's 10 ms of CPU                                                     | Any request served by an isolate that has not yet computed the dummy hash does two hashes: the warm-up removes this for the first isolate only, and a new isolate can appear at any time. The dashboard's median and highest pool every request the Worker served, not only sign-ins: read the tail's entry for each sign-in first. Kane's own sign-ins are the closest to real use. The trial measured 17.5 to 26.1 ms in Node, not workerd (F29). |
| The sign-in limiter              | Each of the 20 tries: time, status and code                                                                         | The binding exists and limits on Free if at least one try answers `RATE_LIMITED`               | Which try is first refused is not the point: how exactly the binding counts was not verified, and tries landing on different Cloudflare locations may be counted apart.                                            |
| KV                               | The deploy's binding list; step 10's output                                                                         | The Worker writes KV through its binding if step 10 prints `READY`; step 10 reads through the API, so it shows the write only                   | The status page's `bindings.kv` only says the binding is configured (`worker/bootstrap/state-resolver.ts:26-29`), and its `state` falls back to D1 when KV does not say READY (`worker/bootstrap/state-resolver.ts:263-281`); the Worker's KV write failing does not fail setup (`worker/bootstrap/state-resolver.ts:65-68`). |
| The uploads limiter              | The deploy's binding list                                                                                           | Only that the binding was accepted                                                             | It is never called (above).                                                                                                                                                                                         |

The coordinator records; Kane reads. The records and Kane's decision on O6 go into [decisions](decisions.md), dated,
through a `docs(plan)` pull request, and entry 11 is written for the plan he chooses.

## Teardown

The teardown runs whenever the test ends: after step 10, and also at once whenever it stops early, at any step and for
any reason. It removes what exists at that point, from the table below, unless Kane says to keep something (C23 in
[decisions](decisions.md)). If the token has expired by then, Kane creates a fresh one with the same rights for the
teardown, and revokes it after.

| After step | Exists on the account                                                                                                        | Exists on the coordinator's disk                     |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| 0          | Nothing                                                                                                                      | Nothing                                              |
| 1          | Nothing                                                                                                                      | The checkout and its build output                    |
| 2          | The D1 database and the KV namespace, each one whose create succeeded                                                         | The same                                             |
| 3, 4       | The same; after 4 the database holds the schema                                                                              | The same, and `apps/portfolio/wrangler.production.jsonc` |
| 5, 6       | The same, and the Worker, live on its `workers.dev` address, with the secrets set so far                                      | The same                                             |
| 7 to 10    | The same, and in the database Kane's owner account; in KV the platform state. `BOOTSTRAP_OWNER_SECRET` is gone once step 7 ends | The same, and the evidence                           |

In this order, each command and its result recorded, skipping what does not exist:

1. `wrangler delete --name <worker>`: the Worker, its secrets and its limiters.
2. `wrangler d1 delete ottabase-portfolio-db`: the database, with the owner account Kane made in step 7.
3. `wrangler kv namespace delete --namespace-id <kv id>`.
4. `wrangler d1 list` and `wrangler kv namespace list` show neither name, and `wrangler deployments list --name <worker>`
   answers that the Worker does not exist (code 10007). The address from step 5, if it existed, answers 404; that alone
   does not show the Worker gone, since on 17 December 2026 the live Worker answered 404 to a `GET /login` not sent the
   way a browser sends it.
5. On the coordinator's disk: `apps/portfolio/wrangler.production.jsonc` and the checkout's build output deleted. The
   evidence stays.
6. Kane revokes the token. A `workers.dev` subdomain that step 5 registered, if any, is an account setting: it stays
   unless Kane removes it.

## Where the records go

The commands and their output go to `free-plan-test/` in the coordinator's evidence folder, with the account id, the
token, the `workers.dev` subdomain, Kane's email address and every IP address removed: the tail's entries carry the
address each request came from, Kane's own sign-ins included.
