# portfolio

An Ottabase app from the `web` template, preset `blog`: auth, organizations and RBAC, the admin shell and
Brand Engine, plus `ottablog`, `comments`, `legal`. The demo gallery and the other packages were stripped; add one back with
`otta add <package> portfolio` (its pages are copied from `apps/otta-web`, whose routes for them are marked
`otta:only <package>`).

## Run it

```bash
pnpm install
otta dev portfolio          # Vite + a local Worker; open the URL it prints
```

First run: the app shows its bootstrap wizard (`/__bootstrap__`), which creates the tables and the owner account.
`pnpm env:secrets --app=portfolio` fills `.env.local` with development secrets.

## Ship it

```bash
otta deploy portfolio       # creates the Cloudflare resources, sets the secrets, deploys, bootstraps
```

## Where things are

- `ottabase/packages.ts`: the one list of installed packages; `ottabase/packages/*.ts` their settings.
- `ottabase/models/`, `ottabase/db/schema.ts`: your tables and models (OttaORM, see `AGENTS.MD` at the root).
- `src/pages/`, `src/router.tsx`: the pages; `worker/routes/`: the API.
- `ottabase/footprints.json`: what `otta strip` can still take out.
