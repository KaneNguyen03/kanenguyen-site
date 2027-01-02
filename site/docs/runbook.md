# The runbook: the new site on kanenguyen.com

For Kane, who runs it himself (K46 in [decisions](decisions.md#kanes-decisions)). Follow it from top to bottom, one step
at a time. It puts the site online without its blog writer; the writer's part comes later ([plan](plan.md), entry 27).

There are two deploys, days apart if you like:

1. Parts 1 to 7 put the site on Cloudflare at a `workers.dev` address. That is public at once, but `kanenguyen.com`
   still shows the old site. You look at the new one there.
2. Part 8 moves `kanenguyen.com`. Nothing before step 8.7 can attach the domain.

One thing may be done out of order: steps 8.1 to 8.4 need nothing of parts 1 to 7. You may do them first, on another
day, since 8.3 can take up to two days. After part 7, part 8 then goes on at 8.5.

**How to read a step.** *See* is what must appear. *If not* is what to do otherwise. *Stop here?* says whether you can
walk away. Each step carries one of three marks:

- **Tried**: run on 29 December 2026 on a local database and a local Worker, with `--local` in place of `--remote`. It
  has not been run on Cloudflare in this form. Where a step has you press a button in a page, a script sent the request
  that button sends; nobody looked at the page.
- **Cloudflare only**: written from the help and the code of Wrangler 4.145.0, the version this repository installs, and
  from the [Free-plan test's records](decisions.md#the-free-plan-tests-records-17-dec-2026). Not run for this page.
- **Dashboard**: a web page of Cloudflare, the registrar or the old hosting. Not seen for this page, so a button may
  have another name.

**Rules that hold on every step**

- A secret goes only into Wrangler's own prompt, `Enter a secret value:`. Never on a command line, in a file, or in
  chat.
- Your ids go into one file, `wrangler.production.jsonc`, which Git ignores. Never put one in `wrangler.jsonc`.
- `--remote` means the real database. Without it, `d1 execute` works on an empty local one and still says success: read
  the line `Executing on remote database` every time.
- Every Wrangler command prints two warnings: `"unsafe" fields are experimental`, and one that asks you to add
  `AUTH_ALLOW_INSECURE_DEV_SECRET` and `R2_PUBLIC_URL`. Ignore both. **Do not add them**: the first is for local work.
- Never press **Create tables and run migrations** on the setup page, or **Migrate** in the admin. The first empties the
  KV; once setup is done, the page no longer offers it. The second is refused on this site, since `MIGRATION_SECRET` is
  not set: leave it unset. Here a change to the database comes as a file ([the migration](database.md#a-migration)). The
  number of queries is no longer the reason: Cloudflare allows 1,000 in one request on Free ([D1
  limits](https://developers.cloudflare.com/d1/platform/limits/)), and each button sends fewer.
- When what you see is not on this page, stop. Up to step 8.3, stopping leaves `kanenguyen.com` as it is.

## 0. Before you start

Tick all of these. The first production deploy waits for every one.

- [ ] Entry 13, the covered project pictures, is merged:
      [pull request 52](https://github.com/KaneNguyen03/kanenguyen-site/pull/52) says **Merged**. (Done.)
- [ ] The first two parts of the home page's new look (K43), entries 28 and 29, are merged: [pull request
      64](https://github.com/KaneNguyen03/kanenguyen-site/pull/64) and [pull request
      68](https://github.com/KaneNguyen03/kanenguyen-site/pull/68) say **Merged**. (Done.) The third, entry 30, is not
      waited for (K61): it comes with a [later deploy](#a-later-deploy).
- [ ] The list of projects (entry
      [31](plan.md#31-featprojects-moon-rabbit-tea-garden-leaves-the-site-contact-sheet-joins-the-projects-page)) is
      merged: [pull request 70](https://github.com/KaneNguyen03/kanenguyen-site/pull/70) says **Merged**. (Done.)
- [ ] The tower's fault is closed on `main`: entry
      [28](plan.md#28-feathome-archivo-the-new-colours-the-bar-and-the-first-screen-with-its-tower) of the plan, under
      "As merged", says that it is closed, and by which pull request. While it says "One fault is open on `main`", wait.
- [ ] The CV's new file is on `main`: [the file there](https://github.com/KaneNguyen03/kanenguyen-site/blob/main/apps/portfolio/src/kane/assets/Kane_Nguyen_CV.pdf)
      shows Poke Life v2, and no Moon Rabbit Tea Garden. (Done.)
- [ ] The dependency audit was sorted on 29 December 2026, and run again on 1 January 2027. (Done.) You run it once more
      in step 1.5, on the commit you deploy.
- [ ] `public.committedAt` in [`.ottabase-upstream.json`](https://github.com/KaneNguyen03/kanenguyen-site/blob/main/.ottabase-upstream.json)
      is at most a month old. It says 22 December 2026 today. If it is older, an [update](update.md) lands first.
- [ ] The checks `portfolio` and `ledger` passed on the pull request merged last. The newest merge in [the commits of
      `main`](https://github.com/KaneNguyen03/kanenguyen-site/commits/main) names it by its number. On its page, the
      line that says it was merged also says that the checks passed; **View details** beside it lists the two.
- [ ] You have Git and `openssl`, and you use your own terminal, not a script or an agent's: some commands ask you a
      question only in a real terminal, and answer it themselves elsewhere. Node 24 and pnpm 10.27.0 come in step 1.2.
- [ ] You can sign in to Cloudflare, to the registrar of `kanenguyen.com`, to wherever its DNS is served today, and to
      the old hosting.
- [ ] You have a password manager, and a private folder outside the repository, called the run folder here. Write in it
      what a step tells you to write down.

## 1. Get the code and build it

Nothing in this part leaves your machine. You can stop anywhere, and undo it all by deleting the folder, and the tools'
folder if you made one in 1.2.

### 1.1 Make a clean checkout (Tried, but for the `git clone`)

In a folder of your choice, not inside another copy of the repository, and never in a worktree:

```sh
git clone https://github.com/KaneNguyen03/kanenguyen-site.git kanenguyen-deploy
cd kanenguyen-deploy
git status --porcelain
git log -1 --format='%H %s'
```

- *See:* `git status` prints nothing; the last line is the newest merge on `main`. Write that commit down.
- *If not:* delete the folder and clone again.

### 1.2 Check the tools (the check Tried; the lines for a Mac not tried)

```sh
node --version
pnpm --version
```

- *See:* `v24.` and something; `10.27.0`.
- *If not:* on a Mac with Apple silicon, use the lines below. On another machine, install those versions first.

These lines put both tools in a folder of their own, and leave any Node you have as it is. (Not tried: nobody has run
them on a Mac. The long number is the sum that [nodejs.org publishes](https://nodejs.org/dist/v24.24.0/SHASUMS256.txt)
for this file.) Give them one at a time:

```sh
mkdir -p ~/kanenguyen-tools && cd ~/kanenguyen-tools
curl -fsSLO https://nodejs.org/dist/v24.24.0/node-v24.24.0-darwin-arm64.tar.gz
echo "a729e07b7a04780eaf657544ab0a6d6c25a64a06f835cbc4caf50d9fe4126e14  node-v24.24.0-darwin-arm64.tar.gz" | shasum -a 256 -c -
tar -xzf node-v24.24.0-darwin-arm64.tar.gz
export PATH="$HOME/kanenguyen-tools/node-v24.24.0-darwin-arm64/bin:$HOME/kanenguyen-tools/pnpm/bin:$PATH"
npm install -g --prefix "$HOME/kanenguyen-tools/pnpm" pnpm@10.27.0
```

- *See:* the third line prints `node-v24.24.0-darwin-arm64.tar.gz: OK`. The second line is silent while it downloads
  53 MB; the fourth and fifth print nothing. After the last, type `cd -` to go back to the folder of 1.1, and do the
  check at the top of this step again.
- *If not:* if the third line does not say `OK`, do not go on: delete the file and download it again. If it fails twice,
  stop.
- **Give the `export PATH` line again in each new terminal**, on a later day and in part 8 too. Without it the terminal
  finds the Node you had before, or no pnpm.
- *Undo:* delete the folder `kanenguyen-tools` in your home folder.

### 1.3 Quiet the tools for this terminal (Tried)

```sh
export TURBO_TELEMETRY_DISABLED=1 WRANGLER_SEND_METRICS=false
```

- *See:* nothing. Do it again in each new terminal.

### 1.4 Install (Tried)

```sh
HUSKY=0 pnpm install --frozen-lockfile
```

- *See:* `Done in` and a time. A warning about ignored build scripts of `rclone.js` is expected.
- *If not:* do not drop `--frozen-lockfile`. Try once more, then stop.

### 1.5 Run the audit again (not tried: it needs the npm registry)

```sh
pnpm audit --prod
```

- *See:* counts to compare with these, of 1 January 2027: 147 advisories, 13 low, 72 moderate, 56 high, 6 critical. It
  ends with an error status; that is how it reports. Write the counts down. Four of the high ones are new since
  29 December 2026, all in `ws` 8.13.0, which comes in with `@cloudflare/puppeteer`: GHSA-rx28-c24h-x234,
  GHSA-w7p6-25gg-jppr, GHSA-25qv-j4h4-x525 and GHSA-8862-65x6-997w. They are sorted: the site does not ship
  the code they are about.
- *If not:* a high or critical advisory that was not there then is sorted before you deploy: does the site ship that
  code or not? Ask the coordinator, and stop here until it is answered. The four came within two days, so more can have
  come since. The [plan](plan.md), entry 11, holds the old sorting.

### 1.6 Build (A and B Tried, with made-up values and `--concurrency=1`; C Tried on a real build)

**A.** Give the contact form its three values. The build puts them into the contact page, so they must be there before
it runs, **in every checkout you deploy from**. Take them from your EmailJS account, or from the build settings of the
old hosting, which hold the same three. (The old site's own repository also has a `.env` with the form's EmailJS names:
[F36](trial-findings.md).) In your editor, make the file `apps/portfolio/.env.local` with these three names, each on a
line of its own, followed by `=` and its value, with no quotes and no spaces:

```
VITE_SERVICE_ID
VITE_TEMPLATE_ID
VITE_PUBLIC_KEY
```

Git ignores this file. Keep a copy in the run folder. The three are not secrets: they end up in the page's code, where
any visitor can read them. They still do not belong in the repository ([plan](plan.md), entry 7b).

**B.** Build:

```sh
pnpm build:pkg
pnpm otta build portfolio
```

- *See:* each ends without an error, and `ls apps/portfolio/dist/index.html` finds the file. The first can take minutes.
- *If not:* if the machine ran out of memory, run `pnpm build:pkg --concurrency=1`, then the second line.

**C.** Check that the three are in what you are about to deploy. This prints their names, never their values. (Tried on
a real build with made-up values. No message was ever sent.)

```sh
for n in VITE_SERVICE_ID VITE_TEMPLATE_ID VITE_PUBLIC_KEY; do v=$(sed -n "s/^$n=//p" apps/portfolio/.env.local); if [ -n "$v" ] && grep -rqF -- "$v" apps/portfolio/dist; then echo "$n is in the build"; else echo "$n is MISSING"; fi; done
```

- *See:* three lines that end with `is in the build`.
- *If not:* `is MISSING`: the name is mistyped, its value is empty or in quotes, or the file was changed after the
  build. C also says it for a file with Windows line ends, or for a value with a space after it, though the build takes
  such a value. Fix the file, then run `pnpm otta build portfolio` and C again.
- *If you skip A:* the site works, but its contact form no longer sends. A visitor who presses **Send Message** gets
  their own mail program with the message filled in, and the page says `Email client opened!`. You get the message only
  if they send it from there; someone with no mail program on that device cannot.

Set no other build variable. The site's own address is fixed in `apps/portfolio/vite.config.ts:78`. The framework's
logging also looks for `VITE_APP_VERSION`, `VITE_LOG_ENDPOINT` and `VITE_SENTRY_DSN`; leave them unset.

### 1.7 Go to the app's folder (Tried)

```sh
cd apps/portfolio
pnpm exec wrangler --version
```

- *See:* `4.145.0`, unless an update moved it. **Every command from here on runs in this folder.**

## 2. Make the database and the KV

Nothing is public yet. You can stop after any step.

### 2.1 Sign in to Cloudflare (Cloudflare only)

```sh
pnpm exec wrangler login
pnpm exec wrangler whoami
```

- *See:* a browser page asks you to allow Wrangler; then `Successfully logged in.`, your email and your account.
- *If not:* on the wrong account, run `pnpm exec wrangler logout` and start again. If a later command asks which account
  to use, pick the same one each time.
- *Undo:* `pnpm exec wrangler logout`. Wrangler keeps this sign-in outside the repository; log out when you are done for
  the day.

### 2.2 Check that the names are free (Cloudflare only)

```sh
pnpm exec wrangler d1 list
pnpm exec wrangler kv namespace list
```

- *See:* no `ottabase-portfolio-db` and no `portfolio-kv`. In the dashboard, under Workers, there is no
  `portfolio-production`, and the plan is Free (K15).
- *If not:* if only the database is there, because you stopped after 2.3, go on at 2.4 with its id, which `d1 list`
  shows. If both are there, because you stopped after 2.4, and you have no `wrangler.production.jsonc` yet, go on at 2.5
  with the two ids. If both are left from an earlier try of this page, go to [Start again](#start-again-from-empty). If
  you do not know what they are, stop.

### 2.3 Create the database (Cloudflare only)

```sh
pnpm exec wrangler d1 create ottabase-portfolio-db --update-config=false
```

- *See:* `Successfully created DB 'ottabase-portfolio-db'` and a snippet with `database_id`. Write that id down.
- *If not:* if it asks `Would you like Wrangler to add it on your behalf?`, answer **no**: yes would write your id into
  the public `wrangler.jsonc`.
- *Undo:* the command in [Start again](#start-again-from-empty), item 1, once the id is in the file of 2.5. It deletes
  everything in the database, for good.

### 2.4 Create the KV (Cloudflare only)

```sh
pnpm exec wrangler kv namespace create portfolio-kv --update-config=false
```

- *See:* `Success!` and a snippet with `id`. Write that id down.
- *If not:* as in 2.3.
- *Undo:* `pnpm exec wrangler kv namespace delete --namespace-id`, then a space and the id from this step.

### 2.5 Fill your private copy of the configuration (Tried)

```sh
cp wrangler.jsonc wrangler.production.jsonc
```

Open `wrangler.production.jsonc` in your editor and change three things:

1. Under `"env"`, `"production"`: the text `OTTABASE_PORTFOLIO_D1_DATABASE_ID` becomes the database id of 2.3.
2. In the same block: the text `OTTABASE_PORTFOLIO_KV_NAMESPACE_ID` becomes the KV id of 2.4.
3. Under the line `"name": "portfolio",` near the top, add this line. It keeps the `workers.dev` address working after
   the domain moves, which Wrangler would otherwise turn off:

   ```jsonc
   "workers_dev": true,
   ```

Leave every other line, `CLOUDFLARE_ACCOUNT_ID` included: only a statistics page this site does not use reads it. Add no
`routes` line. Then:

```sh
grep -nE '^ *"(workers_dev|routes?|database_id|id)"' wrangler.production.jsonc
git status --porcelain .
```

- *See:* `workers_dev` once, no `routes`, your two ids once each among lines that still hold placeholders with `YOUR`,
  `STAGING` or `PREVIEW` in them; and nothing from `git status`. Keep the dot at its end: without it, it also lists ten
  files in `packages/scripts/bin` that the install marked as executable, which is harmless.
- *If not:* if `git status` names `wrangler.jsonc`, you edited the wrong file: `git checkout -- wrangler.jsonc`, and
  start this step again.
- *Stop here?* Yes. Keep this file for every later deploy, with a copy in the run folder.

### 2.6 Rehearse the deploy (Tried)

```sh
pnpm exec wrangler deploy --env production --config wrangler.production.jsonc --dry-run
```

- *See:* your database's name and your KV id beside `env.OBCF_D1` and `env.OBCF_KV`; also `OBCF_ASSETS`, `OBCF_VERSION`,
  `OBCF_RATE_LIMITER` and `OBCF_RATE_LIMITER_UPLOADS`; last, `--dry-run: exiting now.` Many warnings of `Ignoring this
  import` come before it; they are harmless.
- *If not:* fix 2.5. Nothing was sent.

## 3. Put the schema in the database

### 3.1 Check that the database is empty (Tried)

```sh
pnpm exec wrangler d1 execute ottabase-portfolio-db --remote --env production --config wrangler.production.jsonc --command "SELECT count(*) AS tables FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%'"
```

- *See:* `Executing on remote database`, and `tables` is 0.
- *If not:* 34 means step 3.2 is already done: go to part 4. Any other number: [Start again](#start-again-from-empty).

### 3.2 Import the schema (Tried)

```sh
pnpm exec wrangler d1 execute ottabase-portfolio-db --remote --env production --config wrangler.production.jsonc --file db/init.sql
```

- *See:* it asks `Ok to proceed?`; answer yes. Then `Executed 164 queries` (a local run says `164 commands executed
  successfully`). Repeat 3.1: `tables` is now 34.
- *If not:* Wrangler says a failed import leaves the database as it was, and so it did locally. Repeat 3.1. At 0, try
  this step once more. An error `table _ottabase_meta already exists` means it was already in.
- *Undo:* [Start again](#start-again-from-empty).
- *Stop here?* Yes.

## 4. The first deploy

**From step 4.1 the site is public** at its `workers.dev` address. `kanenguyen.com` is not touched: the command names no
domain, and neither does your file. Do parts 4 and 5 in one sitting if you can. If you must stop, you can do it after
any step: nobody can run the setup without your token, and you go on where you left off.

### 4.1 Deploy (Cloudflare only)

```sh
pnpm exec wrangler deploy --env production --config wrangler.production.jsonc --tag "$(git rev-parse --short HEAD)"
```

- *See:* `Uploaded portfolio-production`, `Deployed portfolio-production triggers`, one address that ends in
  `.workers.dev`, and `Current Version ID`. Write the address and the version down. **No line names `kanenguyen.com`.**
- *If not:* if it asks to register a `workers.dev` subdomain, the name you pick is seen by the public and belongs to the
  whole account; the account had one on 17 December 2026, so check first that you are on the right account. On any error
  before `Uploaded`, nothing is public.
- *Undo:* `pnpm exec wrangler delete portfolio-production`. It asks first. The database and the KV stay.
- *Stop here?* Yes. The home page and the other fixed pages show; the blog and sign-in wait for part 5, and the setup
  page answers `This page needs a setup token` to everyone.

### 4.2 Set `AUTH_SECRET` (Cloudflare only)

It signs the sign-in cookies. Nobody ever needs to read it, so it goes from the generator straight into Wrangler, and is
neither shown nor typed:

```sh
openssl rand -base64 48 | pnpm exec wrangler secret put AUTH_SECRET --env production --config wrangler.production.jsonc
```

- *See:* `Creating the secret for the Worker "portfolio-production"`, then `Success! Uploaded secret AUTH_SECRET`.
- *If not:* if it names another Worker, stop: the two flags are missing.
- *Undo:* run it again; a new value signs everyone out, and ends any two-factor sign-in you have set up.

### 4.3 Set `AUTH_URL` (Cloudflare only)

```sh
pnpm exec wrangler secret put AUTH_URL --env production --config wrangler.production.jsonc
```

At the prompt, paste the address of 4.1, with `https://` and with no `/` at the end.

- *See:* `Success! Uploaded secret AUTH_URL`.
- *Undo:* run it again with the right value.

### 4.4 Set the setup token (Cloudflare only)

In your password manager, generate a password of 40 characters, **letters and digits only**: a `+` or a `/` breaks step
5.1. Then:

```sh
pnpm exec wrangler secret put BOOTSTRAP_OWNER_SECRET --env production --config wrangler.production.jsonc
```

Paste it at the prompt.

- *See:* `Success! Uploaded secret BOOTSTRAP_OWNER_SECRET`.
- *If you lose it:* make another and run this again.

### 4.5 Check the three (Cloudflare only)

```sh
pnpm exec wrangler secret list --env production --config wrangler.production.jsonc
```

- *See:* exactly `AUTH_SECRET`, `AUTH_URL` and `BOOTSTRAP_OWNER_SECRET`. It shows names, never values.
- *If not:* one is missing: set it. One is extra: `secret delete`, its name, and the same two flags.

Set no other secret. The [table of settings](#the-settings-and-who-reads-them) says which must stay unset, and why.

## 5. First setup

### 5.1 Open the setup page (Tried)

In a private browser window, open the address of 4.1 followed by `/__bootstrap__?secret=` and your setup token.

- *See:* `Set up Ottabase`, already on the step **Roles**.
- *If not:*

  - `This page needs a setup token`: the token in the address is not the one of 4.4. Wait a minute, try again, then set
    a new one. More than ten wrong tries a minute are refused.
  - It opens on **Database**, with the button **Create tables and run migrations**: do not press it. The Worker does not
    see the schema. Compare the database id in your file with 2.3.
  - `This platform is already set up`, though you never did this: the KV is from an earlier try. [Start
    again](#start-again-from-empty).

### 5.2 Roles (Tried)

Press **Seed roles and permissions**, then **Next: Owner**.

- *See:* `Roles and permissions ready.`, and **Next: Owner** can be pressed.
- *If not:* press it again; repeating it is safe.
- *Undo:* [Start again](#start-again-from-empty).

### 5.3 Owner (Tried)

Type your name, your email and a new password from your password manager. Use at least 8 characters with a small letter,
a capital, a digit and a `!`. This page counts only some symbols: `!`, `?`, `@`, `#`, `$`, `%`, `&`, `*`, a dot, a comma
and a few more, but not `-`, `_` or `+`, which password managers like. It does not ask for the small letter and the
digit, but the page that changes a password later does. **Check the email twice**: no mail can correct it. Press
**Create owner account**, then **Next: Launch**.

- *See:* the account is created.
- *If not:* `An account already exists` means it worked the first time: reload the page. After any other error, press it
  once more: a failed try removes what it made.
- *Undo:* [Start again](#start-again-from-empty).

### 5.4 Launch (Tried)

- *See:* every line passes but the one on email: `No email provider, so magic links and password resets are
  unavailable`. That is intended (C35). Press **Launch platform**. The page then says it is running.
- *If not:* a cross names the step to go back to.
- *Undo:* [Start again](#start-again-from-empty).

### 5.5 Remove the setup token (Cloudflare only; the locked page Tried)

```sh
pnpm exec wrangler secret delete BOOTSTRAP_OWNER_SECRET --env production --config wrangler.production.jsonc
```

- *See:* it asks; answer yes. Then `Success! Deleted secret BOOTSTRAP_OWNER_SECRET`. Reload the setup page: `This page
  needs a setup token`. Close the private window and delete the token from your password manager.
- *If not:* do not go on while the page still opens.
- *Undo:* none is needed. A new token, by 4.4, opens the page again.

### 5.6 Sign in (Tried)

In your normal browser, open the address followed by `/login`. Sign in, then open `/admin`.

- *See:* the admin, and **Platform** in the menu at the top. The blog list is empty.
- *If not:* `Invalid email or password`: you may have mistyped the email in 5.3. See it with the command in [step A of
  the forgotten password](#a-forgotten-password). If that is wrong, start again. An `Error 1102` page is Cloudflare's
  CPU limit: tell the coordinator (C25).
- *Stop here?* Yes.

## 6. Import the five posts

### 6.1 Import (Tried)

Once, into the fresh database:

```sh
pnpm exec wrangler d1 execute ottabase-portfolio-db --remote --env production --config wrangler.production.jsonc --file db/generated/posts.sql
```

- *See:* it asks `Ok to proceed?`; answer yes. Then `Executed 31 queries`.
- *If not:* `UNIQUE constraint failed` means the posts are already in. The database is as it was.

### 6.2 Count (Tried)

```sh
pnpm exec wrangler d1 execute ottabase-portfolio-db --remote --env production --config wrangler.production.jsonc --command "SELECT (SELECT count(*) FROM posts) AS posts, (SELECT count(*) FROM post_translations) AS translations, (SELECT count(*) FROM post_tags) AS tags, (SELECT count(*) FROM post_tag_links) AS links"
```

- *See:* 5 posts, 5 translations, 7 tags, 12 links. `/blog` and `/vi/blog` show five posts each.
- *Undo:* [Take the five posts out](#take-the-five-posts-out).
- *Stop here?* Yes.

## 7. Look at the new site

`kanenguyen.com` still shows the old site. Take your time: days, if you want.

### 7.1 Walk through it (Cloudflare only)

Open every page, from the links at the foot of the home page, in both languages and both themes, on the computer and on
your phone.

- *See:* the site you want people to see. Until entry 30 is in, the production record between the first screen and the
  projects, and everything below the projects, are in the old type and colours: that is expected (K61). The other
  pages keep their present look.
- *If not:* do not go on to 8.5. A fix is a pull request, then a [later deploy](#a-later-deploy).

The pages' own hidden addresses, the sitemap and the feeds already say `https://kanenguyen.com`, though that name still
serves the old site. That is intended.

### 7.2 Make the first run of live checks

Do [the live checks](#the-live-checks) at the `workers.dev` address. None of them alone stops you from going on.

### 7.3 Write down the good version (Cloudflare only)

```sh
pnpm exec wrangler deployments status --env production --config wrangler.production.jsonc
```

- *See:* one version at 100%. Its id is not the one of 4.1, because each change of a secret makes a version. Write it
  down as the good version, with the commit of 1.1: a rollback needs both.

## 8. Move kanenguyen.com

The order here keeps a quick way back. First Cloudflare takes over the domain's DNS while it still points at the **old**
site. Only then does one command switch the site. You can stop after any step but 8.7, which 8.8 checks at once; after
8.2 only for less than 28 days.

Steps 8.1 to 8.4 need nothing of parts 1 to 7, and may be done first, on another day. From section 0 they need only the
sign-ins and the run folder. If you have done them already, go on at 8.5.

### 8.1 Write down how the domain works today (not tried: no network)

```sh
dig +noall +answer kanenguyen.com NS
dig +noall +answer kanenguyen.com A
dig +noall +answer kanenguyen.com AAAA
dig +noall +answer www.kanenguyen.com A
dig +noall +answer www.kanenguyen.com CNAME
dig +noall +answer kanenguyen.com MX
dig +noall +answer kanenguyen.com TXT
dig +noall +answer kanenguyen.com CAA
dig +noall +answer kanenguyen.com DS
```

Save the output in the run folder, with the full list of records from the page where the DNS is managed today: `dig`
cannot list names it is not asked for. Note whether `www` exists, and which of the two names forwards to the other.

- *Stop here?* Yes. Nothing has changed.

### 8.2 Add the domain to Cloudflare (Dashboard)

Add `kanenguyen.com` to the account of 2.1, or, if you do this step first, to the one you will sign in to there, on the
Free plan. Cloudflare reads the present records and shows a list. Compare it line by line with 8.1. Add what is missing, **mail (`MX`) and `TXT` records above all**. Then set **every**
`A`, `AAAA` and `CNAME` record to **DNS only** (a grey cloud), the mail ones too. Cloudflare turns its proxy on for a
new domain by itself ([proxy status](https://developers.cloudflare.com/dns/proxy-status/)), and mail does not pass that
proxy: the name an `MX` record points to must be DNS only ([email
issues](https://developers.cloudflare.com/dns/troubleshooting/email-issues/)). Its advice for a new domain is the same,
for all records ([minimize downtime](https://developers.cloudflare.com/fundamentals/performance/minimize-downtime/)).

- *See:* the same records as today, no orange cloud, and two name servers that Cloudflare gives you. Write the two down.
- *If not:* fix the list before 8.3. A record missing here stops working after 8.3.
- *Undo:* remove the domain from Cloudflare.
- *Stop here?* Yes, for less than 28 days: the world still asks the old name servers. On the Free plan Cloudflare
  deletes a domain that is not active within 28 days, and 7 days later its name servers stop answering for it ([domain
  status](https://developers.cloudflare.com/dns/zone-setups/reference/domain-status/)).

### 8.3 Change the name servers (Dashboard, at the registrar)

1. Check that Cloudflare still lists the domain and shows the same two name servers you wrote down. If not, do 8.2
   again: a domain added again gets two other names, and the two from before no longer answer for it.
2. Look for DNSSEC. If `DS` printed a line in 8.1, turn DNSSEC **off** first, then wait until `dig +noall +answer
   kanenguyen.com DS` prints nothing, and a day more. **With DNSSEC on, the next line makes the domain, site and mail,
   vanish for many visitors.**
3. Replace the old name servers with Cloudflare's two. Leave the old DNS zone where it is: do not delete it.

- *See:* after minutes or hours, up to two days, Cloudflare shows the domain as active, and `dig +noall +answer
  kanenguyen.com NS` prints Cloudflare's two. **`kanenguyen.com` still shows the old site**, and mail to the domain, if
  it has any, still arrives.
- *If not:* if the old site or the mail fails, compare the records with 8.1, check that each cloud is grey, and fix them
  in Cloudflare. If you cannot, undo.
- *Undo:* put the old name servers back at the registrar. It takes as long as the change did, and works while the old
  zone and the old hosting exist. Cloudflare deletes a domain that has moved away after 7 days, so to try again later,
  begin at 8.2.
- *Stop here?* Yes, for as long as you like, once the old site shows and the domain is active.

### 8.4 Check the certificate (Dashboard)

In Cloudflare, under the domain's SSL/TLS, Edge Certificates.

- *See:* a certificate for `kanenguyen.com`, active.
- *If not:* wait; do not go on to 8.5 without it.

### 8.5 Check that nothing moved since part 7 (Tried)

In a new terminal, first give the `export PATH` line of 1.2, if you used it, and the line of 1.3. Then go to the app's
folder: `cd`, a space, and the path of `kanenguyen-deploy/apps/portfolio` where you made it in 1.1. If you logged out of
Cloudflare since, sign in again as in 2.1: 8.7 needs it.

```sh
git status --porcelain .
git log -1 --format='%H %s'
pnpm exec wrangler deploy --env production --config wrangler.production.jsonc --dry-run
```

- *See:* nothing from `git status`, the commit you looked at in part 7, and the bindings of 2.6.
- *If not:* if this is a new checkout, do parts 1 and 2.5 again there, the three values of 1.6 A included. If it is
  another commit, look at it on the `workers.dev` address first, by a [later deploy](#a-later-deploy).

### 8.6 Choose the names

Without `www` in 8.1, use the command of 8.7 as it is. With `www`, add `--domain www.kanenguyen.com` at its end, after a
space, so that `www` does not stay on the old hosting and die with it. Both names then show the site, and its pages name
`kanenguyen.com` as their address. Always give both in one command: Wrangler sends the names it is given as the whole
list.

### 8.7 Switch (Cloudflare only)

**This makes the new site public on your name.** It replaces the domain's record at Cloudflare; the values of 8.1 are
the way back. Whether it can replace a `CNAME` is not known until you run it: Cloudflare's documentation says a name
with a `CNAME` is refused ([custom
domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)), while the tool offers to
replace any record in conflict. `www` is often a `CNAME`; Cloudflare's DNS list shows it.

```sh
pnpm exec wrangler deploy --env production --config wrangler.production.jsonc --tag "$(git rev-parse --short HEAD)" --domain kanenguyen.com
```

- *See:* `You already have DNS records that conflict for these Custom Domains`, naming only the names you gave. Answer
  yes. Then the `workers.dev` address and `kanenguyen.com (custom domain)`.
- *If not:*

  - The question names anything else: answer no, and stop. The old site still shows.
  - `Trigger configuration for "portfolio-production" was only partially updated:` The code is deployed, and a name did
    not move. The reason stands below it. (Both texts are from the tool's code.)
    - `Publishing to Custom Domain "kanenguyen.com" was skipped`, or with two names `Publishing to 2 Custom Domains was
      skipped`: the question was answered no. Run the command again.
    - Any other reason, for a name that has a `CNAME`: this is the refusal, in Cloudflare's own words, which are not
      known here. The old site still shows. If the reason does not speak of a DNS record, run the command again first.
      If the second try fails again for a reason that does not speak of a DNS record, stop: the old site still shows.
      Only for a reason that names a DNS record in conflict: in Cloudflare's DNS list, delete the `CNAME` of that name
      only, and at once run the whole command again. **That name serves nothing from the delete until the command has
      worked.** If it fails again, put the `CNAME` back as DNS only, and stop.
  - It says the Worker was last updated `via the script API` and asks to continue: that is your own change of a secret.
    Answer yes. If it shows differences from the dashboard instead, read them, and answer no if you did not make them.

- *Undo:* [Give the domain back to the old site](#give-the-domain-back-to-the-old-site).

### 8.8 Look at it (Cloudflare only)

Open `https://kanenguyen.com` in a private window, and on your phone without Wi-Fi.

- *See:* the new site, with a valid certificate. A few minutes' wait is normal.
- *If not:* after 30 minutes without it, undo.

**Write down the date and the time: the 14 days start here.**

### 8.9 Tell the site its new address (Cloudflare only; sign-in with this value Tried)

```sh
pnpm exec wrangler secret put AUTH_URL --env production --config wrangler.production.jsonc
```

At the prompt, type `https://kanenguyen.com`, with no `/` at the end.

- *See:* `Success! Uploaded secret AUTH_URL`. Sign in at `https://kanenguyen.com/login`: a sign-in at the other address
  does not count here. Add a passkey only after this step, since a passkey belongs to one address.
- *Undo:* run it again with the old address. Sign-in with the password works either way.

### 8.10 Finish

1. Do [the live checks](#the-live-checks) again at `https://kanenguyen.com`.
2. Repeat 7.3 and write down the new good version.
3. `pnpm exec wrangler logout`.

## 9. The old hosting

Keep it for 14 days after the new site serves (K47). After a rollback, the 14 days count again from the moment the new
site serves again. Until then, change nothing there.

On day 14, before you turn it off, check:

- [ ] The new site has served for 14 days in a row, with no rollback.
- [ ] In Cloudflare's DNS list, no record points at the old hosting. `www` is the usual one left over.
- [ ] Nothing else you use runs in that project on the old hosting.
- [ ] The old site's code is in its own GitHub repository.

Then turn it off there. That is your act on that host, and this page does not script it. **It cannot be undone from
here:** after it, "Give the domain back to the old site" and the old name servers lead nowhere. What is left is an
earlier version of the new site.

## Rollback

| What went wrong                                  | Go to                                                                               |
| ------------------------------------------------ | ----------------------------------------------------------------------------------- |
| Setup failed half way, before step 8.7           | [Start again](#start-again-from-empty)                                              |
| The posts are wrong                              | [Take the five posts out](#take-the-five-posts-out)                                 |
| A later deploy broke the site                    | [Go back to the previous version](#go-back-to-the-previous-version)                 |
| The new site is broken on `kanenguyen.com`       | [Give the domain back to the old site](#give-the-domain-back-to-the-old-site)       |
| DNS or mail broke after 8.3                      | The undo of 8.3: the old name servers                                               |
| A later change to the database went wrong        | [Put the database back](#put-the-database-back)                                     |

### Start again from empty

Only before step 8.7, while the database holds nothing you want to keep. **It deletes the database for good.** (The
commands Cloudflare only; the result Tried.)

1. Delete the database. The two flags make Wrangler read the id in your file; without them it would look for a
   placeholder and fail.

   ```sh
   pnpm exec wrangler d1 delete ottabase-portfolio-db --env production --config wrangler.production.jsonc
   ```

   *See:* `About to delete remote database` with your id, and a question: yes.
2. Delete the KV too, with the undo of 2.4. An old KV beside a new database makes the setup page say `This platform is
   already set up`, and there is then no way through it.
3. Go to 2.3. Put the **new** ids in your file. Then replace the copy of `wrangler.production.jsonc` in the run folder
   with this one: the old copy would bring the old ids back at the next deploy. In part 4, deploy again. In a new
   checkout, do part 1 first, with the three values of 1.6 A. Secrets you had set are still there, so 4.5 shows what is
   missing; after 5.5 that is the setup token of 4.4. The deploy can ask the question about `via the script API` of 8.7:
   answer it as there.

### Take the five posts out

(Tried: the posts were gone, the account stayed, and 6.1 worked again.) It removes the five posts, any edit you made to
their text, and their seven tags, from your own posts as well. It also removes the blog's language settings: until 6.1
makes them again, the Vietnamese feed and the sitemap leave out the translations of your other posts. A category you
gave one of the five stays linked to it, and is back on the post after 6.1.

```sh
pnpm exec wrangler d1 execute ottabase-portfolio-db --remote --env production --config wrangler.production.jsonc --command "DELETE FROM post_tag_links WHERE post_id LIKE 'kane-post-%' OR tag_id LIKE 'kane-tag-%'; DELETE FROM post_translations WHERE post_id LIKE 'kane-post-%'; DELETE FROM posts WHERE id LIKE 'kane-post-%'; DELETE FROM post_tags WHERE id LIKE 'kane-tag-%'; DELETE FROM ottablog_settings WHERE id = 'kane-blog-settings';"
```

- *See:* 6.2 counts none of them. To put them back: 6.1.

### Go back to the previous version

(Cloudflare only.) For a deploy after the first. The first has nothing before it: there, give the domain back, or before
step 8.7 use the undo of 4.1.

1. Take the good version you wrote down last: in a later deploy, in 8.10, or before step 8.7 in 7.3. Do not simply take
   the one before: a change of a secret also makes a version. All of these were written down after 5.5, so no secret
   needs a change afterwards. One of 7.3 still holds the `workers.dev` address in `AUTH_URL`: leave it, since sign-in
   with the password works all the same.

   ```sh
   pnpm exec wrangler versions list --env production --config wrangler.production.jsonc
   ```

2. Look inside it before you use it. Type this, then a space and the version's id:

   ```sh
   pnpm exec wrangler versions view --env production --config wrangler.production.jsonc
   ```

   *See:* under `Secrets:`, `AUTH_SECRET` and `AUTH_URL` only. If `BOOTSTRAP_OWNER_SECRET` is there, take an earlier or
   later one without it: with it the setup page opens again for whoever has the token.
3. Type this, then a space and the same id:

   ```sh
   pnpm exec wrangler rollback --env production --config wrangler.production.jsonc
   ```

   *See:* it asks for a message, shows the version, and asks if you are sure: yes. If it lists secrets that changed
   since, that is the address of 8.9: yes. Last, `has been deployed to 100% of traffic`.

**Change no secret after a rollback.** Wrangler refuses it while the newest version is not the one deployed: `secret
put` says `Secret edit failed`, and `secret delete` fails too. If you must change one, make the good code the newest
version first, and only then change the secret:

1. Do part 1 in a fresh checkout, with `git checkout` and the good version's commit right after 1.1. Copy your
   `.env.local` in before 1.6 (without it the contact form stops sending), and your `wrangler.production.jsonc` after
   it.
2. Do 2.6, then the command of 4.1. A deploy keeps the secrets.
3. Do 4.5, then 5.5 or 8.9, whichever you need. Write down the new good version (7.3).

The refusal, and that these three steps lift it, were read in the tool's code and help. Nobody has run them.

It changes neither the domain nor the database. If the deploy you leave had changed the database, put the database back
in the same sitting. And never deploy a build from before entry 8c while the posts are in: three posts would lose their
diagram and its text. Take the posts out first.

### Give the domain back to the old site

(Dashboard.) Only while the old hosting exists. `kanenguyen.com` serves nothing between 1 and 2, so have the values of
8.1 on screen.

1. In Cloudflare: Workers, `portfolio-production`, Settings, Domains & Routes. Remove `kanenguyen.com`, and `www` if you
   attached it. No Wrangler command does this: a deploy without `--domain` leaves the domain attached.
2. At once, in the domain's DNS list: add the old `A`, `AAAA` or `CNAME` records of 8.1, as **DNS only**.

- *See:* the old site on `kanenguyen.com`, usually within minutes. A resolver that asked between 1 and 2 may go on
  answering for a while that there is nothing. The new one still shows at its `workers.dev` address. To try again: 8.7.
  The 14 days then start again. If Cloudflare's DNS itself is the problem, use the undo of 8.3 instead.

### Put the database back

Before you change the database by hand or with an update, save it:

```sh
pnpm exec wrangler d1 export ottabase-portfolio-db --remote --env production --config wrangler.production.jsonc --output ../../../ottabase-backup.sql
```

(Tried.) The file lands beside the `kanenguyen-deploy` folder, outside the repository. **It holds your email and your
password's hash**: move it to the run folder, and delete it when you no longer need it.

To go back, use Cloudflare's own Time Travel. (Cloudflare only.) First see what it offers for a moment before the
change; type the time in place of the dots, as in the tool's own example `2023-07-13T08:46:42.228Z`, which is UTC:

```sh
pnpm exec wrangler d1 time-travel info ottabase-portfolio-db --env production --config wrangler.production.jsonc --timestamp "..."
```

- *See:* a bookmark. Then the same line with `restore` in place of `info`. It says it overwrites all data, and asks:
  `y`. Everything written since that moment is lost, posts and a changed password included. It prints a bookmark that
  undoes it: write that down. On the Free plan it reaches back 7 days ([Time
  Travel](https://developers.cloudflare.com/d1/reference/time-travel/)); the tool's own help says 30, which is the Paid
  plan's.
- *If not:* past 7 days, or if it fails, use the file you saved, as follows.

The saved file goes into a new, empty database, and the live site uses that one only after a deploy. (Tried in this
order, with a restart in place of the deploy: before it the site still showed the broken database, after it the posts
and sign-in were back.)

1. Make a database with another name: the command of 2.3 with `ottabase-portfolio-db-2` in place of the name. Write its
   id down.
2. In `wrangler.production.jsonc`, put the new id in place of the old one. **Leave `database_name` as it is**: every
   command on this page finds the database by that name in the file, and so reaches the new id.
3. Do 3.1. *See:* the new id in the line `Executing on remote database`, and 0 tables.
4. Do 3.2 with the saved file's path in place of `db/init.sql`.
5. Do 2.6, then the command of 4.1. Now the live site uses the new database. In a new checkout, do part 1 first, with
   the three values of 1.6 A.
6. Sign in, and look at `/blog`. Write down the new good version (7.3): every older version still uses the old database,
   so do not roll back to one. Keep the old database for a while, and delete it in the dashboard, not with the command
   of [Start again](#start-again-from-empty), which would now delete the new one. Then replace the copy of
   `wrangler.production.jsonc` in the run folder with this one: the old copy would bring the old database back at the
   next deploy.

What was written after the save is lost. *Undo:* put the old id back, and do 5 again. Then replace the copy of
`wrangler.production.jsonc` in the run folder with this one: the other copy would bring the new database back at the
next deploy.

## A forgotten password

No mail can reach you, so the site's "Forgot password" cannot help: it answers an error (C35). You get back in with a
one-time link that you make yourself. Only someone signed in to your Cloudflare account can do this. (Tried: the link
set a new password, sign-in worked with it, and the old password and the old sessions stopped working.)

You need a checkout with your `wrangler.production.jsonc` (parts 1 and 2.5) and 2.1. Run A to C in the same terminal, in
`apps/portfolio`.

**A.** See the address you sign in with:

```sh
pnpm exec wrangler d1 execute ottabase-portfolio-db --remote --env production --config wrangler.production.jsonc --command "SELECT email FROM users WHERE id <> 'ai-writer'"
```

- *See:* one row, yours.
- *If not:* with more than one row, stop: this site has one account (K10).

**B.** Make a token, and store only its hash. It works for one hour:

```sh
TOKEN=$(openssl rand -hex 32)
HASH=$(printf %s "$TOKEN" | openssl dgst -sha256 -binary | openssl base64 -A | tr '+/' '-_' | tr -d '=')
pnpm exec wrangler d1 execute ottabase-portfolio-db --remote --env production --config wrangler.production.jsonc --command "INSERT INTO verification_tokens (identifier, token, expires) SELECT 'reset:' || email, '$HASH', unixepoch() * 1000 + 3600000 FROM users WHERE id <> 'ai-writer' RETURNING identifier"
```

- *See:* `reset:` and your address.

**C.** Show the link. Until it is used or the hour is over it is as good as your password, so show it to nobody:

```sh
echo "https://kanenguyen.com/reset-password?token=$TOKEN&email="
```

Paste it in the browser, type your address right after `email=`, with `%2B` for a `+`, and press Enter. Type the new
password twice: at least 8 characters, with a small letter, a capital, a digit and a symbol.

- *See:* `Password updated successfully.`, then the sign-in page, where the new password works.
- *If not:* `Reset token is invalid or expired`: the address is mistyped or the link is used up. Do B and C again. A
  refused password does not use up the link. Before step 8.7, use the `workers.dev` address in place of
  `https://kanenguyen.com`.
- *Undo:* none is needed. To cancel an unused link, wait out the hour. Close the terminal when you are done.

If you turned on two-factor sign-in, the new password does not replace the second step. No way around a lost second step
is written here, so keep its recovery codes.

## A later deploy

1. Do part 1 in a fresh checkout. Copy your `.env.local` in before 1.6: without it the contact form stops sending. Then
   copy your `wrangler.production.jsonc` in, and compare it with the new `wrangler.jsonc`: `diff wrangler.jsonc
   wrangler.production.jsonc` shows your three changes and nothing else. Otherwise do 2.5 again.
2. If the update changes the database, its pull request says so: save the database first, then follow [the
   migration](database.md#a-migration).
3. Do 2.6, then the command of 4.1. It needs no `--domain`: the domain stays attached. It can ask the question about
   `via the script API` of 8.7: answer it as there.
4. Look at the site, and write down the new good version and its commit (7.3).
5. After the deploy that brings entry 30, make live check 10 again, with what entry
   [30](plan.md#30-feathome-the-rest-of-the-new-home-page-and-what-the-old-look-leaves-behind) lists under "What could
   not be tested".

## The live checks

Make them twice: in 7.2 at the `workers.dev` address, and in 8.10 at `https://kanenguyen.com`; check 10 once more after
the [later deploy](#a-later-deploy) that brings entry 30. Copy the table into the run folder and write there the date,
the address and what you saw. None is a gate: write down a miss, tell the coordinator, and decide yourself whether to go
on.

In the terminal, first set the address you are checking, with no `/` at the end. Type it in place of the dots:

```sh
SITE="..."
```

| #  | Look at                                                                                                | A pass                                                                                                                                                                                                                         |
| -- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1  | Command L1: the sitemap and the two feeds                                                              | Each: 200; `application/xml` for the sitemap, `application/rss+xml` for the feeds; `public, max-age=3600`. In the browser each lists the five posts. In the Worker's Metrics, no request ended as `Exceeded CPU Time Limits`; write the CPU time down. |
| 2  | Command L2: four odd addresses                                                                         | Each: a redirect (locally 307) to `/` or `/about`.                                                                                                                                                                             |
| 3  | Command L3: the writer's door, still shut. Wait a minute before you sign in afterwards.                  | First 503, then 429 before the end. A 500 with `CONFIG_ERROR` means the limiter is missing: tell the coordinator.                                                                                                              |
| 4  | A search engine's own report, only if you have an account with one, and only on `kanenguyen.com`        | It reads `/sitemap.xml` with no error, may index a blog post, takes `/login` as `noindex`, and reports `/admin` as blocked by `robots.txt`.                                                                                     |
| 5  | A feed reader, given the address of `/blog`, `/vi/blog`, and a post in each language, not of a feed. On `workers.dev` the link it finds names `kanenguyen.com`, so this counts in the second run | It finds the feed of that page's language.                                                                                                                                                                                     |
| 6  | A post with a diagram in Safari, in Firefox, on a real phone, with a screen reader, in forced colours    | All of the post shows and can be read, the diagram too; the screen reader says the diagram's text.                                                                                                                             |
| 7  | The five posts, both languages, both themes, also on a screen of high pixel density                      | From 1024 px of width the wide drawing, below it the narrow one, whole.                                                                                                                                                       |
| 8  | The admin in your own browser                                                                          | It opens in **Platform**, lists the five posts, and looks right.                                                                                                                                                              |
| 9  | An upload in the admin's Media Library                                                                 | Expected: refused with 503, `STORAGE_UNAVAILABLE`, since the site has no file storage (C6). If it works after all, write down which organization holds the file and whether the public site shows it.                          |
| 10 | The home page on your own devices, as entries [6a](plan.md#6a-feathome-kanes-home-page-as-its-own-html-entry-its-fonts-from-the-site), [28](plan.md#28-feathome-archivo-the-new-colours-the-bar-and-the-first-screen-with-its-tower) and [29](plan.md#29-feathome-the-four-projects-as-worlds-the-page-turns-through) ask, for what stands there now | Smooth at your screen's rate, in both themes; your phone and a touch tablet; Safari and Firefox; a screen of high pixel density; a screen reader.                                                                              |
| 11 | The contact page, only at `https://kanenguyen.com`: send yourself one message through the form. Not tried by anyone: no agent sends mail | The page says `Message sent!`, no mail program opens, and the message arrives in your mailbox. If your mail program opens, the build lacks the values of 1.6 A. If the page says `Failed to send.`, the values are there, and EmailJS refused or could not be reached. |

L1 (Tried):

```sh
for p in /sitemap.xml /rss.xml /vi/rss.xml; do echo "$p"; curl -sS -o /dev/null -D - "$SITE$p" | grep -iE '^(HTTP|content-type|cache-control)'; done
```

L2 (Tried):

```sh
for p in // //about /%2F /about%2F; do curl -sS --path-as-is -o /dev/null -w "$p %{http_code} %{redirect_url}\n" -H 'Accept: text/html' "$SITE$p"; done
```

L3 (Tried; locally ten 503, then 429):

```sh
for i in $(seq 1 20); do curl -sS -w ' %{http_code}\n' -X POST "$SITE/api/blog-writer/posts"; done
```

## The settings, and who reads them

The files below are in `apps/portfolio` unless they start with `packages/`.

| Name                                                | What you do                    | Read by                                                                          |
| --------------------------------------------------- | ------------------------------ | -------------------------------------------------------------------------------- |
| `AUTH_SECRET`                                       | Set, 4.2                       | `packages/auth/src/session-store.ts:116`                                         |
| `AUTH_URL`                                          | Set, 4.3 and 8.9               | `packages/auth/src/http.ts:28`                                                   |
| `BOOTSTRAP_OWNER_SECRET`                            | Set, 4.4; deleted, 5.5         | `worker/bootstrap/routes.ts:100`                                                  |
| `OBCF_D1`, `OBCF_KV`, `OBCF_ASSETS`                 | In the file; two ids are yours | `worker/bootstrap/state-resolver.ts:26-34`                                       |
| `OBCF_RATE_LIMITER`, `OBCF_RATE_LIMITER_UPLOADS`    | In the file, 3003 and 3004     | `worker/lib/rate-limiting.ts:79`, `:160`                                         |
| `OBCF_VERSION`                                      | In the file                    | `worker/routes/admin-system.ts:33`                                               |
| `AUTH_DISABLE_CREDENTIALS`, `AUTH_REQUIRE_EMAIL_VERIFIED` | **Leave unset**          | `packages/config/src/resolveConfigWithEnv.ts:101-103`                            |
| `EMAIL_PROVIDER`, `EMAIL_SERVER`, every other mail setting | **Leave unset**         | `packages/email/src/streams.ts:102-115`, `:163-206`                              |
| `BLOG_WRITER_KEY`                                   | **Leave unset** until entry 27 | `worker/routes/blog-writer.ts:131`                                               |

- `AUTH_DISABLE_CREDENTIALS` set to `true`, `yes` or `on` locks you out of password sign-in, and there is no other.
  `AUTH_REQUIRE_EMAIL_VERIFIED` locks out an owner whose email is not verified. A value there beats the file, `false`
  included.
- Mail (C35): the cutover sets no mail secret and binds no mail provider. Leave `EMAIL_PROVIDER` unset. In any case,
  while `nodemailer` is below 10.0.6, leave `EMAIL_SERVER` unset and never name SMTP, `nodemailer`, in `EMAIL_PROVIDER`:
  a visitor who is not signed in could then reach two known holes in it.
- The code's own notes call `OBCF_RATE_LIMITER_API_KEYS` "Required in production" (`ottabase/packages/core.ts:138-142`).
  It is for a package this site does not have. The admin's readiness page may say it is missing; leave it.

## Good to know afterwards

**Posts**

- Create no password-protected post: its title and excerpt would still show through the blog's own API (C27).
- Create and import posts in **Platform** scope. A post made in your workspace's scope is public, but is missing from
  the Platform list, and its translation from the Vietnamese list.
- A tag you rename moves to the end of its posts' tags, on your five posts too: `#aws #nodejs #architecture` became
  `#aws #architecture #node`.
- A post you take down can stay up to an hour in a copy of a feed or of the sitemap that a reader or a crawler holds.
- A brand kit or a blog theme made in the admin changes nothing on the blog's pages. This is read in the code, not
  tried.
- The sitemap reads every published post on each request. It is a known limit. Cloudflare's cache could bound it, on the
  custom domain only, and no change for it is planned yet.

**The admin's scope**, the menu at the top

- It opens in Platform unless the browser remembers another pick. Signing out clears the pick.
- After you visit an organization's settings or members page, or create an organization, check that it reads Platform
  before you create or edit posts.
- After changing it in one tab, reload the other admin tabs.
- If it will not stay in your workspace, the browser is blocking site storage. Use one that allows it. Platform, where
  the site's posts are, needs no stored choice.
- A browser that was signed in before entry 23 was deployed can hold the workspace: pick Platform there once. On a new
  site there is none.
