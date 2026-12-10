# The Free-plan test (entry 5)

Kane chose to try the Free plan first, on his real Cloudflare account (decision K4), with a limited token he creates and
the coordinator runs (K9). This is the first thing that touches that account, and it is not a pull request, so this page
is written to be followed step by step without guessing. It answers three questions, then removes everything it made.

1. Does first setup complete on Free, through the SQL route of entry 4?
2. Does a sign-in stay inside Free's 10 ms of CPU per request?
3. Do KV and the two rate limiters exist and work on Free?

Code lines below are in this repository at `23a98342` (`repo:` in [the findings](trial-findings.md#how-sources-are-named)),
in `apps/otta-web`, the template entry 2 copies to `apps/portfolio`.

## Who does what

| Who         | Does                                                                                                                                       |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Kane        | Confirms the plan and that no resource has these names (step 0); creates and later revokes the token; types the setup token and his own owner password into the framework's setup page (step 7); signs in three times (step 8); reads the CPU figures (step 8); decides every outcome that spends money or keeps anything. |
| Coordinator | Runs every command, from a clean checkout of `main` at entry 4's merge commit in its own folder, never from a builder's worktree; keeps the evidence; runs the teardown. |
| No agent    | Ever sees Kane's owner password. The only sign-ins an agent sends use addresses that have no account (step 8).                              |

Run it after entry 4 merges, beside 12 and 6. It uses the `workers.dev` address only, never `kanenguyen.com`.

## Names

| What                   | Name                                                                          | Where the name comes from                                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Worker                 | `portfolio-production`: Wrangler adds `-production` to the config's `name` when it deploys `--env production` | `name` in `apps/portfolio/wrangler.jsonc` (C1); the framework's own deploy passes `--env` (`packages/cli/src/commands/deploy.ts:619-628`). Step 5 records the name Wrangler prints, and the teardown uses that. |
| D1 database            | `ottabase-portfolio-db`                                                       | `env.production`'s `database_name`, which `otta new` renames per app ([`docs/NEW_APP.md`](../../docs/NEW_APP.md), section 2)   |
| KV namespace           | `portfolio-kv`                                                                | The framework's title rule for production, `<worker name>-kv` (`packages/scripts/src/cli/cf-app.ts:136`)                     |
| Rate limiters          | `OBCF_RATE_LIMITER` (10 requests per 60 s) and `OBCF_RATE_LIMITER_UPLOADS` (60 per 60 s), with the `namespace_id`s in the generated `wrangler.jsonc` | `wrangler.jsonc:212-232` and `357-372`. The scaffold replaces the template's ids with ones no other app in `apps/` holds (`packages/cli/src/commands/new.ts:505-538`). |
| Filled config          | `apps/portfolio/wrangler.production.jsonc`, on the coordinator's disk only    | `.gitignore` ignores `wrangler.*.jsonc`                                                                                     |
| Evidence               | `free-plan-test/` in the coordinator's evidence folder                         | [rules](rules.md#evidence)                                                                                                  |

## The token

Kane creates one API token for this account, with an expiry of two days, and these rights and no others:

| Right (account level)        | Used by                                                                 |
| ---------------------------- | ----------------------------------------------------------------------- |
| Workers Scripts: Edit        | step 5 (deploy), step 6 (secrets), the teardown (delete the Worker)     |
| D1: Edit                     | step 2 (create), step 4 (import), the teardown (delete)                 |
| Workers KV Storage: Edit     | step 2 (create), the teardown (delete)                                  |
| Workers Tail: Read           | step 8 (`wrangler tail`)                                                |

No zone right and no billing right. The coordinator keeps the token and the account id only in its shell's environment
(`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) for this run: never in a file, the repository, a log or a message.
The right names are as Cloudflare's token page showed them when this was written; they are checked again when Kane
creates the token.

If a step fails for lack of a right, it stops there and nothing after it runs. The coordinator tells Kane which right
the step needs; Kane adds it or runs that step himself. Nobody else widens the token.

## Secrets

| Secret                   | Generated by                                                                                 | Kept                                                                                     | Why                                                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `AUTH_SECRET`            | The coordinator: `openssl rand -base64 48`, piped straight into `wrangler secret put`        | In the Worker only; never written down. Gone with the Worker at teardown.                | Signs sessions. Production has no fallback (`wrangler.jsonc:319-322`).                                                     |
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
   measured there, and Kane decides what to do.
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
5. **Deploy.** `wrangler deploy $W`. Record the Worker name and address it prints. If Wrangler asks to register a
   `workers.dev` subdomain, stop: that is an account setting, and Kane decides.
6. **Secrets.** `openssl rand -base64 48 | wrangler secret put AUTH_SECRET $W`; the address from step 5 into `AUTH_URL`
   the same way; then `BOOTSTRAP_OWNER_SECRET` from a shell variable. Send the setup token to Kane.
7. **Setup, by Kane.** Kane opens `<address>/__bootstrap__` and enters the setup token in the token field
   (`worker/bootstrap/pages.ts:998`). The page resumes at the first step that still has work
   (`worker/bootstrap/pages.ts:1843-1862`): after step 4 the Database step is already done (more than 5 tables), and so is Roles if the
   import seeded them (5 roles or more). If it opens on Database, stop: the import did not take, and pressing that
   button would run `init` (183 queries in the trial, F10). Otherwise Kane presses the remaining steps: Roles if shown
   (`seed`), Owner, where he types his email and his own password (`worker/bootstrap/pages.ts:1133-1139`; the request carries them,
   `worker/bootstrap/routes.ts:528-552`), and Launch (`finalize`). The coordinator then calls `GET <address>/__bootstrap__/api/status`
   with the `X-Bootstrap-Secret` header, records `state` and `bindings`, and runs
   `wrangler secret delete BOOTSTRAP_OWNER_SECRET $W`.
8. **Sign-in CPU.** The coordinator starts `wrangler tail <worker> --format json`, writing to the evidence folder.
   Twenty sign-ins follow, one every 10 seconds, each with its own address that has no account (`cpu-01@example.invalid`
   to `cpu-20@example.invalid`) and the same wrong password, sent the way the trial did (`trial:tools/auth.sh:8-14`:
   `GET /api/auth/csrf`, then `POST /api/auth/callback/credentials` with `email`, `password` and `csrfToken`):
   - an address without an account still costs one full password hash, the same work as a real sign-in
     (`packages/auth/src/backend-handler.ts:204-209`);
   - 10 seconds apart stays under the sign-in limiter's 10 per 60 seconds per address of origin
     (`worker/routes/auth.ts:996-1017`, `wrangler.jsonc:357-364`), so the limiter is not what is measured;
   - one try per address stays under the cap of 10 tries per address in 15 minutes
     (`packages/auth/src/factors.ts:280-305`), and no real account collects a failed try.

   Then Kane signs in at `<address>/login` three times in his own browser and says whether each worked. He reads the
   Worker's CPU time per request (median and highest) on its Metrics page in the dashboard and reports the figures.
9. **Rate limiter and KV.** After a full minute's pause, twelve sign-ins inside 20 seconds, again each with its own
   address (`limit-01@example.invalid` to `limit-12@example.invalid`). The 11th and 12th should answer 429 with code
   `RATE_LIMITED` (`worker/lib/rate-limiting.ts:177-178`). A 429 with code `TOO_MANY_ATTEMPTS` would be the per-address
   cap instead (`packages/auth/src/backend-handler.ts:270-278`), which one try per address rules out. KV: step 7's status shows
   `bindings.kv` true and `state` READY, a state the framework keeps in KV (`worker/bootstrap/state-resolver.ts:38-66`).
10. **Teardown**, below.

## What is measured, and who decides each outcome

| Result                                                                                                                 | Decided by                                     | What happens                                                                                                                                      |
| ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 passes: step 4 exits 0 and steps 7's calls all succeed                                                               | Recorded by the coordinator                    | Next measure.                                                                                                                                     |
| 2 passes: none of the 20 tail outcomes is `exceededCpu`, every answer is the framework's own refusal, and Kane's 3 sign-ins work | Recorded by the coordinator               | Next measure.                                                                                                                                     |
| 3 passes: the deploy accepted both limiters and KV, the 11th and 12th tries answer `RATE_LIMITED`, the status shows KV  | Recorded by the coordinator                    | All three pass: the site stays on Free (K4), the teardown runs, and 11 is written for Free.                                                       |
| 1 fails at the import or the setup page                                                                                | The coordinator, for a fault in entry 4's file | A fault in `init.sql` goes back to entry 4. If a setup call itself is refused for its query count on the real account, it is Kane's question O6. |
| 2 or 3 fails                                                                                                           | Kane (O6 in [decisions](decisions.md#open-for-kane)) | Workers Paid (USD 5 a month at least, `trial:tools/cloudflare-limits-notes.txt`), or staying on Free with what fails. Nothing that spends money is chosen by anyone else. |
| A step needs a right the token lacks, or the account holds something unexpected                                        | Kane                                           | Stop at that step (see the token).                                                                                                                |

## Teardown

By default everything the test made is removed when it ends (a coordinator's choice, C23 in
[decisions](decisions.md)); Kane may say to keep any of it. In this order, each command and its result recorded:

1. `wrangler delete --name <worker>`: the Worker, its secrets and its limiters.
2. `wrangler d1 delete ottabase-portfolio-db`: the database, with the owner account Kane made in step 7.
3. `wrangler kv namespace delete --namespace-id <kv id>`.
4. `wrangler d1 list` and `wrangler kv namespace list` show neither name; the address from step 5 no longer answers.
5. On the coordinator's disk: `apps/portfolio/wrangler.production.jsonc` and the checkout's build output deleted.
6. Kane revokes the token. A `workers.dev` subdomain registered in step 5, if any, is an account setting: it stays
   unless Kane removes it.

## What is recorded

The commands and their output go to `free-plan-test/` in the coordinator's evidence folder, with the account id, the
token, the `workers.dev` subdomain and Kane's email address removed. The three results, dated, go into
[decisions](decisions.md) through a `docs(plan)` pull request.
