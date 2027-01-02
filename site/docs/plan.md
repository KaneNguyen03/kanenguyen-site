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
| 5    | 5   | The Free-plan test on the real account. Not a pull request. Done 17 Dec 2026.             | 4          | 12, 6a      |
| 5    | 12  | `chore(upstream): restore the update procedure, write the ledger, rehearse one update`    | 4          | 5, 6a, 6b   |
| 5    | 6a  | `feat(home): Kane's home page as its own HTML entry, its fonts from the site`             | 4          | 5, 12       |
| 6    | 6b  | `feat(home): the rest of the home page, and its first-load budget in CI`                  | 6a         | 12          |
| 7    | 7a  | `feat(pages): about, projects, experience and education`                                  | 6b         | none        |
| 8    | 7b  | `feat(pages): contact, and a real 404`                                                    | 7a         | none        |
| 9    | 14  | `feat(home): the lit stack in the hero`                                                   | 7b         | none        |
| 10   | 15a | `feat(home): Selected Work on a sticky stage beside its texts, on a desktop`              | 14         | none        |
| 11   | 15b | `feat(home): the project gallery in three.js on that stage`                               | 15a        | none        |
| 12   | 8a  | `feat(blog): list and post pages in Kane's look, reading the blog API`                    | 15b        | none        |
| 13   | 8b  | `feat(blog): tags in the first HTML for both languages, hreflang, share image`            | 8a         | none        |
| 14   | 16  | `feat(blog): paging on the blog lists`                                                    | 8b         | 17          |
| 14   | 17  | `docs(plan): the scan's own weak points`                                                  | 2          | 16          |
| 15   | 8c  | `feat(blog): diagrams, images, and the five existing posts`                               | 16         | 20          |
| 15   | 20  | `docs(plan): the scan's remaining weak points`                                            | 17         | 8c, 18, 8d, 13, 19, 9a to 27 |
| 16   | 18  | `fix(blog): the Blog link's mark on /vi/blog, and the list's loads`                       | 8c         | 8d, 20, 21, 22a |
| 16   | 8d  | `feat(blog): sitemap, feeds and robots at the root`                                       | 8c         | 18, 13, 20, 21, 22b |
| 16   | 21  | `docs(plan): the scan reads the same on every runner`                                     | 20         | 18, 8d, 13, 19, 22a, 22b, 9a to 27 |
| 17   | 13  | `fix(pictures): cover other people's details in seven project pictures`                   | 18         | 8d to 27, 20 |
| 17   | 22a | `fix(blog): the sitemap, noindex, the shell and feed links`                               | 8d         | 18, 13, 21, 22b |
| 17   | 22b | `fix(blog): the five posts' tags in their own order, and their text alternatives`         | 18         | 8d, 13, 21, 22a |
| 18   | 9a  | `feat(writer-api): key-authenticated drafts and publish, one post a day`                  | 22a, 22b   | 13, 20, 21  |
| 19   | 9c  | `feat(blog): the post page shows the warning, delimiter and references blocks`            | 9a         | 13, 20, 21, 23 |
| 19   | 23  | `fix(admin): the admin lists, opens, edits and deletes the site's posts`; its first step is not a pull request | 9a         | 9c, 19, 9b, 10a, 10b, 13, 20, 21 |
| 20   | 19  | `feat(blog): a wide drawing of each diagram for a desktop`                                | 18, 8d, 9c | 13, 23, 9b to 27, 20, 21 |
| 20   | 9b  | `feat(writer-api): translations, tags and the kept check report`                          | 9a, 9c     | 13, 19, 20, 21, 23 |
| 21   | 10a | `feat(writer): sources, candidate format, structural checks and a dry run`                | 9b         | 13, 19, 20, 21, 23 |
| 22   | 10b | `feat(writer): content checks against the sources, in both languages`                     | 10a        | 13, 19, 20, 21, 23 |
| 23   | 24  | `feat(writer): GitHub releases through the REST API`                                      | 10b        | 13, 19, 20, 21 |
| 24   | 11  | `docs(ops): deploy and cutover runbook`                                                   | 5          | 13, 19, 20, 21, 25, 10c, 26, 28, 29, 30, 31 |
| 24   | 25  | `feat(writer): the real dry runs with the second model, and the thresholds`               | 10b, 24    | 13, 19, 20, 21, 26, 11, 28, 29, 30, 31 |
| 24   | 26  | `test(blog): the rules of the blog that no test holds`                                    | none       | 25, 10c, 11, 27, 28, 29, 30, 31 |
| 24   | 28  | `feat(home): Archivo, the new colours, the bar and the first screen with its tower`        | 15b        | 25, 26, 10c, 11, 27 |
| 25   | 10c | `feat(writer): the AI line, publishing, and the scheduled start`                          | 24, 25, 23 | 13, 19, 20, 21, 26, 11, 28, 29, 30, 31 |
| 25   | 29  | `feat(home): the four projects as worlds the page turns through`                          | 28         | 25, 26, 10c, 11, 27 |
| 26   | 27  | `docs(ops): the runbook's second part, the writer on the live site`                       | 10c, 11    | 13, 19, 20, 21, 26, 28, 29, 30, 31 |
| 26   | 31  | `feat(projects): Moon Rabbit Tea Garden leaves the site, Contact Sheet joins the projects page` | 29 | 25, 26, 10c, 11, 27 |
| 27   | 30  | `feat(home): the rest of the new home page, and what the old look leaves behind`          | 29, 31     | 25, 26, 10c, 11, 27 |

Entries that wait for Kane ([Open for Kane](decisions.md#open-for-kane)): 25 cannot merge before O4's thresholds,
and cannot send C06b a post that cites a GitHub release, or an address that redirects to one (coordinator), before O22;
10c cannot merge before O9; 27 cannot merge before O21; 30
cannot merge before O28; O23 to O27 and O29 are answered (K49, K51, K52, K53, K56 with K57, and K60); 28
merged on 30 December 2026, 29 on 1 January 2027 and 31 on 2 January 2027; 30's start no longer waits for O24; what
the list on Kane's tracking item named stays out (K50), but for the link to Poke Life v2, which 30 brings back and O28
names to Kane (coordinator); of the eleven things that 30's "Leaves" holds beyond that list, named at K50, the three
that went with 28's pictures and the three that went with 29's stay out too (K54 and K55), and each of the other five is
put to Kane with the pictures of 30, as K50's list gives them, before 30 merges, and so are the drawn details that 30's
builder found (30, "Leaves") (O28; coordinator);
11, which has merged, waited for no answer of his:
O5, O7 and O15 are answered (K46 to K48); 19 cannot merge before O19, which
shows Kane its wide drawings once they exist. O1, O2, O3, O13, O14, O16, O17 and O18 are answered (K22 to K26, and K28
to K32), and so are O4's first half, the sources (K33), and O8, the second model and its budget (K34), so 8d, 9a and
10a wait for none, and 8c for none at `a17be069`; a later commit to 8c that changes how a diagram looks waits for his
look again (8c). O20, the fetcher's name, is answered too (K37), so 10c no longer waits for it; 24, which Kane's
answers K35 and K36 call for, waits for none. 10b waits for none either: Kane's answer K39 has it merge as code, and
moves the real dry runs and the thresholds to 25, whose real runs also wait for his key file (K38). 13 cannot merge
before O11, which asks Kane about its pictures once they exist, as K18 says he sees them before the merge. O11 is
answered (K40 and K41), and so is O19 (K42).

Only the three in step 5, then 12 and 6b, then 16 and 17, then 18 and 8d, then 13 with each of 8d to 27, 19 with 13
and with each of 9b to 27, 22a with 18, 22b and 13, 22b with 8d and 13, 23 with each of 9c, 19, 9b, 10a and 10b, 20
with each of 8c, 18, 8d, 13, 19 and 9a to 27, 21 with each of 18, 8d, 13, 19, 22a, 22b and 9a to 27, 11 with each
of 25 and 10c, 26 with each of 25, 10c, 11 and 27, and 28, 29, 31 and 30 each with 25, 26, 10c, 11 and 27, run at the
same time: 5 changes no file, the "May touch" globs of 12 are disjoint from those of 6a
and of 6b, those of 17 from those of 16, those of 18 from those of 8d, 13's seven files are
outside every glob of 8d to 27, 19's files outside every glob of 13 and of 9b to 27, 22a's outside every glob of 18 and
of 22b, 22b's outside every glob of 8d, 23's two outside every glob of 9c, 19, 9b, 10a and 10b, 20's three outside every glob of 8c, 18, 8d, 13, 19 and 9a to 27,
21's, the same three, outside every glob of 18, 8d, 13, 19, 22a, 22b and 9a to 27, 11's three
outside every glob of 25 and 10c, 26's three outside every glob of 25, 10c, 11 and 27, and those of 28,
29, 31 and 30 outside every glob of 25, 26, 10c, 11 and 27
([the check](#checking-the-may-touch-globs)). 21 starts after 20, whose paths
are its own; 22a starts after 8d and 22b after 18, and 9a after both, since it may touch `apps/portfolio/worker/` and
`apps/portfolio/db/` too. 9c starts after 9a, whose boundary refuses the three blocks 9c's page shows; 9b and 19 start
after 9c, since 9b takes those blocks again once the page shows them, and 19 may touch `PostBody.tsx`,
`post-body.css`, `diagrams.test.ts` and `post-body.test.tsx` too. 23's first step is done, and its fix may touch
only `apps/portfolio/src/lib/auth.ts` and `apps/portfolio/src/lib/__tests__/`, so it no longer waits for 9b: it starts
after 9a, whose writer post its Verification lists. 10c starts after 23. 24 starts after 10b, since both may touch
`site/writer/**` and `site/docs/writer.md`, and 10c starts after 24, so that 10c's gate, which fetches again every
address a post cites, is built with 24's seven GitHub sources in the list (coordinator). 25 starts after 24, for the
same two paths: 24 waits for nothing of Kane's and goes first (coordinator). 10c starts after 25 too, so that nothing
can be published under thresholds Kane has not set (coordinator).
13 starts after 18 because every entry from 6b to 8c but 17, and 18, may
touch `apps/portfolio/src/kane/`, where its files are. It has until 11's first production deploy to finish, so its wait
for Kane holds up no other entry. That deploy is public at once, at the Worker's `workers.dev` address
(`apps/portfolio/wrangler.jsonc` does not turn it off), so no build that holds the project pictures is deployed to
production before 13 is merged. The site goes live in 11, before the writer
(K44); the writer's scheduled runs start after it, in 27, which may touch `site/docs/runbook.md` too and so starts after
11, and after 10c. That first production deploy also waits until 28 and 29, of the home page's new look (K43), and 31,
the list of projects, are merged on `main`, until a pull request of its own has closed the tower's fault that 28 names
(28, "As merged"), and until the CV's new file is on `main` (31) (coordinator). It does not wait for 30, the rest of the
new look (K61), which reaches the live site by the runbook's [later deploy](runbook.md#a-later-deploy) (coordinator).
The four run one after another, 28, 29, 31 and then 30, since all
four may touch the home page's own folder: 28 started on 29 December 2026, once Kane had said yes to the finished draft
(O23, answered: K49), and merged on 30 December 2026; 29 started that day and merged on 1 January 2027; 31's pull
request, [#70](https://github.com/KaneNguyen03/kanenguyen-site/pull/70), was opened that same day, after 29's merge, and
merged on 2 January 2027; 30's builder could start once it was open, and takes its merge in before the first push of 30
(coordinator).

## Changes to the proposed order

- **6, 7, 8, 9 and 10 are split** (6a and 6b; 7a and 7b; 8a to 8d; 9a and 9b; 10a to 10c), because each would pass
  about 600 hand-written lines. Each entry gives its estimate and what it rests on. Where these pages name 6 without a
  letter, they mean 6a and 6b.
- **12 moves up**, to run after 4 and beside 6, not last:
  - the ledger's `owned` rows must exist before any update runs: the removed `CLAUDE.MD`, which on a case-insensitive
    disk is the same file as this repository's `CLAUDE.md`, the removed automation, and Kane's `index.html` (F31);
  - upstream moves about 85 commits a month (F32), so each month without the procedure makes the first update larger;
  - the cutover (11) should go out on a recent base, which needs the procedure before 11;
  - its paths are disjoint from 6's.
- **6 depends on 4**, not only on 3: both change `apps/portfolio/cloudflare-worker.ts`.
- **5 runs beside 12 and 6a**: it changes no file.
- **13 is new**, from Kane's answer K18 on the pictures 6a copied. It is an entry of its own, not part of 7a, so that
  the pages do not wait for him.
- **14, 15a and 15b are new**, from Kane's answers K20 and K21: the hero's stack lit (Lumen Stack) and the project
  gallery in Selected Work (Depth Gallery), two of the three samples his answers name. `samples:` in these pages is
  the samples' folder in the coordinator's evidence folder on the build server: their `report.md`, each one's patch
  against `main` at `343f25e`, its `checks/`, `stills/` and `clips/`, and the harness in `tools/`. Not in this
  repository. The coordinator keeps it unchanged until 30 merges, since 28 to 31 use its harness (coordinator).
  - They come once the pages are ported (7b) and before 8a: each may touch `apps/portfolio/src/kane/`, as every
    entry from 6b to 8c but 17 does, so none of them can run beside those. Placed there, 13 still starts after 18,
    the last entry before it that touches that folder, no entry after 13 but 31 touches the pictures' folder,
    `apps/portfolio/src/kane/assets/` (19's files in `src/kane/` are not pictures, and its "Must not change" holds that
    folder), and the part of the order that runs side by side is as it was.
  - Two samples, at least two entries: each lives in its own section, each can be reviewed alone, and the two patches
    are about 1,170 hand-written lines. Depth Gallery is two entries, its layout in 2D (15a) and its three.js scene
    (15b), because its patch alone is about 800 lines, and the 2D stage is also what the scene falls back to.
- **16 and 17 are new**, from the reviews of 8a and of the scan's lockfile rule. They take the next free numbers, as
  13 to 15 did.
  - 16, paging on the blog lists: the list shows the newest 50 posts and no more
    ([#19's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/19#pullrequestreview-6476821773), S5),
    and a daily writer (C14) passes 50 in under two months. It must land before 27, which switches the writer's schedule on. It
    comes after 8b, which may touch the same folder, and before 8c: it touches only `apps/portfolio/src/kane/`, so 13
    still starts after 18, the last entry before it that touches that folder, and no entry after 13 but 31 touches the
    pictures' folder, `apps/portfolio/src/kane/assets/` (19's files in `src/kane/` are not pictures, and its "Must not
    change" holds that folder).
  - 17, the scan's own weak points, found by the two reviews of
    [#21](https://github.com/KaneNguyen03/kanenguyen-site/pull/21): a `docs(plan)` pull request that changes
    `site/checks/scan.sh`, as #21 was. Its paths are no other entry's, so it runs beside 16.
- **18 is new**, from the two reviews of [#25](https://github.com/KaneNguyen03/kanenguyen-site/pull/25), which built
  16. It takes the next free number, as 16 and 17 did. It touches only `apps/portfolio/src/kane/`, so it comes after
  8c, which may touch the same folder, and before 13, which now depends on 18 instead of 8c: no entry after 13 but 31
  touches the pictures' folder, `apps/portfolio/src/kane/assets/` (19's files in `src/kane/` are not pictures, and its
  "Must not change" holds that folder). Its paths are disjoint from 8d's, so it runs beside 8d.
- **19 and 20 are new**, from Kane's second look at 8c's diagrams (K28) and from
  [the independent review of #29](https://github.com/KaneNguyen03/kanenguyen-site/pull/29#pullrequestreview-6493431666),
  which built 17. They take the next free numbers, as 16 to 18 did.
  - 19, the wide drawings for a desktop: an entry of its own, which no entry depends on, so its wait for Kane (O19,
    answered: K42) holds up no other, as the option he chose said: "bản vẽ ngang cho máy tính thành một mục riêng của kế
    hoạch, không chặn việc khác". It comes after 18 and 8d, which may touch `apps/portfolio/src/kane/` and
    `apps/portfolio/public/`, where its files are. It comes after 13 in the order and runs beside it: in
    `apps/portfolio/src/kane/` it touches four named files, none of them a picture, and
    `apps/portfolio/src/kane/assets/**` is under its "Must not change".
    Its paths are disjoint from those of 9b to 27 and of 20, so it runs beside them too; 9c's are not (below).
  - 20, the scan's remaining weak points: a `docs(plan)` pull request that changes `site/checks/scan.sh`, as 17 was.
    Its paths are no other entry's but 21's, which comes after it, so it runs beside 8c, 18, 8d, 13, 19 and each of 9a
    to 27.
- **21, 22a and 22b are new**, from the reviews of [#31](https://github.com/KaneNguyen03/kanenguyen-site/pull/31),
  which built 20, of [#32](https://github.com/KaneNguyen03/kanenguyen-site/pull/32), which built 8d, and of
  [#28](https://github.com/KaneNguyen03/kanenguyen-site/pull/28), which built 8c. They take the next free numbers, as
  16 to 20 did. 22 is split in two, as 6 to 10 are, so that each half starts as soon as its own dependency merges
  ([#33's review](https://github.com/KaneNguyen03/kanenguyen-site/pull/33#pullrequestreview-6503532653), N6).
  - 21, the scan reads the same on every runner: a `docs(plan)` pull request that changes `site/checks/scan.sh`, as 17
    and 20 were. It starts after 20, whose three paths are its own; they are no other entry's, so it runs beside each
    entry from 18 to 27.
  - 22a, the blog's leftovers on the Worker's side, comes after 8d, which may touch `apps/portfolio/worker/`, where its
    files are, and runs beside 18. 22b, two of 8c's leftovers in its import, comes after 18, which may touch
    `apps/portfolio/src/kane/`, where the post page is, and runs beside 8d. Their paths are disjoint, so they run beside
    each other. 9a may touch `apps/portfolio/worker/` and `apps/portfolio/db/` too, so it now depends on both, and each
    step after them moves down by one. In `apps/portfolio/src/kane/` 22b touches two named files, neither of them a
    picture, and `apps/portfolio/src/kane/assets/**` is under its "Must not change", so both run beside 13; their paths
    are disjoint from 21's, so they run beside it too, and from 19's, which now waits for 9c (below).
- **9c and 23 are new**, from
  [the first review of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#pullrequestreview-6511098749),
  which built 9a. 9c, a part of 9's work, takes the letter after 9b; 23 takes the next free number, as 16 to 22 did.
  - 9c, the post page shows the three block types 9a refuses (S1): its paths are two named files in
    `apps/portfolio/src/kane/` and its `__tests__/` folder, none of them in `apps/portfolio/src/kane/assets/`, so it
    runs beside 13, and beside 20 and 21, whose paths are no other entry's. 19 may touch four paths 9c may touch too,
    `PostBody.tsx`, `post-body.css`, and `diagrams.test.ts` and `post-body.test.tsx` in `__tests__/`, so 19 now
    depends on 9c, and so no longer runs beside 22a, 22b and 9a, which come before 9c and are merged. 9b depends on
    9c, since its boundary takes the three blocks again once the page shows them.
  - 23, the admin and the site's posts (N1): its first step, which changed no file, found on 26 December 2026 that
    the cause is by design, and its fix is the coordinator's choice A1 (C31). That fix may touch only
    `apps/portfolio/src/lib/auth.ts` and `apps/portfolio/src/lib/__tests__/**`, outside every glob of 9c, 19, 9b, 13
    and 10a to 27, so it no longer comes after 9b: it comes after 9a, whose writer post its Verification lists, and
    runs beside 9c, 19, 9b, 10a and 10b, and beside 13, 20 and 21. 10c depends on 23, since its "for Kane to read or
    delete in the admin" rests on it for the default.
- **24 is new**, from Kane's answers K35 and K36: the writer reads the releases of seven GitHub repositories through
  GitHub's REST API. It takes the next free number, as 16 to 23 did. Its paths, `site/writer/**` and
  `site/docs/writer.md`, are 10b's and 10c's, so it comes after 10b, and 10c now depends on it, so that 10c's gate,
  which fetches again every address a post cites, is built with these sources in the list (coordinator). Its paths are
  outside every glob of 13, 19, 20 and 21, so it runs beside each of them.
- **25 is new**, from Kane's answer K39: 10b merges as code, and the three dry runs with the real second model and the
  thresholds they settle become a step of their own. It takes the next free number, as 16 to 24 did. Its paths,
  `site/writer/**` and `site/docs/writer.md`, are 10b's, 24's and 10c's, so it comes after 10b and after 24, which
  waits for nothing of Kane's and goes first (coordinator). 10c now depends on it, so that nothing can be published
  under thresholds Kane has not set (coordinator). Its paths are outside every glob of 13, 19, 20 and 21, so it runs
  beside each of them.
- **26 is new**, from the reviews of 8d, 22a, 22b and 19: tests only, for rules of the blog that no test holds. It takes
  the next free number, as 16 to 25 did. It depends on nothing and waits for nothing of Kane's, no entry depends on it,
  and its three files are outside every glob of 25, 10c, 11 and 27, so it runs beside each of them.
- **11 moves up and 27 is new**, from Kane's answer K44: the new site goes live first, and the blog writer comes after.
  - 11, the cutover, depended on 10c and came last. It now depends on 5's result only and keeps what a site with no
    writer needs. Its three paths are outside every glob of 25 and 10c, so it runs beside them, and beside 13, 19, 20,
    21 and 26 as before.
  - 27 takes what 11 held that needs the writer, as a second part of the same runbook. It takes the next free number, as
    16 to 26 did. It depends on 10c and on 11, whose file it adds to, so it does not run beside 11; that file is outside
    every glob of 13, 19, 20, 21 and 26, so it runs beside each of them. O21, whose test post needs the writer's key,
    now holds up 27 and not 11.
- **28, 29 and 30 are new**, from Kane's answers K43 and K45: they build look C on the home page. They take the next
  free numbers, as 16 to 27 did.
  - One after another, by the parts of the finished draft: the type, the colours and the first screen, which every other
    part stands on; the four projects, the heaviest part; then the rest, with the removal of the old look, which cannot
    go before its last section does. Between them the home page is half old and half new on `main`. The first production
    deploy was to wait for all three, so that no visitor would see it so (coordinator); Kane then chose to go live
    before 30 (K61), and until 30 is in, visitors do (11).
  - Their paths are outside every glob of 25, 26, 10c, 11 and 27, so they run beside each of them. They touch no picture
    in `apps/portfolio/src/kane/assets/`.
  - Entries 14, 15a and 15b stay as they are written, as the record of what merged.
- **31 is new**, from two decisions of Kane's, K58 and K59: one project leaves the site and another joins it. It takes
  the next free number, as 28 to 30 did.
  - It comes after 29, whose stage it takes one world out of, and before 30, whose part 5 shows two of the projects that
    stay: 30 now depends on it. All of them may touch the home page's own folder, so none runs beside another.
  - Its paths are outside every glob of 25, 26, 10c, 11 and 27, so it runs beside each of them. In the pictures' folder,
    `apps/portfolio/src/kane/assets/`, it touches three named files: the picture it removes, the list that imports it,
    and the CV. None is one of the seven 13 covered, and 13 has merged.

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
    counts are in the comment (the trial's were 28, 41, 6 and 21: F11). The 50 was the trial's figure for Free (F10);
    Cloudflare gives 1,000 now ([database](database.md)).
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
  - `apps/otta-web` stays as it is (C24, the coordinator's: it is upstream's template, not Kane's, and removing it
    later takes an entry of its own, as C24's way out (a) describes). The update runbook says that, under the `apps` map, upstream's template changes reach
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
- **The first update:** [#22](https://github.com/KaneNguyen03/kanenguyen-site/pull/22) took upstream from `ff3bd080`
  to `ac45abba` on 23 December 2026, by [the update runbook](update.md). What the next update inherits from it, from
  #22's [files](https://github.com/KaneNguyen03/kanenguyen-site/pull/22#issuecomment-7996034583) and
  [security](https://github.com/KaneNguyen03/kanenguyen-site/pull/22#issuecomment-7996035320) comments, and from
  [#21](https://github.com/KaneNguyen03/kanenguyen-site/pull/21):
  - the clean list in three parts: copied, applied, and not committed for packages the app does not install;
  - upstream's tests that sign people up, fitted to the closed sign-up (K10), every security assertion kept;
  - the security list, made from upstream's log, not only its CHANGELOG;
  - the scan's rule for a regenerated lockfile, a line the base's lockfile holds whole passes
    ([rules](rules.md#evidence)).
- **The injector:** `apps/portfolio/worker/lib/blog-seo-inject.ts` is the site's own since 8b. Each later upstream
  change to the template's injector will conflict there, and is resolved by keeping the site's side
  ([#20's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/20#pullrequestreview-6480677390), N8).
  [The update runbook](update.md#the-model) says an `owned` row is for a path an update lists and never writes, as
  `cloudflare-env.d.ts`'s row is, so the ledger should carry one: id `blog-seo-inject`, kind `owned`, paths
  `apps/portfolio/worker/lib/blog-seo-inject.ts` and `apps/portfolio/worker/lib/__tests__/blog-seo-inject.test.ts`,
  with a line in the runbook's `owned` list that upstream's change to them is read and carried over by hand. A later
  pull request writes it, once 8b has merged; no plan change writes the ledger.

### 6a. `feat(home): Kane's home page as its own HTML entry, its fonts from the site`

- **Delivers:**
  - A `Copied-from` commit: the first section's import closure from `KaneNguyen03/Porfolio@6a54247` into
    `apps/portfolio/src/kane/`, keeping each file's path under `src/` so the copy check holds (the trial's 23 source
    files and assets, `trial:patches/06-port-verbatim-copy-of-porfolio-sources.patch`), except the two data files
    below; its `index.html` into `apps/portfolio/index.html`; and the public files that `index.html` names. Not the
    trial's patch as it is: it carries both data files whole.
  - **The references left out (K17).** At `6a54247` they reach these lines and no others: the data,
    `src/data/portfolio.en.ts:442-453` and `src/data/portfolio.vi.ts:444-455`; the types, `src/types/portfolio.ts:71-75`
    (`Reference`) and `:93` (`references: Reference[];`); the heading's label, `src/i18n/strings.ts:141`, `:388` and
    `:666`; the contact page, `src/pages/ContactPage.tsx:62` and `:126-139` (7b's). Not `index.html` (its no-JS block
    included), the CV (its text, extracted, names neither referee), `public/`, `scripts/`, `src/lib/navigation.ts`, or
    a test (the site has none). The home page imports both data files (`src/data/portfolio.ts`), so a copy would ship
    the references in its script. So:
    - the two data files are not copied: a hand-written commit adds each as its source without those lines (Kane's
      own details in them are [his to publish](decisions.md#what-kane-publishes-on-purpose)). The Vietnamese file also
      loses its two-line code comment (its lines 21 and 22): the file is added by hand, not copied unchanged, so the
      [comment rule](rules.md#code-comments) allows only its keep list; nothing else changes;
    - `src/types/portfolio.ts` is copied, and a hand-written commit removes its lines 71 to 76 (the interface and the
      blank line after it) and 93;
    - `src/i18n/strings.ts` is copied unchanged: its three lines name a heading, not a person; 7b removes them.

    No `Copied-from` commit then holds a data file, so the copy check prints nothing; the reference check below shows
    what the two files are.
  - The framework's `index.html` renamed to `app.html`; the trial's A3 changes on top (F22; `trial:patches/08-port-attempt-a3-own-entry-final.patch`, `trial:patches/09-port-edits-on-top-of-porfolio.patch`):
    the entry, the link shim (`src/kane/router-shim.tsx`), two Vite inputs, a 4 KB inline limit for `src/kane`, font
    files never inlined wherever they live (the limit's function returns false for `.woff2` and `.woff`: under the
    template's 96 KB, `vite.config.ts:102`, which the trial kept outside `src/kane`, every font file would be written
    into the stylesheet), `manualChunks` as a function naming `vendor` and `icons`, the Worker and dev-server fallback
    to `/app`, and the framework route `/` sending the browser to `/`.
  - **Fonts from the site (K16).** What the two entries load today, read from the files; every face upright:

    | Pages     | Asked for by                                                                                                       | Families and weights                                                              |
    | --------- | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
    | Kane's    | `index.html:53-55` at `6a54247`: two `preconnect`s and a Google stylesheet                                        | IBM Plex Sans 400, 500, 600; JetBrains Mono 400, 500; Space Grotesk 500, 600, 700 |
    | Framework | `apps/portfolio/index.html:16-22` (to be `app.html`): a comment, two `preconnect`s and a Google stylesheet        | Inter 400, 500, 600, 700; JetBrains Mono 400, 500, 600                            |
    | Framework | The brand engine. The kit the site creates has no tokens (`worker/lib/user-provisioning.ts:50-59`), so its typography is the defaults, each a Google stylesheet (`packages/brand-engine/src/defaults.ts:251-268`), which the Worker writes into every HTML response it serves (`worker/lib/brand-html-inject.ts:28-39`, `cloudflare-worker.ts:137`) and the browser adds again (`packages/brand-engine/src/dom.ts:64-75`) | Inter 400, 500, 600, 700 (heading, body); Indie Flower 400 (handwriting); JetBrains Mono 400, 500, 600 (mono) |

    The trial's first HTML of a blog post holds both framework rows: 7 lines name Google's font hosts
    (`trial:blog/first-html-en.html:17-20,268-271`). Kane's stylesheets name no italic and no other family
    (`src/index.css:82-84`).

    The files come from Fontsource's npm packages, each OFL-1.1 with its licence text in the package, at the latest
    versions the npm registry listed on 17 December 2026: `@fontsource/ibm-plex-sans` 5.3.1,
    `@fontsource/jetbrains-mono` 5.3.1, `@fontsource/space-grotesk` 5.3.1, `@fontsource/inter` 5.3.2 and
    `@fontsource/indie-flower` 5.3.1. Each weight's stylesheet, `@fontsource/<family>/<weight>.css`, declares the family
    under Google's name, one `@font-face` per subset with its `unicode-range`, Vietnamese in every family but Indie
    Flower. No font file is committed: Vite copies each file those stylesheets name into `dist/assets/` under a hashed
    name, and the Worker's static assets serve it.
    - Kane's page: `src/kane/fonts.ts` imports his eight weights, `entry.tsx` imports it (7a's entries will too),
      and the hand-written commit on top of the copy removes `index.html`'s three Google lines. The family names stay,
      so `src/index.css:82-84` and the boot style in `index.html` keep working unchanged.
    - The framework's pages: `src/main.tsx` imports their eight weights; `app.html` loses its seven font lines; and the
      kit the site creates gets a `tokensJson` with the four typography roles, each with an empty `url`. A role is
      merged field by field with the default (`packages/brand-engine/src/resolve-core.ts:140-148`), so the family stays
      and the link goes: the Worker writes a link only for an `https://` address, the browser only for a non-empty
      one. A case in `worker/lib/__tests__/user-provisioning.test.ts` pins it. Setup's `seed` creates the kit
      (`worker/bootstrap/routes.ts:486`), and `create-owner` does if it is still missing (`routes.ts:632`, through
      `worker/lib/user-provisioning.ts:235`). No production database exists yet, so every one set up from here on has
      it.
    - Why the two differ: Kane's page is static and never runs the framework, so its own HTML and CSS are all its
      fonts. A framework page also gets fonts from the brand kit, at the edge and in the browser, so removing the
      shell's link alone would leave three Google links on every one.
    - The first-load budget (C13) counts the entry's script, its modulepreloads and its stylesheets, so the
      `@font-face` rules are inside it and the font files outside (C26): the current site's 192,081 bytes hold no font,
      since its fonts came from Google; woff2 is compressed already; and a browser fetches only the subsets its text
      needs.
  - Dependencies, at the versions the current site's `package-lock.json` resolves: `framer-motion` 12.42.2, `three`
    0.187.0, `@types/three` 0.187.0, and `lucide-react` 0.563.0 under an npm alias for Kane's pages only, so the
    framework keeps its own (the icon glyphs were the visible difference: F20). `clsx` 2.1.1 and `tailwind-merge`
    3.7.0, which Kane's `src/lib/utils.ts` imports and the app lacks: exact versions, as the
    [rules](rules.md#what-a-builder-may-do-without-asking) ask, and the ones the workspace catalog already locks in
    `pnpm-lock.yaml`, so the lockfile gains no package. Not `catalog:`, as the trial added them
    (`trial:patches/05-port-dependencies.patch`): that writes the catalog's range, not a version, and `pnpm add` of it
    rewrites `pnpm-workspace.yaml` (F33). The current site locks `tailwind-merge` 3.6.0. The five font packages
    above.
- **Depends on:** 4. **Runs beside:** 5, 12.
- **May touch:** `apps/portfolio/src/kane/**`, `apps/portfolio/index.html`, `apps/portfolio/app.html`,
  `apps/portfolio/public/**`, `apps/portfolio/vite.config.ts`, `apps/portfolio/cloudflare-worker.ts`,
  `apps/portfolio/src/router.tsx`, `apps/portfolio/src/main.tsx`, `apps/portfolio/worker/lib/user-provisioning.ts`,
  `apps/portfolio/worker/lib/__tests__/user-provisioning.test.ts`, `apps/portfolio/package.json`,
  `apps/portfolio/tsconfig*.json`, `pnpm-lock.yaml`.
- **Must not change:** the rest of `apps/portfolio/worker/**`, `apps/portfolio/ottabase/**`,
  `apps/portfolio/wrangler.jsonc`, `apps/portfolio/db/**`, `pnpm-workspace.yaml`, every upstream path,
  `packages/brand-engine/**` among them.
- **Verification:**
  - CI; the copy check prints nothing; the size count, and the reason below in the body.
  - The reference check (K17), saved outside the worktree, run from the worktree's root after the build as
    `bash "$REFCHECK"`, with `REFCHECK` the script's absolute path and `SITE_SRC` exported as the scratch clone's path.
    The names and addresses exist only in a private folder it makes with `mktemp -d` (mode 700, outside the worktree)
    and removes by that exact path when it ends, pass or fail; nothing it prints holds one. It fails closed: a missing
    clone, build or data file, or a list that is not two names and two addresses, is a failure, not "none found".

    ```sh
    set -eu
    fail() { echo "reference check: $1"; exit 1; }
    git -C "${SITE_SRC:?}" cat-file -e 6a54247:src/data/portfolio.vi.ts || fail "SITE_SRC is not a clone with 6a54247"
    test -f apps/portfolio/dist/index.html || fail "no build in apps/portfolio/dist"
    priv=$(mktemp -d); trap 'rm -rf -- "$priv"' EXIT
    for l in en vi; do
      git -C "$SITE_SRC" show "6a54247:src/data/portfolio.$l.ts" > "$priv/$l.ts"
      diff "$priv/$l.ts" "apps/portfolio/src/kane/data/portfolio.$l.ts" | grep -v '^[<>-]' || true
    done > "$priv/hunks"
    sed '442,453d' "$priv/en.ts" > "$priv/en.expected"
    sed '21,22d;444,455d' "$priv/vi.ts" > "$priv/vi.expected"
    for l in en vi; do
      cmp -s "$priv/$l.expected" "apps/portfolio/src/kane/data/portfolio.$l.ts" ||
        { cat "$priv/hunks"; fail "portfolio.$l.ts differs from its source beyond the lines 6a removes"; }
    done
    awk '/^\treferences: \[/,/^\t\],/' "$priv/en.ts" "$priv/vi.ts" |
      sed -nE 's/.*(name|email): "([^"]+)".*/\2/p' | sort -u > "$priv/refs"
    test "$(wc -l < "$priv/refs")" -eq 4 || fail "the list is not two names and two addresses"
    if [ -n "${REF_SEED:-}" ]; then printf '%s\n' "$REF_SEED" >> "$priv/refs"; fi
    git log -p origin/main..HEAD > "$priv/log"
    rc=0; grep -rqF -f "$priv/refs" "$priv/log" apps/portfolio/src apps/portfolio/*.html apps/portfolio/dist || rc=$?
    [ "$rc" -eq 1 ] || fail "found in the branch, the tree or the build, or a path is missing (grep status $rc)"
    echo "reference check: passed"
    ```

    Passing prints `reference check: passed` and exits 0. Its red runs, shown in the comment, use no real detail, and
    each prints its line and exits 1:
    - a made-up string in the tree: `printf 'ref-seed@example.invalid\n' > apps/portfolio/src/kane/ref-seed.txt`,
      never committed, then `REF_SEED=ref-seed@example.invalid bash "$REFCHECK"`: `found in the branch, the tree or
      the build ... (grep status 0)`;
    - one changed line in a data file, uncommitted: its hunk headers, then `portfolio.en.ts differs from its source
      beyond the lines 6a removes`;
    - `SITE_SRC=/nonexistent bash "$REFCHECK"`: `SITE_SRC is not a clone with 6a54247`.

    Afterwards the builder deletes the seed file by its exact path and restores the data file with `git checkout --`.

  - Fonts (K16):
    - `grep -rnE 'fonts\.(googleapis|gstatic)\.com' apps/portfolio/*.html apps/portfolio/src/kane apps/portfolio/src/main.tsx`
      prints nothing.
    - Live, on fresh local state: `state=$(mktemp -d)`, with `wrangler dev` and `wrangler d1 execute --local` both
      run with `--persist-to "$state"`, so D1 and KV start empty and no brand config cached by an earlier run (for an
      hour, `packages/brand-engine/src/persistence/cache.ts:11`) is read. Apply `db/init.sql` and run setup's `seed`,
      `create-owner` and `finalize`, as 4's verification does. Then, with `B` the address `wrangler dev` prints, ask as
      a browser does: the Worker serves the shell, and the brand engine writes into it, only for a request that accepts
      `text/html` (`cloudflare-worker.ts:33-43`, `:128-137`); a plain `curl` gets the asset's 404 and proves nothing.

      ```sh
      set -eu
      fail() { echo "font check: $1"; exit 1; }
      check() {  # path, its page marker, and 0 or 1 brand-engine style
        code=$(curl -sS -o "$state/page.html" -w '%{http_code}' -H 'Accept: text/html' "$B$1") || fail "$1: no answer"
        page=$(grep -c -- "$2" "$state/page.html" || true)
        brand=$(grep -c 'id="brand-critical"' "$state/page.html" || true)
        google=$(grep -cE 'fonts\.(googleapis|gstatic)\.com' "$state/page.html" || true)
        echo "$1 $code $page $brand $google"
        [ "$code" = 200 ] && [ "$page" -ge 1 ] && [ "$brand" = "$3" ] || fail "$1: wrong status or missing marker"
        [ "$google" = 0 ] || fail "$1 did not pass"
      }
      check / 'class="boot"' 0
      for p in /login /admin /blog; do check "$p" 'src="/assets/app-' 1; done
      echo "font check: passed"
      ```

      Save it outside the worktree as `fontcheck.sh`, export `B` and `state`, and run `bash fontcheck.sh`. Passing
      prints `/ 200 1 0 0`, then `200 1 1 0` for each framework path, and exits 0: the page is Kane's or the shell, the
      brand engine wrote its styles into the shell, and no line names Google's font hosts. A missing answer, another
      status, a missing marker, a missing brand style on a framework path, or a Google line exits 1. A red run, in the
      comment: the same on fresh state, with 6a's `tokensJson` undone locally (never committed), prints a last column
      above 0 on `/login`, then `font check: /login did not pass`; the trial's blog post had 7 such lines
      (`trial:blog/first-html-en.html:17-20,268-271`).
    - In the browser, every request recorded on `/`, `/login`, `/admin` signed in, and `/blog`: none goes to another
      host for a stylesheet or a font, and every font is a file of `dist/assets/` from the page's own origin. The list
      is in the comment. The admin's Appearance pages are not covered (C26).
    - The new case in `user-provisioning.test.ts` passes in CI.
  - First load, measured the trial's way (`trial:logs/103-port-a3-final-first-load.txt`: the entry script, its
    modulepreloads and stylesheets, gzipped): at most 192,081 bytes, the editor chunk not preloaded, three.js not in
    the entry; the figures, and the `.woff2` files' sizes as an upper bound on the fonts a visitor downloads, in the
    comment. 6b makes it a CI step.
  - Live, against a local build: the current site (a scratch clone at `6a54247`, built and previewed) and the port
    shot at 1440×900 and 390×844, light and dark, the first section as the trial compared it (F20); differences only
    inside the animated canvas, or in text, where the body names the font file that differs. The theme and language
    toggles persist across a reload. `/`'s first HTML carries Kane's title, description, canonical and Open Graph tags;
    no framework script, stylesheet or provider loads on `/`; three.js is requested only after load; `/admin` and
    `/login` still get the framework app. The headless browser this needs is an install the brief must name. A real
    browser on a high-DPI screen needs a person and real hardware, which an agent reviewer lacks: Kane checks it on his
    own devices once the site is live (11), and until then it is listed as not verified.
- **Leaves:** the rest of the home page and the budget in CI (6b), the other pages (7a, 7b), the blog (8a on).
- **Size:** about 1,130, of which about 890 are Kane's two data files: his own text without the references, which the
  reference check proves line for line. They cannot be copied (K17), nor arrive after the section that reads them,
  and the body gives that as its reason ([rules](rules.md#size)); without them, about 240. Estimate: about 165 for the
  trial's A3 changes, counted once. That is patch 09 alone, the final A3 state over the copy (218 lines added and 42
  removed by `git apply --numstat`, less the copied `index.html`'s 99 and 28), plus about 30 for `app.html`, which
  only patch 08 carries; 08 otherwise repeats 09's hunks and counts the copied `manifest.json`, so 6's own 550, which
  added both, counted them twice. About 70 for the fonts (`package.json`, `fonts.ts` and its import, `main.tsx`, the
  Google lines out of `index.html` and `app.html`, the kit's typography and its test); the data files' 442 and 442
  lines; the type's 7.

### 6b. `feat(home): the rest of the home page, and its first-load budget in CI`

- **Delivers:**
  - A `Copied-from` commit: the rest of the home page, its 14 files and `Footer.tsx` (F35), into
    `apps/portfolio/src/kane/`, each path under `src/` kept. None of them reaches the references. `KaneHome.tsx` then
    renders the whole page.
  - Six of them import `react-router-dom`, which the app does not have: `Link` in `BlogSection.tsx:4`, `Footer.tsx:3`,
    `HomeCredentials.tsx:4`, `HomeCtaBand.tsx:4` and `HomeProjectTeaser.tsx:4`, and `useLocation` in `SEO.tsx:2`, for
    the canonical address (`:94-100`). A hand-written commit points the six imports at 6a's `src/kane/router-shim.tsx`,
    which exports `Link`, `NavLink` and `isActivePath`, and adds to it a `useLocation` that returns
    `window.location`'s `pathname`. Nothing else they import is missing.
  - `apps/portfolio/scripts/first-load.mjs`, run by CI after the build: the gzipped size of every entry's script, its
    `modulepreload`s and stylesheets. It fails above 192,081 bytes (C13), if the editor chunk is preloaded, if three.js
    is in the entry (the trial's method, `trial:logs/103-port-a3-final-first-load.txt`), or if the home page's built
    `index.html` or a file it counts names `fonts.googleapis.com` or `fonts.gstatic.com`, or loads a stylesheet or a
    font from another host. It prints the `.woff2` files the entry's stylesheets name, each with its size, and their
    total, apart from the budget (C26): an upper bound on what a visitor downloads, since a browser fetches only the
    subsets its text needs, and not the `.woff` copies Vite also emits.
- **Depends on:** 6a. **Runs beside:** 12.
- **May touch:** `apps/portfolio/src/kane/**`, `apps/portfolio/public/**`, `apps/portfolio/vite.config.ts`,
  `apps/portfolio/scripts/**`, `.github/workflows/site-ci.yml`.
- **Must not change:** `apps/portfolio/index.html`, `apps/portfolio/app.html`, `apps/portfolio/package.json`,
  `pnpm-lock.yaml`, `apps/portfolio/worker/**`, `apps/portfolio/ottabase/**`, `apps/portfolio/wrangler.jsonc`,
  `apps/portfolio/db/**`, every upstream path.
- **Verification:**
  - CI, with the budget step's per-file sizes, total and font line in the comment; the copy check prints nothing; 6a's
    reference check, run on this branch, passes.
  - On a scratch branch, the budget script fails, each on its own, for a Google stylesheet link put back in
    `index.html`, the editor chunk preloaded, and three.js imported by the entry.
  - Live: the whole page shot against the current site at both sizes, light and dark; differences only inside the
    animated canvas. 6a's browser check of fonts, again on `/`.
- **Leaves:** the other pages (7a, 7b), the blog (8a on).
- **Size:** about 145 (estimate: 80 for the budget script, as 6 had it; about 30 for its font line and check; about
  20 for `KaneHome.tsx`; about 15 for the six imports and the shim's `useLocation`).

### 7a. `feat(pages): about, projects, experience and education`

- **Delivers:** a `Copied-from` commit with the four pages' closures (4, 5, 4 and 5 files: F35); `about.html`,
  `projects.html`, `experience.html` and `education.html`, each with its own title, description, canonical and Open
  Graph tags in the first HTML (the values Kane's `SEO.tsx` sets today); Vite inputs; the shared header and footer;
  the budget for every entry. Each entry takes Kane's fonts from the site (K16): its script imports 6a's
  `src/kane/fonts.ts`, and its HTML leaves out the Google lines the current `index.html` carries (`:53-55` at
  `6a54247`). The projects page shows whatever pictures `main` has when 7a is built: 13 changes seven of them later,
  under the same file names, so the page needs no change for it. The card of `Claritas.webp` keeps its video demo,
  hosted on another site, embedded as on the current site (K19), and 13 still covers its poster, that picture. Nobody
  has watched the video, and it may show what 13 covers in the poster. Nobody watches it for 7a either: Kane chose to
  keep it as it is, not to keep it after a look.
- **Depends on:** 6b.
- **May touch:** `apps/portfolio/src/kane/**`, `apps/portfolio/about.html`, `apps/portfolio/projects.html`,
  `apps/portfolio/experience.html`, `apps/portfolio/education.html`, `apps/portfolio/public/**`,
  `apps/portfolio/vite.config.ts`, `apps/portfolio/scripts/**`.
- **Must not change:** `apps/portfolio/index.html`, `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/worker/**`,
  `apps/portfolio/ottabase/**`, `apps/portfolio/wrangler.jsonc`.
- **Verification:** CI and the copy check. Live: `/about`, `/projects`, `/experience` and `/education` each answer 200
  from static assets with their own tags in the first HTML (`curl`); shots against the current site as in 6; links
  between pages; theme and language carry across them; 6a's font grep and browser check on the four addresses.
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
  - The references left out (K17): `src/pages/ContactPage.tsx` is copied unchanged, then a hand-written commit removes
    its read of `references` (line 62 at `6a54247`) and its references section (lines 126 to 139), and the heading's
    three lines in `src/kane/i18n/strings.ts` (141, 388 and 666 at `6a54247`). Nothing else of the page changes.
- **Depends on:** 7a.
- **May touch:** `apps/portfolio/src/kane/**`, `apps/portfolio/contact.html`, `apps/portfolio/404.html`,
  `apps/portfolio/vite.config.ts`, `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/worker/**`,
  `apps/portfolio/package.json`, `pnpm-lock.yaml`, `apps/portfolio/scripts/**`.
- **Must not change:** `apps/portfolio/ottabase/**`, `apps/portfolio/wrangler.jsonc`, `apps/portfolio/db/**`.
- **Verification:** CI and the copy check; 6a's reference check, run on this branch, passes. Live, each `curl` with
  `-H 'Accept: text/html'`, as a browser sends (6a's live check says why): `curl -s -o /dev/null -w '%{http_code}'` on
  an unknown path prints 404 and the body is Kane's 404; `/admin` and `/login` answer 200 with the framework shell;
  the contact form, submitted with the network intercepted, builds the EmailJS request; no email is sent.
- **Leaves:** unknown blog posts (8a).
- **Size:** about 350 (estimate).

### 14. `feat(home): the lit stack in the hero`

- **Delivers:** the first half of Kane's choice K21, Lumen Stack: the hero's "Explore the stack" scene, lit.
  - **From the sample.** The builder starts from `samples:1-lumen-stack/lumen-stack.patch`, made against `main` at
    `343f25e`. It applies unchanged to `bc841538` (`git apply --check`) and touches four files under
    `apps/portfolio/src/kane/`: `components/HeroSection.tsx`, `components/stack/StackScene.tsx`,
    `components/stack/stackRenderer.ts` and `index.css`. Brought onto the branch with `git apply`, it is a
    hand-written commit, since no public commit holds it; the shortcuts below are replaced in commits of their own.
  - **What changes**, all inside the hero's card and around it: the four layers become dark glass slabs (a physical
    material with a clearcoat, lit by three.js's `RoomEnvironment`); their edges glow through a bloom pass
    (`UnrealBloomPass`), in the dark scheme only; a light follows the pointer and the stack leans toward it; particles
    in the four layer colours rise through the stage, faster while the page scrolls; the stage gets a gradient
    background and the card a soft halo in the layer colours behind it (CSS, still); the floating layer labels sit on
    opaque pills in full ink. The light scheme is quieter than the dark, since bloom does nothing on white
    (`samples:report.md`, "What I could not make look right"); Kane chose from stills in both.
  - **What stays as it is:** every word and link of the page; the hero's text and layout; the card's size and place
    (a new wrapper takes its `lg:col-span-5`); the SVG poster (`StackPoster`); the Pause button and what it stops; the
    scene's gate (`canRunScene`) and its loading after the `load` event (`whenIdleAfterLoad`); the adaptive pixel
    ratio and its caps (1.75, and 1.5 in the compact path); the stops off screen and in a hidden tab; every other
    section and page. No package is added: the passes and the environment are three's own `examples/jsm` modules,
    imported as `RoundedBoxGeometry` already is (`stackRenderer.ts:36`). The `postprocessing` package the report
    would prefer is not installed.
  - **Bytes.** The samples measured the home page's first load at 181,080 bytes gzipped, 333 over `main`'s 180,747 at
    `343f25e`, against C13's 192,081. CI measures `main` at `bc841538` at 184,309 (`index.html`, in the budget step of
    [this run](https://github.com/KaneNguyen03/kanenguyen-site/actions/runs/50460393290)), so about 184,650 is
    expected, and 7b may move it. After first paint, the stack's chunk, which holds three.js: 145,190 bytes gzipped
    against 137,435, 7,755 more (the bloom passes, the environment and the physical material). Three.js and the new
    rendering code (the passes, the environment, the particles) stay in that chunk, requested after first paint and
    only when the gate lets the scene run, as today; the rest (the stylesheet's rules, the wrapper, the pills) is the
    333 bytes in the entry. CI's budget step holds the entry, unchanged. If the build cannot stay within 192,081, the
    builder stops and tells the coordinator: the budget is not raised in this entry.
  - **Reduced motion:** the poster, as today; three.js is not requested. **No WebGL**, or a gate that says no (data
    saver on, 2 GB of memory or less, two cores or fewer, or WebGL2 only with a major performance caveat): the
    poster. **Off screen** (beyond 80 px) and **in a hidden tab:** nothing is drawn; back on screen, it resumes. The
    Pause button stops the loop, particles included, so motion that starts by itself keeps its pause control (WCAG
    2.2.2). **A phone**, or any screen 767 px wide or less or with a coarse pointer: the compact path, with no bloom,
    480 particles (1,800 otherwise) and a pixel ratio of at most 1.5; at 390 px the card is below the fold, as today.
    A lost context: the existing teardown, back to the poster.
  - **Contrast and layout.** The text over the scene is the card's own: the floating labels, now on pills, and the two
    buttons at its foot, on 85 % paper, as today. The card is opaque, and the halo behind it does not
    move. The samples measured 617 texts at six places in both schemes, and none fell below
    4.5:1 where `main` was at or above it. CLS was about 0.0161 at 1440 px, the early shifts `main` has, and 0 at
    390 px: nothing shifts when the scene starts.
  - **Prototype shortcuts to replace**, found in the patch:
    - on teardown, the composer and the bloom pass are disposed but the `OutputPass` is not
      (`EffectComposer.dispose()` frees its render targets and copy pass only): dispose it too;
    - in `HeroSection.tsx`, the card's markup is not re-indented under its new wrapper: indent it as the file is, in
      a commit that changes whitespace only (`git show -w` of it shows no change);
    - in the dark scheme the scene draws through `EffectComposer` into a half-float target, but
      `compileAsync(scene, camera)` (`stackRenderer.ts:740`) warms its programs for the canvas only. In three.js r187
      a program's key holds the tone mapping and the output colour space, which differ for a render target
      (`src/renderers/webgl/WebGLPrograms.js:120`, `:183-185`, `:217`), so the first composer frame compiles the
      tone-mapped materials again, and the passes' shaders, at once: when the scene starts in the dark scheme, and at
      the first switch from light to dark, a click. Warm the composer path before `ready`: compile with the target
      bound, or render once into it before the canvas fades in. This is reasoned from three.js r187's source, not
      measured; check 8 measures it.

    Kept on purpose: the `data-scene` and `data-state` attributes the patch adds to the scene's element, which the
    checks below read.
  - **What the samples could not test.** No graphics card is on the build server: the samples drew WebGL in software
    (SwiftShader), at 0.7 to 1.3 frames a second for this scene, so smoothness could not be judged, and the bloom pass
    is the costliest thing any sample draws per pixel. The builder measures instead, in the same headless browser and
    against the parent's scene at the same size and scheme, the draws per frame and the time per frame (check 8).
    Kane checks the rest on his own devices once the site is live (11), as for 6a: smoothness at his display's rate on
    a real graphics card, the bloom in the dark scheme most of all; his phone, with touch and the compact path; Safari
    and Firefox, since the samples ran Chromium only; a high-DPI screen. Until then they are listed as not verified.
- **Depends on:** 7b. **Runs beside:** none.
- **May touch:** `apps/portfolio/src/kane/components/HeroSection.tsx`, `apps/portfolio/src/kane/components/stack/**`,
  `apps/portfolio/src/kane/index.css`.
- **Must not change:** every other path: the words (`apps/portfolio/src/kane/data/**`,
  `apps/portfolio/src/kane/i18n/**`), the pictures (`apps/portfolio/src/kane/assets/**`), the HTML entries,
  `apps/portfolio/vite.config.ts`, the budget script (`apps/portfolio/scripts/**`), `apps/portfolio/package.json`
  and `pnpm-lock.yaml` among them.
- **Verification:**
  - CI, with the budget step's lines for every page in the comment; the size count.
  - **The three.js checks**, which 15a and 15b run too, each on its head against its parent. Each build
    (`pnpm otta build portfolio`, the parent's kept in a scratch folder made with `mktemp -d` before the head is
    built, and removed by its exact path at the end) is served by `wrangler dev --assets <its dist>`, as the app's
    `preview` script serves one, each on its own port. The browser is the samples' harness, `samples:tools/`
    (`shoot.mjs`, `contrast.mjs` and their plans), with `playwright-core` 1.57.0 and `chromium-headless-shell` build
    1200, drawing WebGL with SwiftShader: an install the builder's brief and the reviewer's both name, in a container
    they name, as for 6a's headless browser and 13's tool. The build server has two cores, which the stack's gate
    refuses (`StackScene.tsx:13`), so the harness tells the page it has eight; nothing else is emulated.
    - The harness lacks some of what the checks ask, so the builder copies `samples:tools/` into its scratch folder
      and adds it there: each request's start against `loadEventEnd`, place by place; reduced motion in both schemes;
      a switch of language; draws counted over the same window as frames; long tasks from the stack chunk's request
      until `live`, and after a switch from light to dark; the textures' sizes; check 3's assertion; one plan with
      both scenes, which gives each an on-screen and an off-screen place (the stack's off-screen place at Selected
      Work, the gallery's at the top) and the gallery's timing in check 4. The copy and its diff against
      `samples:tools/` go in the coordinator's evidence folder for the pull request; the reviewer reads that diff and
      runs the same copy.
    - 14's parent has no `data-scene`, so checks 4, 5 and 8 use places both builds have: the stack is
      `section[aria-labelledby="hero-title"] canvas`, as `samples:tools/plans/main.mjs` finds it, its draws are
      counted under that section's key on both builds, and `contrast.mjs` waits until that canvas is shown (computed
      opacity 1), not on `[data-scene]`. That wait is the stack's. For 15b's gallery, whose parent has the stage,
      `contrast.mjs` also waits on `[data-scene]`, and more strictly than the samples' wait, which holds only until
      the stage leaves `poster` and goes on when it runs out: at each place where the stage is in view, it waits until
      the stage's `data-state` is `live` on the head, and its canvas shown (computed opacity 1), or `still` on the
      parent. A wait that runs out (90 seconds) fails that place, never measures it over the 2D stage. At 390×844 the
      only scene is the stack.
    - The builds, both `wrangler dev` servers and the browser run in the one container the briefs name, as the
      samples ran, so the harness reaches the servers at `127.0.0.1`.
    - Every figure goes in the comment, the parent's beside the head's; the stills and captures go in the evidence
      folder, and the comment names each file ([rules](rules.md#evidence)). SwiftShader's frame rate moves with the
      build server's load, so counts of draws are compared as 0 or above 0, never as numbers.

    1. **After first paint.** At 1440×900, in each scheme, every script and stylesheet the page requests, with its
       start against the navigation's `loadEventEnd` (`performance.getEntriesByType`): each chunk that holds
       three.js, the stack's and the gallery's starts after `loadEventEnd`. The gallery's (15b) is not requested at
       the top of the page, and is once Selected Work is within a screen; at 390×844, with reduced motion, and on a
       touch tablet (15b's verification), never.
       Each chunk loaded after first paint, with its gzipped size.
    2. **Reduced motion** (`reducedMotion: 'reduce'`): a still at 1440×900, at the top and at Selected Work, in each
       scheme; no chunk that holds three.js is requested, and nothing is drawn in 2 seconds at either place.
    3. **No WebGL** (the harness's `getContext` answers `null` for WebGL). Asserted: the scene's `data-state` is
       `still`; the computed opacity of the poster (14) or of the stage's active picture (15a, 15b) is 1, and that of
       the scene's canvas, where it has one, is 0; no error in the console.
    4. **Stops.** The harness counts draws: it wraps `drawArrays`, `drawElements` and their instanced forms on both
       WebGL prototypes, and counts them by scene, keyed as above. In 2 seconds, at 1440×900 and at 390×844: on
       screen, above 0; off screen, 0; in a hidden tab, 0 (the harness sets `document.hidden` and sends
       `visibilitychange`, since a headless page is never hidden); visible again, above 0 for the stack. The gallery
       (15b) draws only after something moves, and stops after a number of frames, which in software takes seconds:
       its "on screen" is counted within 2 seconds of a scroll or a mouse move over it; "while nothing moves", after
       the last one, 2-second windows are counted until one shows 0, for at most 60 seconds.
    5. **Contrast.** `contrast.mjs` at the samples' six places (the first screen, the hero scrolled, two places in
       Selected Work, the ship loop, the credentials), in each scheme: it reads each visible text's colour, hides the
       text, and takes the worst pixel behind it. On the head, every text the entry adds or restyles, and every text
       at 4.5:1 or more on the parent, is at 4.5:1 or more. Texts are paired as `contrast.mjs` keys them, by line box
       and its first 40 characters; a text found on the head only is one the entry adds, such as Poke Life v2's card
       on 15a's stage. In 15b that card's text is drawn into the scene's texture, which check 5 cannot read: 15b
       measures it another way (its "Contrast and layout"). The number of texts, and every text under 4.5:1 on either,
       go in the comment.
    6. **Layout shift.** The `layout-shift` entries without recent input, at 1440×900 and at 390×844, in each scheme,
       the page scrolled to each scene's place right after `load` and recorded until 5 seconds past the scene's first
       frame after `live`; at the gallery's places (1440×900, below), 3 seconds at each, on the head once its gallery is
       `live`, on the parent at once, its stage staying `still`. On the head, no entry of 0.001 or more starts after the
       first scene chunk is requested, and none from the scroll to Selected Work on. Each build's CLS goes in the
       comment, the parent's beside the head's, but does not decide: `main` has a shift of about 0.0158 between about
       165 and 664 ms, inside the static boot markup and before any chunk, which some runs record and others miss, on
       either build. It is a known flake, not a finding; a second early shift, about 0.0003, moves from run to run and
       stays under 0.001.
       - **The stage's own place** (15b, at 1440×900 in each scheme). Chromium reports no entry when a `position:
         sticky` box moves at its own place, though it reports a box moved inside one, so the entries cannot see the
         stage itself. At Selected Work's heading (12 % of a screen below the top), where the stage sits at its natural
         place, and with each project's text at mid-screen (the stage stuck at its sticky `top` at the second and third,
         at its column's floor at the fourth), the harness reads the stage's box (`getBoundingClientRect()` of
         `[data-scene="gallery"]`) two frames after the scroll and 3 seconds later. On the head it first scrolls to the
         heading and waits there for the stage's `data-state` to be `live` (a wait that runs out, at 90 seconds, fails
         it), and only then scrolls to each place, the heading again included, and reads. Asserted, within 0.6 px: its
         height is 68 % of the screen's; its top is where its own CSS puts it, the top of its column's content box while
         that is at or below its sticky `top`, otherwise the smaller, nearer the top of the screen, of that `top` and
         the column's content bottom less its height; and its box is the parent's at the same place. 15a's review
         measured the stage's own place and height this way, in the light scheme: they pass on 15a's head, and fail
         15a's red run 3 as this plan wrote it, 40 px off at the heading and at the first project, where the entries
         showed nothing.
    7. **Captures** against the parent, the current home page: 1440×900 and 390×844, light and dark, English and
       Vietnamese, at the top and at Selected Work. 14 differs only inside the stack's card and its halo; 15a and 15b
       only inside Selected Work at 1440, and not at all at 390, apart from the live stack's own motion in its card.
    8. **What a graphics card would show, measured instead:** for each scene, the draws per frame (the draws over the
       frames `requestAnimationFrame` gives in the same 2 seconds) and the time per frame as a ratio to the parent's,
       at the same place, size and scheme (for 15b's gallery, the parent's 2D stage); the long tasks from the stack
       chunk's request until `live`, and after a switch from light to dark, head against parent; for 15b, each
       texture's width and height, and its memory with mipmaps (width × height × 4 × 4/3).
  - **Red runs**, each a change made locally and never committed, shown failing in the comment, then undone with
    `git checkout -- <file>`: the renderer imported statically instead of with `import()`, so check 1 sees three.js
    before `loadEventEnd` and the budget step fails; `reduceMotion` taken out of the gate in `StackScene.tsx`, so
    check 2 sees three.js requested; `setStill(true)` taken out of `StackScene.tsx`, so `data-state` stays `poster`
    and check 3 fails; the scene's `IntersectionObserver` no longer stopping it, so check 4
    counts draws off screen; the labels' text in the pills' own colour (`text-paper`), so check 5 lists them; a 40 px
    block added above the card once the scene is live, so check 6 sees a shift after the chunk's request.
- **Leaves:** the project gallery (15a, 15b); Kane's look on his own devices (11).
- **Size:** about 620 by the count: the patch's 367 (298 added and 69 removed, by `git apply --numstat`), about 240
  for the card's re-indent (its 119 lines, each counted once removed and once added), the dispose, and about 10 for
  warming the composer. Above 600, the body gives the reason ([rules](rules.md#size)): the re-indent is whitespace
  only, which `git show -w` shows; without it, about 380.

### 15a. `feat(home): Selected Work on a sticky stage beside its texts, on a desktop`

- **Delivers:** the first half of Depth Gallery (K21): the section's layout on a desktop, and its stage in 2D.
  - **From the sample.** `samples:3-depth-gallery/depth-gallery.patch`, made against `343f25e`, applies unchanged to
    `bc841538`; on top of 14 only `index.css` does not apply, and its three hunks go in by hand beside 14's. This
    entry takes the patch without its three.js part, which 15b adds, in a hand-written commit:
    - `components/HomeProjectTeaser.tsx`: the row's text moves into a `WorkText` component, its markup unchanged. At
      1024 px and wider, without reduced motion (read with `matchMedia` before the first paint), the section renders
      `WorkGallery`; otherwise today's rows (`WorkRow`), unchanged.
    - `components/gallery/WorkGallery.tsx`, without its scene (no canvas, no `import("./galleryRenderer")`, no
      gate; the item type the patch declares in `galleryRenderer.ts` is declared here until 15b): the four project
      texts in a column, 5 of 12, each in a block at least 68 % of the screen high, and beside them, 7 of 12, a sticky
      stage 68 % of the screen high. It shows the picture of the project whose text is at mid-screen, cross-fading as
      the next one gets there, and a counter, `01 / 04`, in `--muted`; the active text's own counter turns to the
      accent colour. The stage carries `data-scene="gallery"` and `data-state="still"` until 15b, so the harness,
      which waits for a scene to be `live` or `still`, does not wait on it.
    - `index.css`: `--gallery-hi` and `--gallery-lo` in both schemes, and `.gallery-stage`.
  - **What changes:** on a desktop, Selected Work's layout: the stage, and the section about 0.8 of a screen longer
    (`samples:report.md`). The stage is hidden from assistive technology (`aria-hidden`, each picture `alt=""`):
    today three rows' pictures have the project's title as their `alt`, and Poke Life v2's card shows its title and
    period as text; in the gallery each title is read once, from its heading, and each period from its text.
  - **What stays as it is:** the words, the links and their order in the text column; the section's heading and its
    two links to `/projects`; the layout below 1024 px and with reduced motion; every other section and page.
  - **The pictures, and 13.** The stage shows the four projects the teaser features (`FEATURED`,
    `HomeProjectTeaser.tsx:13-18`): B-eInvoice (`beinvoice.webp`), Neon Arcade (`neon-arcade.webp`), Moon Rabbit Tea
    Garden (`moon-rabbit-tea-garden.webp`), and Poke Life v2, which has no picture and gets the card the rows draw
    (`ProjectPlaceholder`). None of the three pictures is one of the seven 13 covers: 13 lists all three among the
    pictures that show no one else's detail. So the gallery shows the same before and after 13, in 15a and in 15b.
    It shows each from the same built file the rows use (`project.image`), and adds, copies or resizes no picture, so
    13's check of the build is unchanged. 13 changes files only, each keeping its name, format, width and height, so
    a picture of the seven that `FEATURED` came to name would show covered, with no change to the gallery.
  - **Bytes.** With the whole gallery, the samples measured a first load of 182,180, 1,433 over `main`'s at
    `343f25e`: `WorkGallery` and the teaser's change are in the entry, and 15a carries most of that. With 14, about
    186,100 is expected against 192,081. The budget step holds the entry, unchanged, and the builder stops as 14 says
    if it does not. Nothing new loads after first paint.
  - **Reduced motion, phones and tablets** (under 1024 px): today's rows. **Contrast:** the texts sit on the page's
    paper beside the stage, never over it; the stage's counter is in `--muted`, which the samples chose for contrast.
    **Layout:** it is chosen before the first paint, the stage has a fixed height, and its pictures fill it without
    changing its size, so nothing shifts as they load or cross-fade.
  - **Prototype shortcuts:** none found in this half.
  - **What the samples could not test:** a screen reader on the gallery's layout. The builder compares instead the
    accessibility tree of Selected Work at 1440×900 in each language (Playwright's `ariaSnapshot()` of the section),
    the parent's and the head's: the same headings, texts and links in the same order; gone are the three pictures'
    `alt` text and the title and period on Poke Life v2's card, which the stage hides. A screen reader stays
    unverified: Kane checks it on his own devices once the site is live (11).
- **Depends on:** 14. **Runs beside:** none.
- **May touch:** `apps/portfolio/src/kane/components/HomeProjectTeaser.tsx`,
  `apps/portfolio/src/kane/components/gallery/**`, `apps/portfolio/src/kane/index.css`.
- **Must not change:** every other path, as 14 lists them, and the stack's files.
- **Verification:** CI and the size count; 14's three.js checks, with the stage in 2D: check 3 shows it at once;
  check 4's results for the stack match the parent's (0 where the parent's are 0, above 0 where they are above 0);
  check 1 lists no new chunk; the accessibility tree above. Its red runs: the stage's pictures kept at opacity 0, so
  check 3 sees no picture; the stage's counter in the stage's own colour (`--gallery-lo`), so check 5 lists it; a
  40 px block added above the stage once the stage is in view, so check 6 finds the stage off its own place, which
  its layout-shift entries cannot see: on 15a's still stage, the own place and height of check 6's "The stage's own
  place" only, read at once, with no `live` to wait for and no parent's stage to compare; a project's heading taken out
  of the text column, so the accessibility tree differs from the one predicted.
- **Leaves:** the three.js scene on the stage (15b).
- **Size:** about 255: the teaser's 145 (89 added and 56 removed, most of it the text moved into `WorkText`),
  `WorkGallery` without its scene about 100, the stylesheet's 8.

### 15b. `feat(home): the project gallery in three.js on that stage`

- **Delivers:** the rest of Depth Gallery (K21), from the same patch: `components/gallery/galleryRenderer.ts`, and
  `WorkGallery`'s scene; and, outside the patch, a coarse pointer kept out of 15a's gallery query.
  - **What changes:** when the stage comes within a screen (an `IntersectionObserver` with a 100 % margin) and the
    stack's gate lets a scene run, after the `load` event and an idle moment (`whenIdleAfterLoad`), `WorkGallery`
    imports `./galleryRenderer`. The four pictures hang as planes at different depths, in a dark room, or a pale
    gallery in the light scheme, each with a glow from its own colours and a faint reflection on the floor. The
    camera glides along a curve to the project whose text is at mid-screen, so the next picture is always half in
    view; the picture in focus turns toward a mouse pointer and catches a sheen (not the card, below); the others
    recede. 15a's 2D stage stays under the canvas until the scene is ready, and comes back if the scene fails or loses
    its context. `StackScene.tsx` exports `canRunScene` and `whenIdleAfterLoad`, as the patch does, so both scenes
    share one gate and one loading time. A touch tablet 1024 px or wider, which 15a gives the 2D stage, gets today's
    rows again (below).
  - **What stays as it is:** everything 15a keeps. The texts stay in normal flow, so keyboard focus, screen readers
    and links work as in 15a.
  - **Bytes.** After first paint, the samples measured three.js moved into a chunk of its own that both scenes share,
    134,191 bytes gzipped; the stack's chunk, 6,015; the gallery's, 3,826, requested only when Selected Work is near,
    and never below 1024 px, on a touch tablet or with reduced motion: 144,032 against 137,435, 6,597 more. With 14's
    7,755, about 151,800 after first paint is expected; nobody has built the two together, so the comment gives the
    pair's own figures. First load: the rest of the sample's 1,433, the scene's loading code in `WorkGallery`, about
    186,100 with 14. Three.js and the renderer stay out of the entry, requested after first paint; the budget step
    holds the entry, unchanged, and the builder stops as 14 says if it does not.
  - **Reduced motion, phones and tablets,** touch tablets 1024 px and wider among them: today's rows; the gallery's
    chunk is never requested, and a phone gets 14's compact stack. 15a's `GALLERY_QUERY` (`HomeProjectTeaser.tsx`) has
    no pointer term, so a touch tablet 1024 px or wider gets its stage, at 1280×800, 1366×1024 and 1024×1366 alike. 15b
    adds `and (not (pointer: coarse))` to it, its one change in that file: a coarse pointer gets the rows, as 14's stack
    takes its compact path for one (`StackScene.tsx:126`), so both scenes take the same pointers for touch. Under
    Playwright, the harness's desktop answers `pointer: fine` and its emulated tablets `pointer: coarse`, so the first
    gets the stage and the others the rows. The query works in every browser at or above the site's floor (Tailwind
    4's Chrome 111, Safari 16.4 and Firefox 128); one too old to parse `not` there reads the whole query as false, and
    shows the rows. **No WebGL**, a gate that says no, or a renderer that cannot start: the 2D stage. **Off
    screen, in a hidden tab, and whenever nothing moves:** nothing is drawn; it wakes on scroll, a mouse move or a
    change of scheme. Its motion follows only the visitor's own scroll and pointer and settles within about a second, so
    it starts nothing by itself that would need a pause control.
  - **Memory:** three pictures as full-size textures and the card's 1600 × 1000 canvas, with mipmaps: about 26 MB of
    GPU memory (`samples:report.md`).
  - **Contrast and layout:** as in 15a, the project texts sit beside the stage. The one text over the scene is the
    stage's counter, in `--muted`, which check 5 measures over the live canvas. The one text in it is Poke Life v2's
    card, painted into its texture in `--ink` and `--muted` on `--paper-2`, which check 5 cannot read. With no sheen
    on the card (below), the scene draws the card in focus as painted: its period is `--muted` on `--paper-2`, 7.3:1
    in the dark scheme and 7.6:1 in the light, and its title `--ink` on it, 17.9:1. Measured instead of by check 5,
    in each scheme, with the card in focus: a capture of the stage with the pointer at its centre, and one with the
    pointer 12 px in from its top-left corner (inside the rounded corner), each taken once the gallery's draws have
    stopped (a draw counted after the last scroll or pointer move, then two empty 2-second windows in a row, as
    check 4 counts them, at most 60 seconds) and with the scene asserted live then, read the median
    of a patch of the card's bare paper as `--paper-2` and the core of the title's strokes as `--ink`, each within 3
    of 255 per channel. Out of focus the
    card recedes and greys with the other planes, as in the sample, and is not measured. The canvas fills the stage's
    fixed box, so nothing shifts when the scene starts; check 6 asserts the stage's own place.
  - **Prototype shortcuts to replace**, found in the patch:
    - four fixed places: `SPOTS` holds four, and the planes, the camera's curve and its last stop
      (`SPOTS.length - 1`) come from it, not from the items. A fifth featured project would get no plane, and the
      scene would never go live: `total` counts every item with a picture, but only four places load one, so
      `loaded === total` never holds. With fewer than four the camera stops short of the last place, whose empty
      plane stays in view beyond the last project. The places, the curve, the last stop and `total` follow the
      planes built, one per item;
    - a picture that fails to load is counted as loaded and leaves its plane empty, while the 2D stage is hidden
      under the live canvas: it gets the typographic card, as a project without a picture does;
    - the card's text is drawn once, from the items the scene was built with, and `WorkGallery` rebuilds the scene
      only when `itemKey` (each item's `image ?? title`) changes, which a switch of language does not. So after a
      switch, Poke Life v2's card keeps the old language's period ("2026 (in progress)" against
      "2026 (đang phát triển)") until the page reloads: repaint the card when an item's text changes. Keying the
      scene on the period instead would rebuild it on the same `<canvas>`, whose context the old renderer's
      `dispose()` has lost on purpose (`forceContextLoss()`): three.js r187 then throws on it
      (`WebGLCapabilities.js:59`), `createGallery` returns `null`, and the stage falls back to 2D after every
      switch. A scene rebuilt for any reason gets a fresh `<canvas>` element, as `StackScene` gives its own with
      `canvasKey`. Check 7's capture after a switch, asserted live, fails either fault;
    - `paintPlaceholder` draws the card's title on one line at 170 px with no fitting: "Poke Life v2" fits, but
      "Moon Rabbit Tea Garden" would overflow the card when the fix above sends a failed picture there. Fit the title
      to the card;
    - the pointer-led sheen is added to every plane in focus, the card's too (`tex += sheen * uSheenAmt * uFocus`, in
      linear light, 0.2 in the dark scheme and 0.14 in the light). From those values, R4 of pull request #12's
      re-review computed the card's period in `--muted` at 2.8:1 in the dark scheme and 4.4:1 in the light with the
      pointer at the stage's top-left, a few characters in, and at 2.4:1 and 3.8:1 at the sheen's peak, its title in
      `--ink` at 4.1:1 at the peak in the dark. At the period's first characters this plan computes about 2.6:1 and
      4.2:1. The card gets no sheen; the three pictures keep theirs.

    Kept on purpose: `data-scene` and `data-state` on the stage, which the checks read.
  - **What the samples could not test:** as for 14, the scene on a graphics card, measured instead by check 8; and
    the two scenes on one page, first built here. Kane, on his own devices once the site is live (11): the camera's
    glide and the pointer at his display's rate, with both scenes on the page; Safari and Firefox; a high-DPI screen;
    a touch tablet, which gets today's rows;
    a screen reader, which stays unverified until then.
- **Depends on:** 15a. **Runs beside:** none.
- **May touch:** `apps/portfolio/src/kane/components/gallery/**`,
  `apps/portfolio/src/kane/components/stack/StackScene.tsx`,
  `apps/portfolio/src/kane/components/HomeProjectTeaser.tsx`.
- **Must not change:** every other path, as 14 lists them, `index.css` among them; in `HomeProjectTeaser.tsx`,
  anything but `GALLERY_QUERY`.
- **Verification:** CI and the size count; 14's three.js checks, all of them, with both scenes on the page; 15a's
  accessibility tree, again. In check 7, Poke Life v2's place is also captured after a switch from English to
  Vietnamese, once the gallery's draws have stopped (a draw counted after the switch, then two empty 2-second
  windows in a row, as check 4 counts them, at most 60 seconds), with the scene
  asserted live then (the stage's `data-state` is `live` and its canvas at computed opacity 1): its card shows the
  Vietnamese period. The query, logged on each build with `matchMedia`, in each scheme: at 1440×900 with no
  emulation, the head's `GALLERY_QUERY` matches, or the builder stops and tells the coordinator, since no gallery
  check could run; on an emulated touch tablet at 1280×800 (Playwright's `isMobile` and `hasTouch`), scrolled
  through Selected Work, the head shows today's rows, with no `[data-scene="gallery"]`, and requests no gallery
  chunk, where the parent shows the stage. The card's contrast, measured as "Contrast and layout" says, in each
  scheme. The shortcuts' fixes, each shown in the comment: with the harness aborting one picture's request
  (`page.route`), the scene goes live and that picture's plane shows the card, its title within the card; on a
  scratch change, never committed, `FEATURED` with three and with five items: the scene goes live, each item has
  its plane, and the camera stops at the last. Its red runs, on the gallery's scene: `galleryRenderer` imported
  statically (check 1 and the budget step); `GALLERY_QUERY` without its reduced-motion part, so check 2 sees the
  gallery's chunk requested; the stage's pictures kept at opacity 0 when the scene is not live, so check 3 sees no
  picture; its stop when nothing moves and its `IntersectionObserver`'s stop both taken out, since either alone stops
  it, so check 4 still counts draws after 60 seconds idle, and off screen; the stage's counter in the stage's own
  colour, so check 5 lists it over the live canvas; a 40 px block added above the stage, in its column, once the
  scene is live, so check 6 finds the stage 40 px below its own place and the parent's at the heading and at the
  first project, where the entries see nothing; the scene keyed on the period and rebuilt on the same `<canvas>`,
  so check 7's capture after the switch finds the stage `still`; the card's sheen kept, so its capture reads the
  paper off `--paper-2` in the dark scheme and the title's strokes off `--ink` in the light; `GALLERY_QUERY` without
  its pointer part, so the touch tablet gets the stage and requests the gallery's chunk.
- **Leaves:** Kane's look on his own devices (11).
- **Size:** about 595: the renderer's 485, `WorkGallery`'s scene about 60, the two exports' 4 (2 added and 2
  removed), about 45 for the shortcuts, and the query's 2 (1 added and 1 removed). Near the guide's limit; above
  600, the body gives the reason.

### 8a. `feat(blog): list and post pages in Kane's look, reading the blog API`

- **Delivers:** `blog.html` and `blog-post.html` in Kane's look, from his current blog pages; they read
  `/api/blog/posts` and `/api/blog/posts/by-slug/<slug>?lang=<en|vi>` and render with `@ottabase/ottarenderer`,
  restyled by a stylesheet scoped to the post body, without the framework's global styles (F19). The Worker serves the
  two documents at `/blog`, `/vi/blog`, `/blog/<slug>` and `/vi/blog/<slug>` (K12); an unknown or unpublished slug, or
  a Vietnamese address for a post with no translation, gets `404.html` with status 404. The post page shows the author's
  name from the post's author record, or from its `meta.byline` when it has none. A writer post's author is the agent's
  user record (K29, 9a), so it shows that record's name.
- **Depends on:** 15b.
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
  `blog.html` and `blog-post.html` are in its "May touch" because the static assets answer `/blog` and `/blog-post`
  before the Worker runs, and `apps/portfolio/wrangler.jsonc` has no `run_worker_first`
  ([#19's second review](https://github.com/KaneNguyen03/kanenguyen-site/pull/19#pullrequestreview-6478512275), N4;
  [#20](https://github.com/KaneNguyen03/kanenguyen-site/pull/20), `Scope`); the coordinator allowed both while 8b was
  built.
- **Depends on:** 8a.
- **May touch:** `apps/portfolio/worker/**`, `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/public/**`,
  `apps/portfolio/src/kane/**`, `apps/portfolio/blog.html`, `apps/portfolio/blog-post.html`.
- **Must not change:** `packages/**`, `apps/portfolio/ottabase/**`, `apps/portfolio/wrangler.jsonc`.
- **Verification:** CI, with a test per tag and language. Live: `curl` the first HTML of `/blog/<slug>` and
  `/vi/blog/<slug>`; each has its language's tags and `<html lang>`, and the two point at each other.
- **Leaves:** diagrams, images and the old posts (8c); sitemap and feeds (8d).
- **Size:** about 350 (estimate).

### 16. `feat(blog): paging on the blog lists`

- **Delivers:** the lists at `/blog` and `/vi/blog` reach every published post. Today the page asks the API for the
  newest 50, its page size, and reads nothing of the answer's `pagination` (`total`, `totalPages`)
  (`apps/portfolio/src/kane/pages/BlogPage.tsx:15`): from the 51st post on, the oldest drop off the list without a
  word, though each still answers at its address
  ([#19's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/19#pullrequestreview-6476821773), S5).
  The page reads `pagination`, and while a page is left, a button under the list, in the page's language, loads the
  next page and adds its posts to the list. The list keeps its one address in each language, so its first HTML (8b)
  and the sitemap (8d) do not change. The tag row and its filter cover the posts loaded so far, as they cover the 50
  today; a protected post stays out of the list (C27).
- **Depends on:** 8b. **Runs beside:** 17.
- **May touch:** `apps/portfolio/src/kane/**`.
- **Must not change:** `apps/portfolio/*.html`, `apps/portfolio/worker/**`, `apps/portfolio/cloudflare-worker.ts`,
  `apps/portfolio/ottabase/**`, `packages/**`.
- **Verification:** CI, with a test that the page asks for a next page only while `pagination` says one is left, and
  that it adds that page's posts. Live, with 51 posts published locally in both languages: `/blog` and `/vi/blog` each
  show 50 and the button; one press shows 51 and no button; with 50 posts there is no button. A red run: the button's
  condition made always false, so the test fails.
- **Leaves:** a list filtered by tag through the API; diagrams, images and the five posts (8c).
- **Size:** about 100 (estimate: the page's change, the button's words in both languages, the test).

### 17. `docs(plan): the scan's own weak points`

- **Delivers:** `site/checks/scan.sh` closes the gaps the two reviews of
  [#21](https://github.com/KaneNguyen03/kanenguyen-site/pull/21) found, each with a case in `site/checks/test.sh` that
  goes red without its fix:
  - from [#21's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/21#pullrequestreview-6480292525),
    its fourth Note (N4), each as it was before #21: a failing `git` step ends in no output; a run from a subfolder
    reads no added line, since `lines()` reads `-- "$f"` from the working folder; a type change, such as a symlink
    replaced by a file, is not read, since the diff is filtered to `--diff-filter=AM`;
  - from [#21's second review](https://github.com/KaneNguyen03/kanenguyen-site/pull/21#pullrequestreview-6480773156):
    the guard before the lockfile filter, `grep -q ^`, counts a blank line, so a base lockfile of blank lines only
    runs the filter (N2); the base lockfile is read twice, and a second read that fails after the first succeeded
    leaves the filter's `grep` with no patterns (N2). Neither of these two is reachable on GNU `grep`, which the
    scan runs on, on the build server and in CI. And four ways of widening the rule that no case catches (N1):
    the rule set by any trailer, not only `Generated-by`; `origin/main`'s tip in place of the merge base; a carriage
    return stripped before the comparison; the filter applied to a binary lockfile's `strings`. The review's cases K1
    to K4 catch them.
  - Where a fix changes what the scan does as the [rules](rules.md#evidence) describe it, their words change with it.
- **Depends on:** 2. **Runs beside:** 16.
- **May touch:** `site/checks/scan.sh`, `site/checks/test.sh`, `site/docs/rules.md`.
- **Must not change:** `site/checks/count.sh`, `site/checks/copy-check.sh`, `.github/workflows/**`, every other path.
- **Verification:** `bash site/checks/test.sh` passes in CI. On a scratch branch, `main`'s `scan.sh` fails each new
  case of a gap, and each widening of N1, made in the head's `scan.sh`, fails its case. The cases `main` has print
  what they print on `main`. `bash site/checks/scan.sh` on the branch prints nothing but a
  `merge commit, not allowed: <sha>` line for each merge GitHub's update made, which the
  [rules](rules.md#evidence) say how to read.
- **Leaves:** what the [rules](rules.md#evidence) say the scan does not catch.
- **Size:** about 150 (estimate: a few lines of the scan for each gap, and the cases).

### 8c. `feat(blog): diagrams, images, and the five existing posts`

- **Delivers:**
  - **Diagrams, drawn ahead (K27).** No Mermaid and no override of the code block: a diagram is a static picture,
    drawn before it lands and placed in the site. Three of the current site's posts have one,
    `event-driven-aws-sqs-lambda`, `rag-pipelines-langchain` and `nestjs-grpc-microservices` (each post's
    `architecture.diagram`, a Mermaid flowchart, in `src/data/blog.en.ts` and `blog.vi.ts` at `6a54247`); the other two
    have none. The builder redraws each with the diagram-design skill from the post's own diagram text, in English and
    in Vietnamese, each in Kane's light and dark themes: twelve SVG files,
    `apps/portfolio/public/diagrams/<slug>.<en|vi>.<light|dark>.svg`, served at
    `/diagrams/<slug>.<en|vi>.<light|dark>.svg`.
    - Three choices here are the coordinator's own, not put to Kane (K27's notes): the site gains no package for
      diagrams; a diagram is shown as a picture, an `<img>`, never as markup put into the page, so nothing in its file
      runs on the post; and a diagram fetches nothing from any other host. On the current site Mermaid draws it in the
      reader's browser and puts its markup into the page (`src/components/MermaidDiagram.tsx` at `6a54247`).
    - Its text is drawn by each reader's device, in the first font of the file's list that the device has: Geist, or
      Geist Mono for an arrow's label, which the site does not serve, so only a reader who has installed it sees it;
      otherwise the device's system UI font, or its monospace font for an arrow's label (`'Geist', system-ui,
      sans-serif` and `'Geist Mono', ui-monospace, monospace`). That is the coordinator's choice (coordinator). K16
      chose fonts served from the site over Google Fonts, so it rules out a font fetched from another host; it did not
      choose system fonts
      ([#27's re-review](https://github.com/KaneNguyen03/kanenguyen-site/pull/27#pullrequestreview-6491070342), R4).
      A picture shown as an image cannot load the site's own fonts. The skill's own files offer two font sources:
      `web`, a Google Fonts link, and `system`, which ships no font link and keeps each family stack ending in a generic
      family (its `references/style-guide.md`, "Font source"); its SVG export leaves out the `@import` and every
      `@font-face` with `--system-fonts` (its `references/export.md`). They give no way to use the site's own served
      fonts. So the twelve are drawn with the font source `system` and exported with `--system-fonts`. What follows:
      the pictures Kane saw (K28) were drawn on Linux, and on another system the letters differ in shape and a little in
      width. Whether a label can leave its box under another system's font is checked by the reviewer (below).
    - How a post shows one: an image block, by the image rule below (C10). Its `data.image` names the light file of
      the post's language, `/diagrams/<slug>.<en|vi>.light.svg`; the page finds the dark one by replacing that
      address's ending `.light.svg` with `.dark.svg`, shows the picture of the reader's theme, and changes it when the
      theme is switched.
    - How it shows on a wide screen (K28): centred in the column, and from 768 px up 1.25 times its drawn size, never
      wider than its column; below 768 px, at its drawn size where the column is wider than that, and fitted to the
      column where it is not, as at 390 px. One rule in `apps/portfolio/src/kane/post-body.css` makes it: from 768 px
      up, a diagram is 437 px wide, its drawn 348 px times 1.25 with its 1 px border. The centring applies to every
      image of a post, of which the five posts have none but the diagrams. A separate wide drawing for a desktop is
      entry 19.
    - Its text alternative, `data.alt`, is made from the post's own words, in the post's language: its summary line
      (`architecture.summary`), then each part's name and sentence from its list of parts (`architecture.components`),
      in order. No new sentence is written for it; the converter builds it from the data file.
    - The list of parts stays where the current site shows it. There a post with a diagram shows the diagram, and its
      list only when the diagram fails to draw (`src/components/MermaidDiagram.tsx:88-93`,
      `src/pages/BlogPostPage.tsx:107-115` at `6a54247`); a post without one shows its list. So the two posts without
      a diagram keep their list as a list block, and the three with one get the picture and no list: 8c adds no block
      that a reader of the current site does not see.
  - Images: `data.image` only, from the site's static assets (C10, R2).
    8a builds the renderer with its media library stubbed (`apps/portfolio/vite.config.ts:40`, `:46-48`;
    [#19's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/19#pullrequestreview-6476821773),
    departure 1 and N7): `useMediaLightboxRegistration` returns nothing, and the framework's image, media-embed and
    gallery renderers destructure what it returns
    (`packages/ottarenderer/src/components/AdvancedImage/AdvancedImage.tsx:43`,
    `packages/ottarenderer/src/components/MediaEmbed.tsx:38`,
    `packages/ottarenderer/src/components/MediaGallery.tsx:98`), so one of them given an image under the stub throws.
    8c looks at the stub again before a post shows an image. The three diagrams are the first images a post shows.
  - A checklist item that holds an unbroken URL still runs past the column at 390 px, to x = 462
    ([#19's second review](https://github.com/KaneNguyen03/kanenguyen-site/pull/19#pullrequestreview-6478512275), N1).
    Its one-line remedy, in `apps/portfolio/src/kane/post-body.css`:
    `.kane-post .otta-list--checklist .otta-list__text { flex: 1 1 0; min-width: 0 }`.
  - Every link in a post's body carries `rel="ugc nofollow noopener"` (K24): `PostBody` turns on the renderer's
    switch for content the site did not write (`ugc`, `packages/ottarenderer/src/OttaRenderer.tsx:21-25`). Today it
    does not, so a link carries `noopener noreferrer` only with `target=_blank`
    ([#19's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/19#pullrequestreview-6476821773), N8).
    The switch does not reach a heading's anchor: the framework's `Header` draws
    `<a className="otta-heading__anchor" href="#…">` with no `rel` (`packages/ottarenderer/src/components/Header.tsx:25`;
    [#23's re-review](https://github.com/KaneNguyen03/kanenguyen-site/pull/23#pullrequestreview-6485949023), N3). So
    `PostBody` uses the site's own heading, in `src/kane/`, whose anchor carries the same values, and "every link" holds
    for the anchor too.
  - A converter from the current site's `src/data/blog.en.ts` and `blog.vi.ts` to the blog's blocks, and its output as
    a generated import file: text unchanged, angle brackets escaped so `Partial<T>` survives, each diagram as the image
    block that names its picture and carries its text alternative, where it held `mermaid` code before K27, and the
    list of parts only in the two posts without a diagram (above). Each post
    keeps its current slug, so its `/blog/<slug>` link keeps working (K12), shows Kane as its author
    (K23), and carries the AI line (K13) in K26's words, in its language, with nothing after them: "Written by AI." in
    English, "Bài này do AI viết." in Vietnamese. Importing it into production is a runbook step (11).
- **Waits for Kane:** nothing at the head `a17be069`: O17 is answered there (K28). A commit after `a17be069` that
  changes how a diagram looks on a post (any of the twelve files, the rule in the post page's stylesheet, or how the
  page shows an image) is shown to him before the merge, as a row of Open for Kane, and the review waits for his
  answer; a commit that changes none of those needs no new look, and a merge of `main` is judged as K28's note says.
  O2, O3 and O13 are answered (K22, K23, K24), and so is the AI line on the five posts (K26).
- **Depends on:** 16.
- **May touch:** `apps/portfolio/src/kane/**`, `apps/portfolio/db/**`, `apps/portfolio/public/**`,
  `apps/portfolio/vite.config.ts`.
- **Must not change:** `packages/**`, `apps/portfolio/worker/**`, `apps/portfolio/ottabase/**`;
  `apps/portfolio/package.json` and `pnpm-lock.yaml`, since no item of the entry adds a package.
- **Verification:** CI; the reviewer re-runs the converter on the parent commit: identical output.
  - The diagram check: a test in `apps/portfolio/src/kane/`, which CI's `pnpm otta test portfolio` runs, over the
    twelve files named above. It matters though a picture shown as an image runs nothing: the files are also served at
    their own addresses on the site's origin, where a direct visit would run a script in them. It fails if one is
    missing, or if one holds `<script`; `<foreignObject`; an attribute whose name starts with `on`; a `javascript:`
    address; an `http:` or `https:` address, or one that starts with `//`, other than the value of an `xmlns` or
    `xmlns:xlink` attribute, which names a namespace and is never fetched; `@import` or `@font-face`. Its red runs, each
    a change to one file made locally and never committed: a `<script>` element, a `<foreignObject>` element, an
    `onload` attribute, an `href="javascript:…"`, a Google Fonts `@import`, and an
    `<image href="https://example.com/x.png">`; each fails the test.
  - The converter's output, by a test CI runs: in each of the three posts with a diagram, the image block's
    `data.image` is its light file in the post's language, its `data.alt` is the post's summary line and then each
    part's name and sentence, word for word from the data file, and no list block follows; the two others hold their
    list block, word for word.
  - Live: the five posts, imported into a local database, render in both languages: the two without a diagram with
    their list of parts in full, the three with one with their picture and no list. The three diagrams on their
    posts, in both themes and both languages, at 1440 and 390 px: 24 captures in the evidence folder; K28 says which
    of them O17 showed Kane. In the browser, every request a post with a diagram makes goes to the page's own origin.
    On such a post, a switch of theme changes the picture's `currentSrc` from its light file to its dark one and back,
    with no reload, and the picture's `alt` is its post's summary line and list of parts.
  - How a diagram shows by width (K28): on each of the three posts, at 390, 767, 768, 1024 and 1440 px, the picture's
    width and its place in the column: at 767 px at its drawn size, and at 390 px fitted to the column; 437 px from
    768 px up; centred in the column at each width; and no sideways scroll at any of them (the document's
    `scrollWidth` is at most its `clientWidth`).
  - Under another system's font (the font choice above), with the browser the live checks use and nothing installed
    for it. Measured: each `<text>` of the twelve files, its width as drawn (`getComputedTextLength()`) against the
    width of the box it sits in, the smallest `<rect>` that holds its anchor point, as the space left on each side.
    Fonts: first the files' own lists as the browser resolves them, which in the container where #28's captures were
    taken (`node:24-bookworm`, with the fonts its builder installed) is Noto Sans Bold for a box's name and DejaVu Sans
    Mono for an arrow's label: the pictures Kane saw (K28) were drawn with Noto Sans Bold
    ([#28's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/28#pullrequestreview-6499230278), N7);
    then, in a scratch copy never
    committed, every `<text>` set in turn to each other sans and monospace family `fc-list` shows on the machine. A
    wider font, which a machine with only its own cannot show, is stood in for by the margin: it passes when every
    label has at least 4 px of its box on each side under every font measured, which leaves a name 160 px long room
    for a font 5 % wider than the widest measured. The comment gives each font's tightest label and its margin.
  - A post with an image shows it with no error; at 390 px a checklist item holding an unbroken URL ends inside the
    column (the document's `scrollWidth` is its `clientWidth`); every link in a post's body, each heading's anchor
    included, carries `rel="ugc nofollow noopener"` (K24); each of the five posts names Kane as its author (K23) and
    ends with exactly K26's line, in its language, with nothing after it.
- **Leaves:** what the diagram check does not catch, in the words of
  [#28's last review](https://github.com/KaneNguyen03/kanenguyen-site/pull/28#pullrequestreview-6500757317), "Limits
  for the plan to name", for 19's builder to read, and for an entry that brings the writer's diagrams to the site, if
  one is planned later (K30: "tính sau"):
  1. A drawn file is a still picture. 8c's diagram check refuses every SMIL animation element and every `base`
     attribute (`apps/portfolio/src/kane/__tests__/diagrams.test.ts:37` and `:45`), so motion in a later drawing can
     come only from CSS (`@keyframes`, transitions), which the check reads only for addresses.
  2. What the check lets through, inert in Chromium 143: elements of older SVG or SVG Tiny (`animation`, `handler`,
     `audio`, `video`, `tref`, `cursor`, `font-face-uri`), an element named `iframe` in the SVG namespace, `<a target>`
     and `<a ping>`, CSS `attr()`, `cross-fade()` with strings. None ran or loaded anything there. The check was tried
     against Chromium only; a browser that implements any of them is untested.
  3. The red runs are not committed. CI meets the check only on the twelve good files, so an edit that weakens it
     stays green until a review repeats the runs. Entry 19 repeats 8c's red runs on its wide files.
  4. It refuses some harmless content. A later drawing holding any of these must be drawn without it: a label such as
     `HTTPS:443` or `a // b`; `<foreignObject>` text (3 of the skill's 249 examples); an embedded `data:` image, or a
     link to a page of the site; a DOCTYPE, or metadata in another namespace; a CSS escape, or a CSS comment naming an
     address.
- **Size:** about 480 hand-written lines (estimate: the first estimate's 450, less about 80 for the code block's
  override and Mermaid's loading, plus about 110: the site's image renderer that follows the theme and finds the dark
  file, about 30; the site's heading, about 15; the text alternative and the list kept to two posts in the converter,
  about 15; the diagram check and the converter's test, about 30; the stub, about 10; the rule that centres a diagram
  and enlarges it from 768 px (K28), about 10). Red runs are never committed,
  so they are not counted. The twelve SVG files are drawn pictures ([rules](rules.md#size)): `count.sh` counts their
  lines, and the body gives the count without them, by the rules' command on `apps/portfolio/public/diagrams/`.

### 20. `docs(plan): the scan's remaining weak points`

- **Delivers:** what
  [the independent review of #29](https://github.com/KaneNguyen03/kanenguyen-site/pull/29#pullrequestreview-6493431666),
  which built 17, found in its Notes N1 to N6: ways the private-detail scan still stays silent or speaks wrongly.
  N2 to N4 were on `main` before #29 as after it; N1, N5 and N6 came with #29's changes. `site/checks/scan.sh`
  closes each, with a case in `site/checks/test.sh` that goes red without its fix, or the rules name it (below). Each
  line names the file and line the review gives:
  - a file whose name starts with `:` is read as pathspec magic: from the top of the work tree, `lines()` passes
    `-- "$f"` (`site/checks/scan.sh:6`), so the added lines of `:x`, of `:(top)x` or of a file under a folder named
    `:` are not read, and the scan exits 0; from a subfolder, `../:x` has no magic and is read (N2; also found by
    #29's builder);
  - in a file git counts as text that holds a NUL after its first 8000 bytes, the scan can miss every finding, before
    the NUL as well as after it: the first `grep -oE` in `hits()` has no `-a` (`site/checks/scan.sh:4`), so once GNU
    grep has seen the NUL it prints only `binary file matches`, on stderr, and the exit status is 0 (N3);
  - a git configuration with `color.diff=always` or `color.ui=always` hides every added line: `git show` colours the
    `>` lines, and `sed -n 's/^>//p'` matches none of them (`site/checks/scan.sh:6`; N4);
  - a binary file replaced by a submodule entry gives `cannot read` on a clean branch: for this type change
    `--numstat` gives `- -`, so the scan takes its binary branch (`site/checks/scan.sh:21`) and runs
    `git cat-file blob` on a gitlink, which fails (`:27`). The review: "A later entry could read the binary branch only
    when the new entry is a blob." No entry makes this shape, since the repository has no submodule (N1);
  - a SIGTERM or SIGHUP sent to the scan's shell alone can leave the temporary file, a copy of the base lockfile,
    which is public, with mode 0600; and no case notices if the `trap` goes (`site/checks/scan.sh:9-10`; N5);
  - the scan needs a writable TMPDIR: with no `mktemp`, or a TMPDIR that is read-only or missing, it exits 2, a stop
    the rules do not name (`site/checks/scan.sh:9`; N6).

  The first three let a private detail through unseen, so the entry also sweeps the repository's whole history for a
  file of the first two shapes, a path that starts with `:` and a text file with a NUL after its first 8000 bytes, and
  writes the result in the pull request. If it finds a file of either shape, its whole content, before any NUL as well
  as after it, is read for what the scan matches, and that result is written in the pull request too. The rule 17 was
  built under holds: after the change the
  scan reports every line it reports today. That rule is that no finding is lost; the line `main` prints a second time
  under the colon name, for a finding that still prints under its own file's name, is not a finding of its own, and
  closing the gap may drop it (coordinator). A point that stays as it is, a named limit and not a fix, is named in the
  [rules](rules.md#evidence): a way the scan stays silent in their list of what it does not catch, a stop beside the
  one they give for status 2.
- **Depends on:** 17. **Runs beside:** 8c, 18, 8d, 13, 19, 9a, 9c, 9b, 23, 10a, 10b, 24, 25, 10c, 11 and 27.
- **May touch:** `site/checks/scan.sh`, `site/checks/test.sh`, `site/docs/rules.md`.
- **Must not change:** `site/checks/count.sh`, `site/checks/copy-check.sh`, `.github/workflows/**`, every other path.
- **Verification:** `bash site/checks/test.sh` passes in CI. On a scratch branch, `main`'s `scan.sh` fails each new
  case of a fix. The cases `main` has print what they print on `main`. The sweep: its command and what it printed, in
  the comment. `bash site/checks/scan.sh` on the branch prints nothing but a `merge commit, not allowed: <sha>` line
  for each merge GitHub's update made, which the [rules](rules.md#evidence) say how to read.
- **Leaves:** what the [rules](rules.md#evidence) say the scan does not catch, with each point this entry names there.
- **Size:** about 100 (estimate: a line or two of the scan for each point, and a case for each).

### 18. `fix(blog): the Blog link's mark on /vi/blog, and the list's loads`

- **Delivers:** what the two reviews of [#25](https://github.com/KaneNguyen03/kanenguyen-site/pull/25), which built 16,
  left for a later entry: Notes N1 to N4 and N7 of
  [the first](https://github.com/KaneNguyen03/kanenguyen-site/pull/25#pullrequestreview-6488225022), R1 and R2 of
  [the second](https://github.com/KaneNguyen03/kanenguyen-site/pull/25#pullrequestreview-6489234503). Each line names
  its file and lines at `main` `68698784`, under `apps/portfolio/src/kane/`:
  - The navigation's Blog entry carries the mark of the current page, `aria-current="page"` and the dot, on
    `/vi/blog` and `/vi/blog/<slug>`, as it does on `/blog` and `/blog/<slug>`. Today `NavLink` marks
    `isActivePath('/blog', location.pathname)` (`router-shim.tsx:16-19`) and the navigation holds only `/blog`
    (`lib/navigation.ts:17`), so no Vietnamese address is ever current. It came with 8a, which added those addresses
    (K12) under 6a's navigation (N7).
  - An answer of the list API without a `data` array counts as a failed load, on the first page as on a later one.
    Before this entry, on the first page a 200 with `{}` or `{"data":null}` threw in render and blanked the whole page,
    its header included, while one with `null` showed an empty list with no message; on a later page `{}`, `null` and
    `{"data":null}` each blanked it (`pages/BlogPage.tsx:35`; N1, as
    [the first review of #34](https://github.com/KaneNguyen03/kanenguyen-site/pull/34#pullrequestreview-6505446968),
    N5, measured it). The first page's failure shows 8a's failure line, a later page's 16's, with the
    button to try again.
  - A post's entry delay follows its place in the load that added it. Today it is `(i % PER_PAGE) * 0.04`, with
    `PER_PAGE` 50, on its place in the shown list (`pages/BlogPage.tsx:113`), so with a tag chosen, or a protected post on page 1, the first post a
    load adds can wait about 2 s unseen while it holds focus (N3).
  - Focus after a load goes to the first post that load added, kept by its slug. Today it goes by the count shown at
    the press (`pages/BlogPage.tsx:56`, `:62`, `:48`), so a tag changed during the load sends it to a post the load
    did not add (N4).
  - The test helper `animationsEnded()` (`__tests__/blog-list.test.tsx:30-33`) waits until every `li` in the document
    has an inline opacity of 1: it catches a list that replaces its posts only while the leaving posts' opacity
    changes (R1), and any other list item in what the tests render makes it fail on a correct page (R2). It waits
    instead until the list's own items stop changing in number, read inside the list only.
  - **As merged ([#34](https://github.com/KaneNguyen03/kanenguyen-site/pull/34)):** as `e6551b6d`, from the head
    `0c75ea6e`, which
    [the re-review of #34](https://github.com/KaneNguyen03/kanenguyen-site/pull/34#pullrequestreview-6506531187)
    passed. Its named limits, each its review's; the measures are from the reviews' local runs, and "the first review"
    is [#34's](https://github.com/KaneNguyen03/kanenguyen-site/pull/34#pullrequestreview-6505446968):
    - The helper `animationsEnded()` waits until the list's items have not changed in number for 4 s
      (`__tests__/blog-list.test.tsx:30-42`), so it takes a wrong list for settled if a removal takes 4 s or more: "this
      needs a second wrong change, to the page's own exit. It is a limit, not a gap" (the first review, N1). It no longer
      checks opacity, "so an entry stuck at 0.5 would pass" (the first review, N3).
    - "The delay tests check that the first post a load adds becomes visible within 1 s. They do not pin the delay at
      zero." (the re-review, L1; `__tests__/blog-list.test.tsx:164`, `:200`.) A delay of 0.5 s added to every entry
      passed.
    - While a picture waits for the other theme's file, its wrapper is unseen (`components/PostBody.tsx:69`), so a
      caption and a linked image's focus outline would be hidden with it; no image of the five posts has either (the
      first review, N3).
    - The wait ends after 3 s (`components/PostBody.tsx:46`, `:59`), so a file that arrives later shows the old
      theme's picture first: with the file held 4 s, the place was empty to 3.0 s, then held the old picture, then the
      new one from about 4.1 s, with no jump (the re-review, L4). "At once", below, "cannot hold for a file not yet
      fetched" (#34's body, "Tradeoffs").
    - "A switch back to a file the browser holds shows at once; this is checked live, not by a unit test, since jsdom
      never loads an image." Two wrong changes passed every test: the `img.complete` check dropped, and `useEffect` in
      place of `useLayoutEffect` (the re-review, L2; `components/PostBody.tsx:51`, `:58`).
    - After a tag change during a load, focus lands on the right post, but its link "can sit under the sticky header":
      its top settled 18 px above the window's edge, so 18 px and the header's height were hidden (the first review, N4;
      the re-review, L5).

  And three Notes of [#28's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/28#pullrequestreview-6499230278),
  which built 8c, each at `main` `6ddfd09f`, under `apps/portfolio/src/kane/`:
  - The first switch to dark shows the dark picture of a diagram at once. Today the light picture stays on the dark page
    until the dark file arrives, its `currentSrc` empty meanwhile: one or two frames unthrottled, and 2 s with the dark
    file held 2 s (`components/PostBody.tsx:42-48`; N2). First paint in either theme is right, and fetches only that
    theme's file. The fix changes neither picture nor its size.
  - The dark swap applies to a diagram's address only, under `/diagrams/`. Today it applies to any address ending
    `.light.svg` (`components/PostBody.tsx:46`), so a later image so named without a dark twin would break in the dark
    theme (N9). Nothing on the site is so named.
  - A test fails when the 437 px rule is widened to every image of a post, or when the checklist rule is removed
    (`post-body.css:237-241` and `:116-119`). Today both changes leave every test green; only the live checks see them
    (N10).
- **Depends on:** 8c. **Runs beside:** 8d, 20, 21, 22a.
- **May touch:** `apps/portfolio/src/kane/**`.
- **Must not change:** `apps/portfolio/src/kane/assets/**` (13's), `apps/portfolio/*.html`,
  `apps/portfolio/worker/**`, `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/public/**`,
  `apps/portfolio/ottabase/**`, `packages/**`.
- **Verification:** CI, with a test for each line, each shown failing in the comment with its fix undone locally and
  never committed:
  - the mark: on `/vi/blog` and `/vi/blog/<slug>` the Blog link has `aria-current="page"`, as on `/blog`; on
    `/about` it has none;
  - the answer: a first page and a second page each answered 200 with `{}` and with `null`: the header stays, the
    failure line shows, nothing throws, and on the second page the button tries again;
  - the delay: with a tag chosen, and with a protected post on page 1, the first post a load adds starts with no
    delay;
  - the focus: a tag changed while a load is under way, and focus lands on the first post that load added;
  - the helper: the replacing change together with an exit that keeps opacity at 1 (R1's probe) fails the paging
    test; a plain `<li>` added to the document (R2's probe) leaves both tests that call the helper passing;
  - the first switch to dark: with the dark file held 2 s, the light picture is not shown on the dark page;
  - the swap: an image at an address ending `.light.svg` outside `/diagrams/` keeps its address in the dark theme;
  - the two rules: the 437 px rule applied to every image of a post fails a test, and so does the checklist rule
    removed.

  Live, as 16's verification runs: the mark on both lists, in a browser, and each case above.
- **Leaves:** a load that never ends (N2). It leaves the button "Loading posts…" and `aria-disabled` until the page is
  opened again (`pages/BlogPage.tsx:58`: the request has no time limit and no abort). A Worker request ends in practice,
  so only a stalled network meets it. What would close it: a time limit on the load, which turns into the failed state
  so that the reader can try again. It is a named limit here, not this entry's work. Two more Notes of #28's first
  review need the converter and its import file, in `apps/portfolio/db/`, outside this entry's paths: a post's tags in
  its own order (N5), and a text alternative that runs a part's name into its sentence (N4). Entry 22b takes both.
- **Size:** about 150 (estimate: a few lines for each fix, and their tests).

### 8d. `feat(blog): sitemap, feeds and robots at the root`

- **Delivers:** `/sitemap.xml` built by the site: every public page and every published post in each of its
  languages, with reciprocal alternates and `x-default`, well formed (F27, R3). `/rss.xml` in English and `/vi/rss.xml`
  in Vietnamese. `/robots.txt` from the current site, pointing at the new sitemap (C12). `fast-xml-parser` 5.2.5,
  already in `pnpm-lock.yaml`, as a dev dependency for the test.
  - The sitemap and the feeds list no post that is not there for a visitor: not a protected post (C27), not a draft,
    and not a language the post has no published translation in.
  - **The framework's own blog pages** (K25): its tag, author, archive, category and series pages under `/blog/…`
    answer Kane's 404, at each of their six addresses. Today the Worker gives them the framework's shell because
    `apps/portfolio/worker/lib/app-routes.json:48-53` lists them
    ([#19's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/19#pullrequestreview-6476821773),
    departure 6 and N3).
  - **As merged ([#32](https://github.com/KaneNguyen03/kanenguyen-site/pull/32)):** as `ffa615aa`, from the head
    `64e8e89f`, which
    [the confirmation of #32](https://github.com/KaneNguyen03/kanenguyen-site/pull/32#pullrequestreview-6503863062)
    passed. Its named limits, each in `apps/portfolio/worker/lib/kane-feeds.ts`:
    - A feed takes the 25 newest public posts and lists those of them that exist in its language (`:11`, `:81-110`),
      so it can hold fewer than 25 items while older posts in that language exist, and "A translation published later
      for a post that is no longer among the 25 newest does not show in a feed" (#32's body, "Tradeoffs"). A test pins
      both as chosen. The number is that of the framework's own feed, and the coordinator's choice; Kane may change it
      (coordinator).
    - A feed's read still grows by one row for each published post newer than the 25th public one that is protected or
      a changelog entry: with 200 such posts, 252 and 327 rows in place of 52 and 127, at 500 posts in the review's
      local run ([the re-review of #32](https://github.com/KaneNguyen03/kanenguyen-site/pull/32#pullrequestreview-6503573006),
      N1). A draft costs nothing.
    - The three files carry no `ETag` and no `Last-Modified` (`:173-175`), so a reader's conditional request gets the
      whole file again, and the hour of `max-age` is the only reuse (the re-review, N2).
    - A database call that never answers leaves the request open: "no response after 60 s, when the client gave up. The
      code has no timeout, so on Cloudflare D1's own limit decides"
      ([the first review of #32](https://github.com/KaneNguyen03/kanenguyen-site/pull/32#pullrequestreview-6502583932),
      item 5, from its local run).
- **Waits for Kane:** nothing: O14 is answered (K25).
- **Depends on:** 8c.
- **May touch:** `apps/portfolio/worker/**`, `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/public/**`,
  `apps/portfolio/package.json`, `pnpm-lock.yaml`.
- **Must not change:** `packages/**`, `apps/portfolio/src/**`.
- **Verification:** CI, with a test that parses the sitemap and both feeds and checks every alternate is returned by
  its partner. Live: the three files answer 200 with the right content type and list the five posts.
  A protected post, a draft and an English-only post's Vietnamese address are in neither feed nor the sitemap.
  `/blog/tag/<slug>`, `/blog/author/<id>`, `/blog/archive/<year>`, `/blog/archive/<year>/<month>`,
  `/blog/category/<slug>` and `/blog/series/<slug>` each answer 404 with Kane's page (K25).
- **Size:** about 400 (estimate).

### 21. `docs(plan): the scan reads the same on every runner`

- **Delivers:** what the three reviews of [#31](https://github.com/KaneNguyen03/kanenguyen-site/pull/31), which built
  20, left: [the first](https://github.com/KaneNguyen03/kanenguyen-site/pull/31#pullrequestreview-6502040590),
  [the re-review](https://github.com/KaneNguyen03/kanenguyen-site/pull/31#pullrequestreview-6502939064) and
  [the confirmation](https://github.com/KaneNguyen03/kanenguyen-site/pull/31#pullrequestreview-6503032560). Today what
  the scan reads depends on the runner's locale and git configuration, and on how `strings` reads a binary; the
  [rules](rules.md#evidence) name each such way as a blind spot. This entry closes the ones that can be closed. Each
  line names the file and line at `main` `6ddfd09f`. The coordinator's reading of the reviews (coordinator):
  - The scan runs its text tools under a locale of its own choosing, and git under a configuration of its own, so that
    none of these decides what it sees: an invalid byte, or a letter that is not ASCII, next to a match
    (`site/checks/scan.sh:4`, where `grep -aoE` runs under the caller's locale; the first review's S1, the re-review's
    S1 and N2); `diff.relative`, a textconv driver, `i18n.logOutputEncoding` and `i18n.commitEncoding`
    (`site/checks/scan.sh:6` and `:21`, where `git show` and `git log` read the caller's configuration, to which `:8`
    adds only `color.diff=never`; the first review's S2, the re-review's S3, the confirmation's N1).
  - It reads a binary file's text in the encodings and at the lengths the rules now name as missed: UTF-16BE to its
    last character, UTF-32, and a detail shorter than six characters standing alone (`site/checks/scan.sh:30`, which
    runs `strings -n 6` and `strings -n 6 -el`; the re-review's S2 and N3). What it cannot read, the rules name.
  - It matches a 32-hex id and an IPv6 address's `fc`, `fd` or `fe80` prefix with a capital letter in it, which it
    misses under every locale today: the pattern is lowercase and runs without `-i` (`site/checks/scan.sh:2` and `:4`;
    [#33's review](https://github.com/KaneNguyen03/kanenguyen-site/pull/33#pullrequestreview-6503532653), N1). If that
    brings more noise than the bar below allows, the rules keep it named instead.
  - It matches an email address with a letter that is not ASCII in it, which today it misses or reports cut short,
    wherever the letter is, under every locale: the pattern's classes are ASCII (`site/checks/scan.sh:2`;
    [#33's re-review](https://github.com/KaneNguyen03/kanenguyen-site/pull/33#pullrequestreview-6503740732), N2). If
    that brings more noise than the bar below allows, the rules keep it named instead.
  - The rule 17 and 20 were built under holds, and gains a half: after the change the scan reports every line it
    reports today. It is shown on every case of `test.sh`, on the every-kind branch and on the whole history. The
    every-kind branch holds each kind with a non-ASCII letter, and with a byte that is not valid UTF-8, right before it
    and right after it. And every line the scan newly reports there is listed by commit and kind, and classed, a
    finding or noise, with the rate of noise named. A scan that newly speaks on a branch with nothing wrong stops every pull request. Noise is a
    newly reported line that holds no private detail: a match made of a binary's bytes that are not text, or a value of
    a matched kind that is no one's detail, such as a hash that is no account id. A finding is a line that holds one.
    The builder classes each new line and the reviewer checks each class. The clean branches are `main` and each open pull request's head at the review, named by commit, where `main`'s
    scan prints nothing but merge lines. One line of noise on a clean branch is too much; so is noise from more than 1
    in 100 of the binary files, counted in distinct binary blobs of the refs the sweep reads, with the count given: the
    rate at which a pull request that adds a binary file would meet it (coordinator). A reading that brings too much
    noise is left out only after the coordinator has seen the count, and its blind spot then stays named in the rules.
  - One sweep, with the new scan, of every ref the remote shows a reader: `refs/heads/*`, `refs/tags/*` and
    `refs/pull/*/head`, since each blind spot may have hidden something. It reads the commits each ref adds to
    upstream's (`^ff3bd080`), each as the scan reads a commit of a branch; upstream's own history holds matches the
    sweep is not for. The lines expected there are named: the `merge commit, not allowed` line of each merge GitHub
    made, the files of `Copied-from` commits, matches the template holds at the base commit, and Kane's public contact
    email in his own pages. Its result goes in the pull request as commits and counts, and a path only when the path
    itself holds no match; never a match's text. On any other match the builder posts nothing about it, tells the
    coordinator by commit and kind, and does nothing to the history. What is then done is the coordinator's and Kane's:
    removing something from public refs removes something of his and cannot be undone.
  - Each blind spot the entry closes leaves the rules' list of what the scan does not catch in the same pull request;
    each it cannot close stays there, named. A blind spot its builder or reviewer finds on the way is named in the
    rules' list in that same pull request (coordinator).
  - The tests' own limits that the reviews found:
    - the signal cases still wait for ever when the caller blocks the signal with a mask, which `exec` keeps and
      `trap -p` does not show (`site/checks/test.sh:44`): the case reads `SigBlk` in `/proc/self/status` as well as
      `trap -p`, and fails at once with its reason (the re-review's N1);
    - `N4c` does not catch a scan that drops the caller's `GIT_CONFIG_PARAMETERS` altogether
      (`site/checks/test.sh:290`; the re-review's N4). After the change, the case asserts that no caller's value,
      global or system setting changes what the scan reads (#33's review, N3);
    - N6's case covers a missing TMPDIR only (`site/checks/test.sh:296`), where the rules also name a read-only TMPDIR
      and no `mktemp` (the first review's N3).
  - What stays and is not a blind spot (the re-review's N6), said here once so that nobody reopens it: a binary tail in
    a file git counts as text is read with `grep -a` and can yield email-shaped noise, at the rate `strings` yields it
    from a binary (the first review's N1); and run from outside the work tree with `GIT_DIR` and `GIT_WORK_TREE`, every
    `git show` fails, loudly (`cannot read`, exit 1), which the rules' sentence on a failed `git` step covers (the first
    review's N4).
- **Depends on:** 20. **Runs beside:** 18, 8d, 13, 19, 22a, 22b, 9a, 9c, 9b, 23, 10a, 10b, 24, 25, 10c, 11 and 27.
- **May touch:** `site/checks/scan.sh`, `site/checks/test.sh`, `site/docs/rules.md`.
- **Must not change:** `site/checks/count.sh`, `site/checks/copy-check.sh`, `.github/workflows/**`, every other path.
- **Verification:** `bash site/checks/test.sh` passes in CI. On a scratch branch, `main`'s `scan.sh` fails each new
  case of a closed blind spot. The cases `main` has print what they print on `main`. The every-kind comparison: a
  scratch branch with a line of every kind the scan matches, each also with a non-ASCII letter and with a byte that is
  not valid UTF-8 right before it and right after it, scanned with `main`'s `scan.sh` and the head's under `C`,
  `C.UTF-8` and `en_US.UTF-8` and under each git setting above; no line of `main`'s output is missing from the head's,
  and each new line is listed and classed. The whole history: the same comparison, posted as counts by kind and class,
  each new line named by commit and kind only, never its text; a new line that is a finding goes to the coordinator as
  the sweep says. The sweep: its command and its counts, in the comment. The signal cases, run by a caller that blocks SIGHUP and SIGTERM, fail at
  once and name the reason. `bash site/checks/scan.sh` on the branch prints nothing but a
  `merge commit, not allowed: <sha>` line for each merge GitHub's update made, which the [rules](rules.md#evidence) say
  how to read.
- **Leaves:** what the [rules](rules.md#evidence) say the scan does not catch, with each blind spot this entry cannot
  close named there.
- **Size:** about 150 (estimate: a few lines of the scan for the locale, the configuration and the binary reading, and
  a case for each blind spot closed and for each limit of the tests).

### 13. `fix(pictures): cover other people's details in seven project pictures`

- **Delivers:** one hand-written commit that replaces seven pictures in `apps/portfolio/src/kane/assets/` with the same
  pictures, each region below covered so that nothing in it can be read back (K18). Each keeps its file name, format,
  width and height, so no code changes.
  - **What is covered.** Read from the pictures at `6a54247`, which `main` holds blob for blob since 6a. Each is shown
    on the projects page (7a's), in the card of the project whose `image` is at the line given, the same in
    `apps/portfolio/src/kane/data/portfolio.en.ts` and `portfolio.vi.ts`. At `6a54247`, `src/pages/ProjectsPage.tsx`
    draws six of them as the card's image (`:115-122`), and `Claritas.webp` as the poster of the card's embedded video
    demo (`:113-114`), which stays (K19).
    None is on the home page, whose teaser (6b's `HomeProjectTeaser.tsx`, and on a desktop the stage 15a and 15b make
    of it) shows `beinvoice.webp` and two others; its fourth project has no picture.
    A box is `left, top, width, height` in pixels from the picture's top-left corner,
    with a margin of at least 5 pixels around what it covers, measured on the decoded pixels: by this page for
    `everytalk.png` and the face, and by the review of this page for the others.

    | Picture                                         | `image` line | What the region holds                                                                           | Box                 | Cover          |
    | ----------------------------------------------- | ------------ | ----------------------------------------------------------------------------------------------- | ------------------- | -------------- |
    | `ipa.webp`, 1600 × 836, lossy WebP              | 234          | the browser's address bar: a test environment's host                                            | 56, 3, 320, 24      | solid          |
    |                                                 |              | a banner across the page: an event that names two people with their job titles, partner logos | 0, 56, 1600, 56     | solid          |
    |                                                 |              | the company list: ten organisations' names, one with a street address                           | 240, 258, 505, 374  | solid          |
    | `fams.jpg`, 1920 × 1032, progressive JPEG       | 360          | the sign-in card: an organisation's contact mailbox                                             | 1250, 456, 212, 38  | solid          |
    | `azuno.webp`, 1600 × 1138, lossy WebP           | 419          | under the sign-in button: an event's support mailbox                                            | 1102, 684, 200, 38  | solid          |
    | `everytalk.png`, 1909 × 921, RGBA PNG           | 259          | top right: the signed-in admin's address, on an organisation's domain                           | 1782, 33, 122, 20   | solid          |
    |                                                 |              | the newest members: account names, one a well-known person's first name                         | 262, 270, 160, 545  | solid          |
    |                                                 |              | the chat rooms: room names, one naming a well-known person in full                              | 1096, 270, 256, 214 | solid          |
    | `Claritas.webp`, 1600 × 1138, lossy WebP        | 391          | the company table: four companies' logos, names and street addresses                            | 296, 340, 420, 530  | solid          |
    | `bmcms.webp`, 1600 × 991, lossy WebP            | 313          | the sign-in form: a username shaped as a person's family and given names                        | 366, 362, 150, 36   | solid          |
    | `tropical-phim.webp`, 1600 × 835, lossy WebP    | 212          | the hero: an actor's face, in a TV series' key art, from above the hero's top edge to the chin  | 520, 78, 400, 175   | mosaic, 80 px  |
    |                                                 |              | the chin's lower curve, beside the last letter of the title                                     | 649, 253, 80, 12    | mosaic, 80 px  |

    The review's seven are all confirmed, but one of its items needs nothing: `fams.jpg`'s bookmarks bar holds the
    browser's default bookmarks and a social site's count of zero messages, Kane's own browser and nobody else's detail.
    `ipa.webp`'s holds more of his own browsing, a timer page, a video page with a notification count and two song
    chord-sheet pages, and needs nothing for the same reason. Nothing it missed: `ipa.webp`'s signed-in name is Kane's
    own, as his share image spells it. Left on purpose, as what their owners publish: an event's public branding, date,
    venue and organisers in `azuno.webp`; a product's trademark line in `proofn.webp`; the project team's credit line in
    `fams.jpg`; the series' title, synopsis and posters in `tropical-phim.webp`; his employer's name and logo, which his
    own data names. The other eight pictures 6a copied show no one else's detail and stay as they are: `beinvoice.webp`,
    `moon-rabbit-tea-garden.webp`, `neon-arcade.webp`, `poke.webp`, `proofn.webp` and `uobong.png` (its one text chunk
    holds an orientation tag), and `og-image.jpg` and `kane-logo.webp` in `apps/portfolio/public/`.
  - **`tropical-phim.webp` (coordinator's proposal).** The picture is the home page of Kane's own film-streaming app.
    Its hero shows a TV series' key art: a photograph of an actor, head and shoulders, behind the app's own title text.
    On the decoded pixels the face spans columns 573 to 772, and rows 83, the hero's top edge, to 259, the chin, with a
    shadow line under it to row 261; rows 78 to 82 show it faintly through the darkened navigation bar, which holds no
    text there. The title's letters start at row 253 and reach column 651 beside the chin. Proposed: a mosaic of
    80-pixel blocks over the whole face, in two boxes: one from row 78 to just above the title's letters, and one over
    the chin to the right of them, which touches only the edge pixels of the title's last letter. The app's interface
    stays readable. The mosaic hides the face, not who is pictured: the series' title beside it names whose key art it
    is, and the hair, neck and shoulders stay. K18's option named names, addresses and client lists, not a face, so the
    face is a question of its own, O11. 13 is built with the mosaic, and Kane chose the mosaic when he was shown the
    pictures ([K41](decisions.md#kanes-decisions)), over a new screenshot of his app that he supplies, in place of the
    picture, and over nothing covered, as the art is a studio's published promotion.
  - **How a region is covered.** "Solid" makes the whole box one colour, the mean of its own pixels; "mosaic, 80 px"
    cuts the box into 80-pixel squares from its top-left corner, the last row and column narrower where the box ends,
    and makes each one the mean of its own pixels. No light
    blur: a mean holds no shape, so no text or face can be read back from it. No pixel outside the boxes is changed
    before encoding. The script decodes each picture to bare pixels and encodes them again, so no metadata survives: no
    EXIF, XMP, ICC profile or text chunk. Encoding: WebP lossy at quality 90 and effort 6; JPEG progressive and 4:2:0,
    as the source is, at quality 89 (at 90 its compressed bytes hold a run the private-detail scan reports, below); PNG
    lossless, 8-bit RGBA, as the source is.
  - **With what.** sharp 0.35.6 from npm (Apache-2.0), the latest version the npm registry listed on 18 December 2026,
    published on 28 November 2026. With it npm takes the prebuilt libvips for the machine,
    `@img/sharp-libvips-linux-arm64` or `@img/sharp-libvips-linux-x64` 1.3.5 (LGPL-3.0-or-later), and
    `@img/sharp-linux-arm64` or `-x64` 0.35.6 (Apache-2.0). sharp has no install script. It needs Node 20.9 or later
    and glibc 2.28 or later. Its three JavaScript dependencies are pinned in the same command at the versions its ranges
    start from, each the registry's latest on 18 December 2026, none with an install script: `@img/colour` 1.1.0 (MIT),
    `detect-libc` 2.1.2 (Apache-2.0) and `semver` 7.8.6 (ISC). The builder's brief and the reviewer's both name this
    install ([rules](rules.md#what-a-builder-may-do-without-asking): any other install is named first), and the
    container it runs in: one the brief names, with Linux on glibc 2.28 or later (on x64, a CPU with SSE4.2), Node 20.9
    or later, `git`, and access to the npm registry. In it, a scratch folder outside the worktree, never the
    repository's `package.json` or lockfile, made first:

    ```sh
    tool=$(mktemp -d)
    export tool SITE_SRC
    ```

    Then the script below is saved as `"$tool/pictures.mjs"`, so that `import sharp` finds the scratch folder's copy,
    and the rest runs:

    ```sh
    npm install --prefix "$tool" --no-save --no-package-lock --ignore-scripts --no-audit --no-fund \
      sharp@0.35.6 @img/colour@1.1.0 detect-libc@2.1.2 semver@7.8.6
    node -e 'console.log(require(process.argv[1]).versions)' "$tool/node_modules/sharp"
    mkdir "$tool/src"
    for f in ipa.webp fams.jpg azuno.webp everytalk.png Claritas.webp bmcms.webp tropical-phim.webp; do
      git -C "$SITE_SRC" show "6a54247:src/assets/$f" > "$tool/src/$f"
    done
    node "$tool/pictures.mjs" cover "$tool/src" "$tool/out"
    ```

    The `node -e` line prints the versions of sharp, libvips and its encoders, for the comment. `SITE_SRC` is a scratch
    clone of the current site, as for 6a. The script writes the seven covered pictures to `"$tool/out"`; the builder
    copies them over the files of the same names in its worktree and commits those seven files alone. With `measure`,
    it checks them (below).

    ```js
    import sharp from "sharp";
    import { mkdirSync, writeFileSync } from "node:fs";

    const BOXES = {
      "ipa.webp": [[56, 3, 320, 24], [0, 56, 1600, 56], [240, 258, 505, 374]],
      "fams.jpg": [[1250, 456, 212, 38]],
      "azuno.webp": [[1102, 684, 200, 38]],
      "everytalk.png": [[1782, 33, 122, 20], [262, 270, 160, 545], [1096, 270, 256, 214]],
      "Claritas.webp": [[296, 340, 420, 530]],
      "bmcms.webp": [[366, 362, 150, 36]],
      "tropical-phim.webp": [[520, 78, 400, 175, 80], [649, 253, 80, 12, 80]],
    };
    const Q = { "fams.jpg": 89 };
    const [mode, src, dir, diffs] = process.argv.slice(2);
    if (!["cover", "measure"].includes(mode)) throw new Error("pictures.mjs cover <src> <out> | measure <src> <dir> <diffs>");
    const decode = (input) => sharp(input).raw().toBuffer({ resolveWithObject: true });
    const encode = (data, { width, height, channels }, name) => {
      const img = sharp(data, { raw: { width, height, channels } });
      if (name.endsWith(".png")) return img.png({ compressionLevel: 9 }).toBuffer();
      const quality = Q[name] ?? 90;
      if (name.endsWith(".jpg")) return img.jpeg({ quality, progressive: true, chromaSubsampling: "4:2:0" }).toBuffer();
      return img.webp({ quality, effort: 6 }).toBuffer();
    };
    const blocks = ([l, t, w, h, b]) => {
      const out = [];
      for (let y = t; y < t + h; y += b ?? h) for (let x = l; x < l + w; x += b ?? w)
        out.push([x, y, Math.min(x + (b ?? w), l + w), Math.min(y + (b ?? h), t + h)]);
      return out;
    };
    const lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    let failed = 0;
    const fail = (why) => { console.log(`FAIL ${why}`); failed = 1; };
    for (const [name, all] of Object.entries(BOXES)) {
      const boxes = mode === "measure" && process.env.RED_UNBOX === name ? [] : all;
      const { data, info } = await decode(`${src}/${name}`);
      const { width: W, height: H, channels: C } = info;
      const at = (x, y) => (y * W + x) * C;
      for (const [l, t, w, h] of boxes) if (l < 0 || t < 0 || l + w > W || t + h > H) throw new Error(`${name}: box outside`);
      if (mode === "cover") {
        for (const [x0, y0, x1, y1] of boxes.flatMap(blocks)) {
          const sum = new Array(C).fill(0), n = (x1 - x0) * (y1 - y0);
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) for (let c = 0; c < C; c++) sum[c] += data[at(x, y) + c];
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++)
            for (let c = 0; c < C; c++) data[at(x, y) + c] = Math.round(sum[c] / n);
        }
        mkdirSync(dir, { recursive: true });
        writeFileSync(`${dir}/${name}`, await encode(data, info, name));
        console.log(`${name}: ${boxes.length} boxes covered`);
        continue;
      }
      const got = await decode(`${dir}/${name}`);
      if (got.info.width !== W || got.info.height !== H || got.info.channels !== C) { fail(`${name}: size changed`); continue; }
      const [a, m] = [await sharp(`${src}/${name}`).metadata(), await sharp(`${dir}/${name}`).metadata()];
      console.log(`${name}: ${m.format}${m.isProgressive ? ", progressive" : ""}${m.chromaSubsampling ? `, ${m.chromaSubsampling}` : ""}; ` +
        `EXIF ${!!m.exif}, XMP ${!!m.xmp}, ICC ${!!m.icc}, text chunks ${m.comments?.length ?? 0}`);
      if (m.format !== a.format || m.isProgressive !== a.isProgressive || m.chromaSubsampling !== a.chromaSubsampling ||
        m.exif || m.xmp || m.icc || m.comments?.length) fail(`${name}: format or metadata changed`);
      const ctl = (await decode(await encode(data, info, name))).data;
      boxes.forEach((box, i) => {
        let worst = 1;
        for (const [x0, y0, x1, y1] of blocks(box)) {
          let lo = 1, hi = 0;
          const mx = Math.min(8, (x1 - x0 - 1) >> 1), my = Math.min(8, (y1 - y0 - 1) >> 1);
          for (let y = y0 + my; y < y1 - my; y++) for (let x = x0 + mx; x < x1 - mx; x++) {
            const o = at(x, y), L = 0.2126 * lin(got.data[o]) + 0.7152 * lin(got.data[o + 1]) + 0.0722 * lin(got.data[o + 2]);
            lo = Math.min(lo, L), hi = Math.max(hi, L);
          }
          worst = Math.max(worst, (hi + 0.05) / (lo + 0.05));
        }
        console.log(`${name} box ${i + 1}: contrast ${worst.toFixed(2)}:1`);
        if (worst > 1.1) fail(`${name} box ${i + 1}: contrast above 1.10:1`);
      });
      const inBox = (x, y, g) => boxes.some(([l, t, w, h]) => x >= l - g && x < l + w + g && y >= t - g && y < t + h + g);
      const diff = Buffer.alloc(W * H * 3, 128);
      let se1 = 0, se2 = 0, n = 0, most = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const far = !inBox(x, y, name.endsWith(".png") ? 0 : 32), inside = inBox(x, y, 0);
        for (let c = 0; c < C; c++) {
          const o = at(x, y) + c, d = Math.abs(got.data[o] - ctl[o]);
          if (c < 3 && !inside) diff[(y * W + x) * 3 + c] = Math.min(255, d * 8);
          if (far) (se1 += (got.data[o] - data[o]) ** 2), (se2 += (ctl[o] - data[o]) ** 2), n++, (most = Math.max(most, d));
        }
      }
      const psnr = (se) => (se === 0 ? Infinity : 10 * Math.log10((255 ** 2 * n) / se));
      const [p1, p2] = [psnr(se1), psnr(se2)];
      console.log(`${name} outside: source to covered ${p1.toFixed(2)} dB, to a plain re-encode ${p2.toFixed(2)} dB; ` +
        `largest difference from the plain re-encode ${most}`);
      const moved = name.endsWith(".png") ? se1 !== 0 : name.endsWith(".jpg") ? most !== 0 : p1 < p2 - 1;
      if (moved) fail(`${name}: changed outside the boxes beyond re-encoding`);
      mkdirSync(diffs, { recursive: true });
      await sharp(diff, { raw: { width: W, height: H, channels: 3 } }).png().toFile(`${diffs}/${name}.png`);
    }
    if (mode === "measure") console.log(failed ? "pictures: failed" : "pictures: passed");
    process.exit(failed);
    ```

  - **How the copy check stays honest.** The seven arrived in 6a's `Copied-from` commit, `fdbaf9ad`, as copies of
    their sources at `6a54247`. Changing them is a hand-written commit, as the [rules](rules.md#size) make any edit to
    a copied file: the seven files and nothing else, with no `Copied-from` or `Generated-by` trailer. The copy check on
    `fdbaf9ad` still prints nothing, since that commit does not change. Run on this entry's commit, it prints
    `no Copied-from trailer` and one `outside every target:` line for each picture, and exits 1: the commit claims to
    copy nothing, and does not. The size count prints `hand-written lines: 0`: `git show --numstat` lists a binary file
    as `-`, which the count adds as 0. No entry after 13 but 31 may touch the pictures' folder,
    `apps/portfolio/src/kane/assets/`, and 31 names its three files there, none of them one of the seven, so no later
    copy can bring a covered file back; such a copy would pass the copy check, since it would match its source. 19's
    files in `src/kane/` are not pictures, and its "Must not change" holds that folder.
  - **As merged ([#52](https://github.com/KaneNguyen03/kanenguyen-site/pull/52)):** as `9deb34e4`, from the head
    `8f2756d0`, GitHub's merge of `main` into `465f0172`, its one hand-written commit, which changes the seven files
    and nothing else. [The review of #52](https://github.com/KaneNguyen03/kanenguyen-site/pull/52#pullrequestreview-6539971677)
    passed `8f2756d0`, and found the seven files there the same as at `465f0172`, the head Kane answered for. The
    built-site check and the live check were run by the author on the tree of `8f2756d0`
    ([the second verification comment](https://github.com/KaneNguyen03/kanenguyen-site/pull/52#issuecomment-8173626185));
    the review read that comment and did not run them again. Two named limits, each that review's:
    - The measure reads each block 8 pixels in from its edges, so a box that falls short of what it covers by fewer
      than 8 pixels on one side passes it, and only the reviewer's look catches that (N2). In that review, a box shrunk
      6 pixels on its right side passed the measure, and its look found every box of the seven whole.
    - The live check's words, "as 6a's live checks run `wrangler dev`", name no folder to serve: 6a's text names
      `--persist-to` and fresh state but no assets folder, and without one `apps/portfolio/wrangler.jsonc:175-176`
      serves `public`, not the build, so "The entry's words alone cannot pass" (N4). The run that passed served the
      build with `--assets dist`, as the app's `dev:full` script does (`apps/portfolio/package.json:37`). A later
      entry's live check of a build names, in its own words, the folder `wrangler dev` serves, as 14's three.js checks
      do (`wrangler dev --assets <its dist>`); 6a's entry stays as it is (coordinator).
- **Waits for Kane (K18, O11):** nothing at the head `465f0172` of this entry's pull request,
  [#52](https://github.com/KaneNguyen03/kanenguyen-site/pull/52), which merged after its review ("As merged", above):
  O11 is answered for the seven files as they are at that head, by Kane's answers K40 and K41
  ([decisions](decisions.md#kanes-decisions)). The coordinator's reading, 29 December 2026 (coordinator): his answer
  is for the
  seven files as they are at `465f0172`, so a later head that holds the same seven files byte for byte, as after GitHub
  brings the branch up to date with `main`, needs no new answer, and a head that changes one of them does. A box he
  wants added, moved or dropped, or another choice for the face,
  is a `docs(plan)` change to this entry first, then a new commit on the same branch, never a rewrite of pushed history,
  then O11 again for the new head.
- **Depends on:** 18: every entry from 6b to 8c but 17, and 18, may touch `apps/portfolio/src/kane/`, where its files
  are; the pictures came with 6a. **Runs beside:** 8d, 19, 20, 21, 22a, 22b, 9a, 9c, 9b, 23, 10a, 10b, 24, 25, 10c,
  11 and 27.
- **May touch:** `apps/portfolio/src/kane/assets/ipa.webp`, `apps/portfolio/src/kane/assets/fams.jpg`,
  `apps/portfolio/src/kane/assets/azuno.webp`, `apps/portfolio/src/kane/assets/everytalk.png`,
  `apps/portfolio/src/kane/assets/Claritas.webp`, `apps/portfolio/src/kane/assets/bmcms.webp`,
  `apps/portfolio/src/kane/assets/tropical-phim.webp`.
- **Must not change:** every other path: the other eight pictures 6a copied, `projectImages.ts`, the data files,
  `apps/portfolio/package.json` and `pnpm-lock.yaml` among them. sharp never enters the repository.
- **Verification:** with `tool` and `SITE_SRC` exported as above, and `"$tool/src"` holding the seven sources. The
  check scripts below are saved in `"$tool"` and run from the worktree's root.
  - CI. `bash site/checks/copy-check.sh fdbaf9ad "$SITE_SRC"` prints nothing, and
    `bash site/checks/copy-check.sh HEAD "$SITE_SRC"` prints what is said above and exits 1. The size count. `scan.sh`,
    as the [rules](rules.md#evidence) say. The scan reads the new files with `strings`, and compressed bytes can by
    chance hold a run its patterns match: at quality 90, `fams.jpg`'s hold a 32-character hex run (found by a run of
    this script with sharp 0.35.5, whose mozjpeg and libwebp are the versions 0.35.6 ships), so `Q` sets it to 89. If
    the scan reports a match inside one of the seven, the builder lowers that picture's quality in `Q` by one and runs
    `cover` and the scan again, until none is reported, before the first push; the comment gives the `Q` it used, and
    the reviewer runs the same. If 85 still holds a match, the builder asks the coordinator. A match inside
    `everytalk.png` goes to the coordinator at once: it is lossless, and `Q` changes nothing in it.
  - The pictures, `"$tool/picturecheck.sh"`, run as `bash "$tool/picturecheck.sh"`: every picture 6a copied is
    compared with its source, the seven must differ and the other eight must be the same blob, and the branch changes
    those seven files and nothing else.

    ```sh
    set -eu
    fail() { echo "picture check: $1"; exit 1; }
    git -C "${SITE_SRC:?}" cat-file -e 6a54247:src/assets/ipa.webp || fail "SITE_SRC is not a clone with 6a54247"
    seven=' ipa.webp fams.jpg azuno.webp everytalk.png Claritas.webp bmcms.webp tropical-phim.webp '
    git diff-tree -r --no-commit-id --name-only fdbaf9ad | grep -E '\.(webp|png|jpg)$' > "$tool/copied"
    [ "$(wc -l < "$tool/copied")" -eq 15 ] || fail "6a's copy commit does not hold 15 pictures"
    while read -r p; do
      case $p in apps/portfolio/src/kane/*) s=src/${p#apps/portfolio/src/kane/} ;; *) s=${p#apps/portfolio/} ;; esac
      a=$(git rev-parse --verify --quiet "${C:-HEAD}:$p") || fail "$p is missing at ${C:-HEAD}"
      b=$(git -C "$SITE_SRC" rev-parse --verify --quiet "6a54247:$s") || fail "$s is missing at 6a54247"
      [ "$a" = "$b" ] && now=same || now=differs
      case $seven in *" ${p##*/} "*) want=differs ;; *) want=same ;; esac
      echo "$now $p"
      [ "$now" = "$want" ] || fail "$p should be $want"
    done < "$tool/copied"
    changed=$(git diff --name-only "origin/main...${C:-HEAD}" | sort)
    [ "$changed" = "$(for f in $seven; do echo "apps/portfolio/src/kane/assets/$f"; done | sort)" ] ||
      fail "the branch changes other paths"
    echo "picture check: passed"
    ```

    Passing prints fifteen lines and `picture check: passed`. Its red run, in the comment:
    `C=origin/main bash "$tool/picturecheck.sh"` stops at the first of the seven with `should be differs` and exits 1.
  - The reviewer runs `cover` again into `"$tool/again"` and compares each output with the commit's file by `cmp`.
    On the same platform the bytes are expected to match: the encoders are deterministic for one version and one set of
    options. The result is recorded; if they differ, the comment names both platforms, and the measures below decide.
  - The measures: `node "$tool/pictures.mjs" measure "$tool/src" apps/portfolio/src/kane/assets "$tool/diff"`, which
    prints, for each picture, its format and metadata, for each box the highest contrast inside it, and how far the
    picture moved outside the boxes, and exits 0 only when every bar holds:
    - each covered file has its source's format, progressive scan and chroma subsampling, and no EXIF, XMP, ICC
      profile or text chunk, read from the file itself, so this holds on any platform.
    - inside every block of every box, solid or mosaic, 8 pixels in from its edges (in a block thinner than 17
      pixels, in to its middle row or column), the contrast between its lightest and darkest pixel, by WCAG 2.2's
      relative luminance, is at most 1.10:1. Text needs contrast to be read: WCAG asks 4.5:1 of body text, and no text
      survives a mean. The ringing a lossy encoder adds where a block meets its neighbours is far below that, and a
      PNG's box is one colour exactly (1.00:1). Whether the face can be recognised stays the reviewer's look.
    - outside the boxes grown by 32 pixels (for the PNG, outside the boxes themselves), how far the covered picture is
      from its source, as PSNR, against how far a plain re-encode of the source with the same options is: that is what
      re-encoding does. A PNG must be the same pixels as its source there (lossless). A JPEG must be the same pixels as the plain re-encode there (largest
      difference 0): it encodes each 16-pixel block on its own at a fixed quality. A WebP must be within 1 dB of the
      plain re-encode: it predicts each block from its neighbours and sets its quantisers from the whole picture, so
      covering a box moves other blocks a little; the bound holds that to noise, and the difference image shows where
      it fell.

    Its red runs, in the comment. The sources measured as if covered,
    `node "$tool/pictures.mjs" measure "$tool/src" "$tool/src" "$tool/diff-red"`, print a contrast above 1.10:1 and a
    `FAIL` line for every box, the face's two included, and `FAIL fams.jpg: changed outside the boxes beyond
    re-encoding`, since a JPEG must equal its plain re-encode there and its source does not: thirteen `FAIL` lines,
    then `pictures: failed`, and exit 1. One picture measured without its box,
    `RED_UNBOX=bmcms.webp node "$tool/pictures.mjs" measure "$tool/src" apps/portfolio/src/kane/assets "$tool/diff-red"`,
    counts the covered region as outside, prints `FAIL bmcms.webp: changed outside the boxes beyond re-encoding` and
    `pictures: failed`, and exits 1.
  - The reviewer's own look, at full size, at each of the seven before and after: every region in the table is under
    its box, no box leaves part of what it covers, and the face cannot be recognised; and at the seven difference
    images in `"$tool/diff"` (eight times the difference from the plain re-encode, the boxes grey): outside the boxes,
    only faint noise along edges the source already has, such as its text, its lines and the hair's outline, and
    nothing new, no shape or text the source does not show at that place. The builder and the reviewer each copy the
    sources, the difference images and the `measure` output into the coordinator's evidence folder for the pull
    request ([rules](rules.md#evidence)) and never post them, since they hold the details.
  - The built site serves the new files. 6a's home page imports both data files, which import every picture, so the
    build writes each into `dist/assets/` under a hashed name. After `pnpm otta build portfolio`,
    `bash "$tool/builtcheck.sh"`:

    ```sh
    set -eu
    fail() { echo "built site: $1"; exit 1; }
    git -C "${SITE_SRC:?}" cat-file -e 6a54247:src/assets/ipa.webp || fail "SITE_SRC is not a clone with 6a54247"
    test -d apps/portfolio/dist/assets || fail "no build in apps/portfolio/dist"
    find apps/portfolio/dist -type f -exec sha256sum {} + > "$tool/dist.sums"
    for f in ipa.webp fams.jpg azuno.webp everytalk.png Claritas.webp bmcms.webp tropical-phim.webp; do
      new=$(sha256sum < "apps/portfolio/src/kane/assets/$f" | cut -d' ' -f1)
      old=$(git -C "$SITE_SRC" show "6a54247:src/assets/$f" | sha256sum | cut -d' ' -f1)
      n=$(grep -c "^$new " "$tool/dist.sums" || true)
      echo "$f: $n in the build"
      [ "$n" = 1 ] || fail "$f is not in the build exactly once"
      if grep -q "^$old " "$tool/dist.sums"; then fail "$f's source is in the build"; fi
    done
    echo "built site: passed"
    ```

    Its red run: a source copied into the build,
    `git -C "$SITE_SRC" show 6a54247:src/assets/ipa.webp > apps/portfolio/dist/assets/red-seed.webp`, then
    `bash "$tool/builtcheck.sh"` stops with `ipa.webp's source is in the build` and exits 1; the builder then deletes
    `apps/portfolio/dist/assets/red-seed.webp` by that exact path. Live, as 6a's live checks run `wrangler dev`, with
    `B` its address exported, `bash "$tool/livecheck.sh"` shows each of the seven served as committed; it prints
    nothing and exits 0:

    ```sh
    for f in ipa.webp fams.jpg azuno.webp everytalk.png Claritas.webp bmcms.webp tropical-phim.webp; do
      p=$(grep "^$(sha256sum < "apps/portfolio/src/kane/assets/$f" | cut -d' ' -f1) " "$tool/dist.sums" | cut -d' ' -f3-)
      [ -n "$p" ] || { echo "$f: not in the build"; exit 1; }
      curl -fsS "$B/${p#apps/portfolio/dist/}" | cmp - "apps/portfolio/src/kane/assets/$f" || exit 1
    done
    ```

  - Last, after every step above, the builder and the reviewer each delete `"$tool"` by its exact path.

- **Leaves:** what is already public. This entry changes what the new site shows: the pictures as they were copied
  stay in this repository's history from 6a's copy commit, `fdbaf9ad`, and on Kane's current site and in its
  repository; 11 retires the current site's hosting (K47), and no entry changes that repository. It covers people's and
  organisations' details, not third-party art: the series' key art around the covered face and the posters in
  `tropical-phim.webp` stay. Pictures a later entry copies are not in it: 7a's About page brings `src/assets/ava.jpg`,
  a portrait of one person, the page's own. Nor is the video demo embedded in `Claritas.webp`'s card, which stays
  (K19) and which nobody has watched.
- **Size:** 0 hand-written lines by the count: seven binary files. The comment gives each one's bytes before and after.

### 19. `feat(blog): a wide drawing of each diagram for a desktop`

- **Delivers:** the wide drawings of Kane's second answer (K28), "bản ngang làm sau". What they are is the
  coordinator's reading, from what #28's builder worked out while making the mock Kane saw (coordinator):
  - A second drawing of each of 8c's diagrams, for the desktop column: in the old picture's left-to-right shape, with
    the same boxes, arrows and words, drawn with the diagram-design skill and the same tokens as 8c's, with the font
    source `system` and `--system-fonts`. Twelve more drawn files, one beside each of 8c's:
    `apps/portfolio/public/diagrams/<slug>.<en|vi>.<light|dark>.wide.svg`, so that one rule serves every diagram.
  - The page chooses a drawing by width: the narrow one below 1024 px, the wide one from 1024 px, where the column
    reaches the wide drawing's own width. The theme swap applies to both.
  - 8c shows a diagram as an `<img>` (K27's notes); it then shows it as a `<picture>` holding an `<img>`, still a
    picture and never markup put into the page. C10 stays: `data.image` still names the narrow light file, and the
    wide file's name follows from it by rule, so the import file does not change.
  - 8c's diagram check covers the twelve wide files as it covers the twelve narrow ones.
  - The hostile drawings the reviewer of #28 made to try the check are committed as cases of the check, in
    `apps/portfolio/src/kane/__tests__/diagrams.test.ts`, as strings and never as files under `apps/portfolio/public/`,
    which the site serves: each one the three reviews of #28 list as refused is a case the check must refuse. Today
    the red runs are logs, not tests: in CI the check meets only the twelve good files, so an edit that weakens it
    stays green
    ([#28's re-review](https://github.com/KaneNguyen03/kanenguyen-site/pull/28#pullrequestreview-6499989340), N13).
    As strings they reach no reader and no bundle, but Tailwind scans `apps/portfolio/src/kane/__tests__/` for class
    names: only `.claude` and `public/diagrams` are left out of its scan (`apps/portfolio/src/kane/index.css:2-3`). So
    the builder compares the built pages with and without the cases; excluding the folder would need
    `apps/portfolio/src/kane/index.css`, outside this entry's paths. If the pages differ, the builder stops and tells
    the coordinator ([#33's review](https://github.com/KaneNguyen03/kanenguyen-site/pull/33#pullrequestreview-6503532653),
    N9).
  - Way 2's enlargement stays for the narrow drawing between 768 and 1023 px, as 8c has it from 768 px up (K28). O19
    (answered: K42) shows him 1024 and 1440 px, where the wide drawing takes over; under its (b) he could have
    changed the layout, the width at which the page switches drawings included.
  - **As merged ([#55](https://github.com/KaneNguyen03/kanenguyen-site/pull/55)):** as `e16d5d45`, from the head
    `656f8a96`, GitHub's merge of `main` into `8acc7e53`, which
    [the review of #55](https://github.com/KaneNguyen03/kanenguyen-site/pull/55#pullrequestreview-6543768254)
    passed. From `8acc7e53`, the head Kane answered for, it differs under `apps/portfolio/` and `packages/` and in
    `pnpm-lock.yaml` in entry 13's seven pictures only (item 2). What it left, each that review's:
    - On a live resize to 1024 px the narrow drawing stays, at 350 px wide, until the wide one loads, under 0.7 s in
      that review's local run (item 8).
    - The author's check that a wide drawing and its narrow twin say the same "misses an arrow line or arrowhead in
      another colour, a dashed arrow, an added line with no head, and a label in another colour"; the review's own
      comparison read all of these, and found none in the twelve (N6).
    - Two limits of its tests, which entry 26 names (N1 and N4).
- **Waits for Kane:** nothing at the head `8acc7e53` of this entry's pull request,
  [#55](https://github.com/KaneNguyen03/kanenguyen-site/pull/55), which merged after its review ("As merged", above):
  O19 is answered for the entry's files as they are at that head, by Kane's answer K42
  ([decisions](decisions.md#kanes-decisions)). Under O19's (b), a change he asked for would have been a new
  commit on the same branch, never a rewrite of pushed history, then O19 again for the new head; under its (c), the pull
  request would have been closed without a merge. The coordinator's reading, 29 December 2026 (coordinator): his answer
  is for the twelve wide files and for the two files of the pull request that decide how a post shows them,
  `apps/portfolio/src/kane/components/PostBody.tsx` and `apps/portfolio/src/kane/post-body.css`, as they are at
  `8acc7e53`. A later head that differs from `8acc7e53` under `apps/portfolio/` and `packages/` and in `pnpm-lock.yaml`
  in nothing but this entry's two test files and entry 13's seven pictures, as after GitHub brings the branch up to date
  with `main` as it is now, needs no new answer; any other head is shown to him again.
- **Depends on:** 18 and 8d, which may touch `apps/portfolio/src/kane/` and `apps/portfolio/public/`, where its files
  are, and 9c, which may touch `PostBody.tsx`, `post-body.css`, `diagrams.test.ts` and `post-body.test.tsx` too.
  **Runs beside:** 13, 20, 21, 9b, 23, 10a, 10b, 24, 25, 10c, 11 and 27. No entry depends on it.
- **May touch:** `apps/portfolio/public/diagrams/*.wide.svg`, `apps/portfolio/src/kane/components/PostBody.tsx`,
  `apps/portfolio/src/kane/post-body.css`, `apps/portfolio/src/kane/__tests__/diagrams.test.ts`,
  `apps/portfolio/src/kane/__tests__/post-body.test.tsx`.
- **Must not change:** 8c's twelve drawings, which Kane saw (K28); `apps/portfolio/src/kane/assets/**` (13's);
  `apps/portfolio/db/**`; `apps/portfolio/*.html`, `apps/portfolio/worker/**`, `apps/portfolio/ottabase/**`,
  `apps/portfolio/package.json`, `pnpm-lock.yaml`, `packages/**`.
- **Verification:** CI; the size count, without the drawn files ([rules](rules.md#size)).
  - The diagram check over the 24 files, with 8c's red runs each made on a wide file.
  - The hostile cases: each is refused, in the test CI runs. A build of the head and a build of the head with the cases
    taken out give the same `dist`, file for file (`diff -r` prints nothing).
  - A test that the page names the wide file from 1024 px and the narrow one below it, in each theme. Its red run, made
    locally and never committed: the width the page switches at changed, so the test fails.
  - Live: the three posts, in both themes and both languages, at 390, 767, 768, 1023, 1024 and 1440 px: the file the
    picture's `currentSrc` names, the picture's width and its place in the column, and no sideways scroll at any of
    them (the document's `scrollWidth` is at most its `clientWidth`). A switch of theme at 1440 px changes
    `currentSrc` from the wide light file to the wide dark one and back, with no reload. Every request a post with a
    diagram makes goes to the page's own origin.
  - The twelve wide drawings on their posts, in both themes and both languages, at 1024 and 1440 px: 24 captures in
    the evidence folder, the ones O19 shows Kane, each beside the narrow drawing as `main` shows it at that width.
  - Under another system's font: 8c's check, its fonts and its pass mark, on the twelve wide files.
- **Leaves:** for an entry that brings the writer's diagrams to the site, if one is planned later (K30: "tính sau"):
  the page asks for a wide file from 1024 px, and a `<picture>` source whose file is missing shows a broken picture,
  not the narrow one. So a writer's diagram that reaches the site needs a wide file too, unless that entry names the
  fallback. In the review of #55 (N5), with one wide file taken out of a local build, the page showed a broken-picture
  icon and the whole text alternative in a bordered frame of 768 × 278 px at 1024 and 1440 px.
- **Size:** about 160 hand-written lines (estimate: the `<picture>` and the choice by width, about 25; the stylesheet,
  about 5; the check's list and the test, about 30; the hostile cases, about 100, one or two lines each), and the
  twelve drawn files, which `count.sh` counts and the body takes out ([rules](rules.md#size)). It merged at 154
  hand-written lines: `count.sh` gives 726, of which 572 are the drawn files (#55's body, "Verification"; its review,
  item 11, found the same).

### 22a. `fix(blog): the sitemap, noindex, the shell and feed links`

- **Delivers:** what
  [the independent review of #32](https://github.com/KaneNguyen03/kanenguyen-site/pull/32#pullrequestreview-6502583932),
  which built 8d, left for later entries on the Worker's side, which 18 must not change: its Notes N2 to N6 and its S2's
  text. Each depends on 8d, as that review found it at `6b526c15`. Each line names its file and line at `main`
  `6ddfd09f`. The coordinator's reading of the review (coordinator):
  - **A listed address answers 200.** A post whose slug ends in a dot and letters or digits is listed in the sitemap and
    the feed, but its page answers an empty 404: the Worker takes the address for a file before any blog lookup
    (`apps/portfolio/cloudflare-worker.ts:129`; `:133` at `6b526c15`; N2). The post editor already refuses such a slug
    (`apps/portfolio/src/pages/admin/content/blog/AdminBlogEditorPage.tsx:1045-1046`), and so does the translation
    model (`packages/ottablog/src/ottaorm-models/PostTranslation.ts:183`); but the post model has no slug rule
    (`packages/ottablog/src/ottaorm-models/Post.ts`, and `validatePostWrite` in `packages/ottablog/src/types.ts`), so
    the API and the import still write one. This entry closes it on the page's side: a blog address whose static asset
    answers 404 is looked up as a post whatever its last segment ends in, so the page answers, as K12 gives each post
    its address. A request for a missing file under `/blog/` then costs one post lookup, as an unknown slug does today.
  - **The sitemap and the page's alternates agree.** The sitemap lists a post in its own language even when the blog's
    settings no longer support that language, while the page's alternates keep only the languages they support
    (`packages/ottablog/src/router/handlers.ts:631-635`, then `apps/portfolio/worker/lib/blog-seo-inject.ts:41-43`).
    With the settings cut to `en`, a Vietnamese post with an English translation lists `vi` in the sitemap but not on
    `/blog/<slug>`, and `/vi/blog/<slug>` answers 200 (N3). Kane's settings support both languages, so nothing shows
    today. For each post, the sitemap and the page's alternates name the same languages, each an address that answers
    200.
  - **The editor's switch "Hide from search engines (noindex)" does what it says.** The editor stores
    `seoMeta.noIndex` (`AdminBlogEditorPage.tsx:730`, `:1739`), and today the switch has no effect: the post's first
    HTML says `index, follow` (`apps/portfolio/worker/lib/blog-seo-inject.ts:57`), and the sitemap lists the post (N4,
    there since 8b). With the switch on, the post's page says `noindex` in its first HTML, in each language, and the
    sitemap leaves the post out. That is what the label says, and no more: a feed is not a search engine, so the feeds
    keep the post. In the browser the page keeps its first HTML's robots tag (`KeepHead`,
    `apps/portfolio/src/kane/lib/blog.ts:57-74`), so no file in 18's paths changes for it.
  - **The framework's shell is not indexed.** At `/admin` and `/login` it is titled "Ottabase Template App" and carries
    no robots tag (`apps/portfolio/app.html:16`; the review's S2). Its first HTML's title is `Kha (Kane) Nguyen`, the
    name the title of `apps/portfolio/index.html:8` starts with, character for character, and nothing else, so no new
    words go out under his name; and it says `noindex`. That `noindex` reaches every route the Worker gives the shell,
    not only `/admin` and `/login`: the 70 routes `apps/portfolio/worker/lib/app-routes.json` lists, `/legal/$`,
    `/changelog`, `/profile` and `/studio` among them, but for `/`, `/blog` and `/blog/$slug`, which Kane's pages answer
    first, and the six addresses 8d gives his 404
    ([#33's review](https://github.com/KaneNguyen03/kanenguyen-site/pull/33#pullrequestreview-6503532653), N4).
    `robots.txt` is not changed for `/login`: C12 takes the file from the current site.
  - **The feeds are linked.** No page links to them (N6). The four blog addresses, `/blog`, `/vi/blog`, `/blog/<slug>`
    and `/vi/blog/<slug>`, carry in their first HTML a `<link rel="alternate" type="application/rss+xml">` to the feed
    of their language: `/blog` from `apps/portfolio/blog.html`, which the static assets serve before the Worker runs
    (8b), and the other three from the injector. The browser keeps it (`KeepHead` keeps every `link[rel="alternate"]`),
    so no file in 18's paths changes for it.
  - **As merged ([#35](https://github.com/KaneNguyen03/kanenguyen-site/pull/35)):** as `2e35d4f3`, from the head
    `66ac13fe`, which
    [the confirmation of #35](https://github.com/KaneNguyen03/kanenguyen-site/pull/35#pullrequestreview-6509017771)
    passed. Its named limits, each in `apps/portfolio/worker/lib/kane-blog.ts`:
    - When D1 fails, a missing file under `/blog/` answers a 5xx with `blog-post.html`, which says `noindex`, where
      before this entry it was an empty 404; an unknown slug did the same before it (`:46-55`;
      [the first review of #35](https://github.com/KaneNguyen03/kanenguyen-site/pull/35#pullrequestreview-6507902869),
      N4).
    - A translated page reads the post's own switch with a second read (`:32-35`). If D1 fails on that read alone, the
      page answers 500 with `noindex`
      ([the re-review of #35](https://github.com/KaneNguyen03/kanenguyen-site/pull/35#pullrequestreview-6508787850),
      L1). If the post is deleted between the two reads, the page says `index, follow` for that one response, and the
      next request answers 404 (the re-review, L2).
- **Depends on:** 8d, which may touch `apps/portfolio/worker/**` and `apps/portfolio/cloudflare-worker.ts`, where its
  work is. **Runs beside:** 18, 22b, 13 and 21.
- **May touch:** `apps/portfolio/worker/**`, `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/app.html`,
  `apps/portfolio/blog.html`, `apps/portfolio/blog-post.html`.
- **Must not change:** `apps/portfolio/src/**`, `apps/portfolio/db/**`, `apps/portfolio/public/**` (`robots.txt` and
  the drawn files included), `apps/portfolio/ottabase/**`, `apps/portfolio/wrangler.jsonc`,
  `apps/portfolio/package.json`, `pnpm-lock.yaml`, `packages/**`.
- **Verification:** CI, with a test for each line, each shown failing in the comment with its fix undone locally and
  never committed:
  - the address: a post with a slug that ends in `.1` answers 200 at `/blog/<slug>` and is listed; a missing file under
    `/blog/` still answers 404;
  - the languages: with the settings cut to `en`, the languages the sitemap names for a Vietnamese post with an English
    translation equal its page's alternates, and each answers 200;
  - the switch: with it on, the post's first HTML says `noindex` in each language, the sitemap does not list the post,
    and both feeds still do; with it off, all is as before;
  - the shell: the first HTML of `/admin` and `/login` holds `<meta name="robots" content="noindex">`, and its title
    equals, character for character, the name the title of `apps/portfolio/index.html` starts with, `Kha (Kane) Nguyen`;
  - the feeds: each of the four blog addresses holds one `<link rel="alternate" type="application/rss+xml">`, to the
    feed of its language.

  Live, on a local database with 8c's five posts: each case above, the first HTML by `curl`, and the robots tag in a
  browser.
- **Size:** about 150 (estimate: the address, about 10; the languages, about 10; the switch in the injector and the
  sitemap, about 15; the shell, 2; the feed links, about 10; the tests, about 100).

### 22b. `fix(blog): the five posts' tags in their own order, and their text alternatives`

- **Delivers:** two Notes of
  [#28's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/28#pullrequestreview-6499230278), which
  built 8c, that need the converter, outside 18's paths (N4, N5). Each line names its file and line at `main`
  `6ddfd09f`. The coordinator's reading of the review (coordinator):
  - **The five posts' tags, in their own order** (N5). A post's header shows its tags in name order
    (`#architecture #aws #nodejs`), where the current site shows the post's own order (`#aws #nodejs #architecture`).
    The order comes from the framework's tag links, which keep none (`apps/portfolio/db/init.sql:263-268`), and
    `init.sql` and `packages/**` are outside this entry's paths. So the converter records each post's order in its
    `posts.meta`, the one column within reach, beside the byline it already holds there (`apps/portfolio/db/posts.ts:96`),
    and the post page shows its tags in that order (`apps/portfolio/src/kane/pages/BlogPostPage.tsx:102`). If the post
    API does not return `meta` to the page, the builder stops and tells the coordinator.
  - **A text alternative that does not run a name into its sentence** (N4). The converter joins a part's name and its
    sentence with a space only (`apps/portfolio/db/posts.ts:43`), as in "Retriever On a query, embeds the query
    text…". It joins them with ". ", which is not a new sentence. The rest of the text alternative stays 8c's.
  - The import file is made again by its command, in a `Generated-by` commit of its own ([rules](rules.md#size)).
  - **As merged ([#36](https://github.com/KaneNguyen03/kanenguyen-site/pull/36)), as `508f845a`, a named limit** (coordinator; Kane
    may change it): `/blog` and `/vi/blog` show each post's tags in the order the blog API gives them, which for the five
    posts is name order (`apps/portfolio/src/kane/pages/BlogPage.tsx:12`, `:149`), and the post page in the post's own
    order (`apps/portfolio/src/kane/pages/BlogPostPage.tsx:29-33`), "so the list and the post now disagree"
    ([the review of #36](https://github.com/KaneNguyen03/kanenguyen-site/pull/36#pullrequestreview-6509122764),
    N1). Applying the post's order to the list is not built now.
- **Depends on:** 18, which may touch `apps/portfolio/src/kane/`, where the post page is. **Runs beside:** 8d, 22a, 13
  and 21.
- **May touch:** `apps/portfolio/db/posts.ts`, `apps/portfolio/db/generated/**`,
  `apps/portfolio/src/kane/pages/BlogPostPage.tsx`, `apps/portfolio/src/kane/__tests__/five-posts.test.tsx`.
- **Must not change:** `apps/portfolio/src/kane/assets/**` (13's), the rest of `apps/portfolio/src/**`, the rest of
  `apps/portfolio/db/**`, `apps/portfolio/worker/**`, `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/*.html`,
  `apps/portfolio/public/**`, `apps/portfolio/ottabase/**`, `apps/portfolio/package.json`, `pnpm-lock.yaml`,
  `packages/**`.
- **Verification:** CI, with a test for each line, each shown failing in the comment with its fix undone locally and
  never committed; the reviewer re-runs the converter on the parent of its generated commit: identical output.
  - the tags: each of the five posts shows its tags in its data file's order;
  - the text alternatives: each of the three has ". " between a part's name and its sentence and is otherwise 8c's,
    word for word.

  Live, on a fresh local database with this entry's import, since a second import fails (11): the five posts in both
  languages, their tags and their text alternatives in a browser.
- **Size:** about 50 (estimate: the converter and the page, about 20; the tests, about 30).

### 9a. `feat(writer-api): key-authenticated drafts and publish, one post a day`

- **Delivers:** the trial's route as the start (`trial:patches/03-item6-blog-writer-route.patch`, F28): a key from a Worker secret of at least 32
  characters, compared in constant time, closed when unset; payloads checked at the boundary against the block types
  and shapes the writer may send; drafts created through the `Post` model; publish with a version snapshot; at most
  one writer post published per UTC day (C14), a second refused; the app's rate limiter in front; posts under the
  agent's own author, never Kane's account (K14).
  - **The block types, as merged ([#39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39)):** at its merge,
    `6eaa4365`, the boundary took six: `header`, `paragraph`, `list`, `code`, `table` and `quote`
    (`apps/portfolio/worker/lib/blog-writer.ts:129-161` there). It refused any other type with the type's name in its
    answer, at the draft and again at publish (`:163-168`; `apps/portfolio/worker/routes/blog-writer.ts:150`, both
    there), so it refused `warning`, `delimiter` and `references`, the writer study's other three, which Kane's post
    page did not show then
    ([the first review of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#pullrequestreview-6511098749),
    S1). Since 9b, which came after 9c, it takes all nine (`apps/portfolio/worker/lib/blog-writer.ts:150-191`), still
    refuses any other type by name (`:193-198`), and publish checks the types again at
    `apps/portfolio/worker/routes/blog-writer.ts:383`.
  - **The author (K29):** a user record: 9a adds `apps/portfolio/db/agent-author.sql`, which creates a user with the
    agent's name and no password and no other way to sign in, so Kane stays the only one who can (K10). 9a's tests
    apply it locally; 27's part of the runbook applies it to production through 4's route. The name is a setting, read from one
    place: `Kane's AI Writer` (K31, K32).
  - **The AI line, checked here too:** publish refuses a writer post unless, in each language it has, its last block
    is a paragraph that starts with the AI line's wording for that language (K22, kept as a setting) and links at least
    one source. The checking script's own check (10c) is the first; this one holds if that script is wrong or the key
    leaks.
  - **The day's limit counts publishes only:** a draft that failed its checks, or was refused at publish, uses
    nothing.
  - **A switch on the site:** a setting the writer routes read on every draft and publish, refusing both when it is
    off. Kane turns it on and off in the admin; one key-authenticated call turns it off, which 10c makes after two
    failed runs in a row ([the writer study](writer-study.md), "OPERATIONS, kill switch without a deploy").
  - **Publishing in platform mode:** the blog here is in platform mode: `apps/portfolio/ottabase/ottabase.config.ts`
    sets no `features.ottablog.mode`, and the default is `platform` (`packages/config/src/defineOttabaseConfig.ts:56`).
    Since the first update, in that mode only a platform administrator puts a post live or scheduled, through the
    CRUD gate and every editorial, translation and import path (`mayPublishInMode`,
    `packages/ottablog/src/publish-policy.ts:16-20`). A writer route that publishes through them as the agent's author
    gets a 403 or a draft, unless that author holds a system-scoped grant
    ([#22's files comment](https://github.com/KaneNguyen03/kanenguyen-site/pull/22#issuecomment-7996034583), "What
    later entries will meet"). So the key's publish, or the caller it publishes as, must be able to put a post live in
    platform mode.
- **Depends on:** 22a and 22b, which may touch `apps/portfolio/worker/**` and `apps/portfolio/db/**` too.
- **Waits for Kane:** nothing: O1 is answered (K29; the name, K31 and K32), and so is O18 (K30). The writer's posts
  carry no diagram, so the check of the writer's blocks that this entry makes takes no image, as C10 and
  [the writer study](writer-study.md) ("BLOCKS the writer may emit") have it.
- **May touch:** `apps/portfolio/worker/**`, `apps/portfolio/ottabase/**`, `apps/portfolio/db/**`.
- **Must not change:** `packages/**`, `apps/portfolio/src/**`, `apps/portfolio/wrangler.jsonc` (the key is a secret,
  not a variable).
- **Verification:** CI, with a test per case. Live: the trial's scenario again (`trial:logs/62-blog-writer-demo.txt`:
  401, 400, 201, 404 while a draft, 200 on publish) plus a second publish on the same day refused; each call's query
  count from 4's counter.
  After the 200, the post is `published`, not a draft.
- **Size:** about 450 (estimate: that patch adds 178 lines; the day rule, the block checks and the tests the
  rest).

### 9c. `feat(blog): the post page shows the warning, delimiter and references blocks`

- **Delivers:** the three block types of [the writer study](writer-study.md) that Kane's post page does not show. 9a's
  boundary took nine types at its first head, and the post page shows seven: `header`, `paragraph`, `list`, `code`,
  `table`, `quote` and `image` (`apps/portfolio/src/kane/components/PostBody.tsx:84-92`). The renderer skips a type
  its map does not hold (`packages/ottarenderer/src/scope.tsx:46-47`), so a writer post would have gone live without
  its reference list
  ([the first review of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#pullrequestreview-6511098749),
  S1). 9a, as merged, refuses the three. The writer study's C09 asks for "exactly one references block, last" in
  every writer post, and 10a builds its candidate in the types the boundary takes. The coordinator's choice, of 26
  December 2026: the page learns to show the three, the boundary then takes them again (9b), and C09 stays as it is
  (coordinator; [decisions](decisions.md#the-coordinators-choices-kane-may-change-any), C28).
  - `PostBody.tsx` passes the framework's own `Warning`, `Delimiter` and `References` in its renderer map.
  - Kane's look for them in the post page's stylesheet, `apps/portfolio/src/kane/post-body.css`.
  - Tests beside the page's existing ones, in `apps/portfolio/src/kane/__tests__/`.
  - The first-load budget measured, with 6b's `apps/portfolio/scripts/first-load.mjs`.
  - What the framework has, as read in its code at `6eaa4365`, not rendered: the three components are in
    `packages/ottarenderer/src/components/` (`Warning.tsx`, `Delimiter.tsx`, `References.tsx`), exported by the
    package (`packages/ottarenderer/src/index.ts:36`, `:51`, `:57`) and in its default map
    (`packages/ottarenderer/src/renderers.ts:42`, `:45`, `:61`), which the map Kane's page passes takes the place of
    (`packages/ottarenderer/src/OttaRenderer.tsx:38`). Neither `post-body.css` nor `apps/portfolio/src/kane/index.css`
    has a rule that names them.
  - **For the coordinator:** when the pull request opens, screenshots of the three blocks go to Kane on the tracking
    item. His answer is not a condition of the merge, since no public page shows them until a writer post does
    (coordinator).
  - **The accessed date, stored and not shown**
    ([the review of #42](https://github.com/KaneNguyen03/kanenguyen-site/pull/42#pullrequestreview-6513081106), N4):
    every writer reference carries the day it was read, which C09 asks for and the gate sets, not the model
    ([the writer study](writer-study.md), C09 and "The model does not choose … the references' access dates"). The
    framework writes it as "(accessed …)", in English in both languages
    (`packages/ottarenderer/src/components/References.tsx:67`), and 9c's stylesheet hides it
    (`apps/portfolio/src/kane/post-body.css:282-284`). The study does not ask for it to be shown. The review judged
    hiding it better than showing English on `/vi`, which would make the two languages differ; showing it in the
    page's own language would need a renderer of the site's own. In the review's local run on `7b318cf5`, the date stayed only in
    the page's `textContent`: `innerText`, a selection and a copy left it out, and the accessibility tree had no node
    holding "accessed".
  - **Limits of the framework's renderer, named, not fixed here** (the review of #42, from its local run on
    `7b318cf5`, not a deployed site):
    - **Class names in a stored `style` or `language`** (N1): the references renderer puts the stored `style` into
      the block's `class` unchecked (`References.tsx:97`), and the code renderer does the same with a code block's
      `language` (`packages/ui-code-highlight/src/CodeBlock.tsx:205`, `:215`). The key cannot send class names there
      (9b), but a row written by SQL or in the admin can: in the review's run a references `style` of
      `numbered fixed inset-0 z-50 bg-paper overflow-auto text-4xl` covered the whole viewport at 390 and 1440 px,
      over every header link, and a code `language` holding the same classes did the same, a path the page had before
      9c. A named limit of the page.
    - **Wrong types stop the whole body** (N2): the references renderer calls `item.url?.trim()` and renders the
      fields as React children (`References.tsx:88`, `:45-70`), so a stored block of the wrong types throws: in the
      review's run, `items` as a string or an object, an item that is `null`, `url` as a number or an array, and
      `title` as an object each did. Kane's `BodyBoundary` (`apps/portfolio/src/kane/pages/BlogPostPage.tsx:35-50`)
      contains the throw and shows only "The body of this post could not load. Reload the page to try again." in place
      of the whole body; the header stays, and a reload does not help. The page did so before 9c too: a table block
      with `content: 5` gives the same line. The key cannot send these shapes, since 9b's boundary checks each field
      (`apps/portfolio/worker/lib/blog-writer.ts:134-148`, `:187-190`). A `note` of `0` prints `0`.
    - **A refused address stays a link** (N3): an address the framework's `sanitizeUrl` refuses becomes `href="#"`
      (`packages/utils/src/sanitize.ts:351-389`), and a reference's link keeps `target="_blank"`
      (`References.tsx:49-65`), so it can still be clicked and opens the post again in a new tab; with no title, its
      text shows the raw address. In the review's run this held for `javascript:` (in any case, after spaces, with a
      tab inside), `data:`, `vbscript:`, `//host`, `/\host` and a bare `example.com/x`; no script ran and no request
      left. Some addresses stay live links: `http:`, relative ones (`/blog`, `../up`, `#frag`), `mailto:`, and https
      with a user part, shown as `user:secret@example.com/…` when there is no title. The page's paragraph links have
      the same allowlist. The key sends only https addresses with a host (9b), and 10a narrows them further.
    - **"Reference n", in English** (N5): the references renderer puts `aria-label="Reference n"` on a plain `span`,
      in English in both languages (`References.tsx:41`). In the review's run Chromium exposed it as a `generic` named
      "Reference 1", while Playwright's `ariaSnapshot` read `[1]`. What a screen reader says will vary, and CSS cannot
      change it.
  - **What its tests do not catch, a named limit** (the review of #42, N6): two wrong changes passed 9c's tests in
    the review's run, and only its live run caught them. The delimiter drawn as a bare `<hr />` in the map: the
    delimiter test (`apps/portfolio/src/kane/__tests__/post-body.test.tsx:168-177`) checks only the role and the
    text, so `.otta-delimiter--star` then styles nothing. And the warning's triangle drawn in the card's own colour,
    `var(--paper-2)`: no test reads that rule (`apps/portfolio/src/kane/post-body.css:233-236`).
- **Depends on:** 9a, whose boundary refuses the three. **Runs beside:** 13, 20, 21 and 23. 9b and 19 start after
  it: 9b takes the three again once the page shows them, and 19 may touch `PostBody.tsx`, `post-body.css`,
  `diagrams.test.ts` and `post-body.test.tsx` too.
- **Waits for Kane:** nothing.
- **May touch:** `apps/portfolio/src/kane/components/PostBody.tsx`, `apps/portfolio/src/kane/post-body.css`,
  `apps/portfolio/src/kane/__tests__/**`.
- **Must not change:** `packages/**`, `apps/portfolio/worker/**`, `apps/portfolio/src/kane/assets/**` (13's).
- **Verification:** CI. Live, on a local build: a local post that holds the three, in both languages and both themes,
  at a phone width and a desktop width; each block found in the page; every link of a reference carries the page's
  `rel` (K24); no request to another host. None of Kane's five posts holds one of the three (8c's import,
  `apps/portfolio/db/generated/posts.sql`, holds `header`, `paragraph`, `list` and `image` blocks only), so no page
  of his changes: shown by comparing his pages with `main`'s. The budget step's figures.
- **Size:** about 110 (estimate: the map and its imports, about 5; the stylesheet, about 45; the tests, about 60).

### 9b. `feat(writer-api): translations, tags and the kept check report`

- **Delivers:** a Vietnamese translation for a writer post; tags; the check report stored in an app-owned table,
  readable only with the key or by the owner, never through the public API. The report records a hash of the content
  it checked, in both languages; publish is refused for a post with no stored report, one that did not pass, or one
  whose current content, in either language, no longer matches that hash. The hash is taken over the content as it
  will be published, the AI line included: the checking script adds the line, then hashes, then sends (10c), and
  publish recomputes it. A translation added to or changed on a post that is already published is refused: after
  publishing, corrections are Kane's, in the admin. The new table ships as a migration through 4's route.
  - **Tags and translations in platform mode** (9a's): only a platform administrator creates, renames or deletes the
    blog's shared vocabulary of tags, categories and series, through `/api/ottaorm`, `/api/admin/crudhub` and the
    import (`refuseTaxonomyWrite`, `apps/portfolio/worker/routes/ottaorm-crud.ts:116-167`); a tag link is added or
    removed only on a post the caller may manage, with a term that exists
    ([#22's files comment](https://github.com/KaneNguyen03/kanenguyen-site/pull/22#issuecomment-7996034583), "What
    later entries will meet"). So the key, or its caller, must be able to link a tag to a writer post, and a new tag
    needs a caller who may create one, which only a platform administrator is. On `main` at `0483b550` the key uses
    only tags that exist and creates none: it looks up each slug it is sent among the tags of type `post` with no
    organization in the site's app, refuses an unknown one with 422 `UNKNOWN_TAG`, and writes links only
    (`apps/portfolio/worker/routes/blog-writer.ts:282-296`; coordinator,
    [decisions](decisions.md#the-coordinators-choices-kane-may-change-any), C32). A translation goes live only through
    a caller that may publish, as 9a's post does.
  - **The three blocks again, after 9c:** once 9c is merged, the boundary takes `warning`, `delimiter` and
    `references` again, with the checks commit `994be60c` removed from `apps/portfolio/worker/lib/blog-writer.ts`,
    which 9a's first head had for them
    ([the first review of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#pullrequestreview-6511098749),
    S1; C28).
  - **The references block's `style`, and a code block's `language`, at the boundary**
    ([the review of #42](https://github.com/KaneNguyen03/kanenguyen-site/pull/42#pullrequestreview-6513081106), N1):
    on `main` at `0483b550` the boundary takes a references block's `style` only as `numbered` or `footnote`
    (`apps/portfolio/worker/lib/blog-writer.ts:188`), and a code block's `language` only as 1 to 32 lowercase letters,
    digits and `+#.-`, the first a letter or a digit (`:168-170`), at the draft (`:253`) and again at publish
    (`apps/portfolio/worker/routes/blog-writer.ts:383`). Only a row written by SQL or in the admin can hold class
    names there, a named limit of the page (9c).
  - **A limit on drafts:** nothing caps them today, and one address can write about 145 MB an hour, against the Free
    plan's 500 MB a database (the first review of #39, N2). At most 10 drafts created by the writer in one UTC day,
    the day the publish limit uses (`apps/portfolio/worker/routes/blog-writer.ts:117`, `:406`); the next is refused. The
    limit and its number are the coordinator's choice, of 26 December 2026 (coordinator;
    [decisions](decisions.md#the-coordinators-choices-kane-may-change-any), C29).
  - **Slugs:** a slug's uniqueness is also checked against translation slugs, and a slug the routes reserve, `index`
    at least, is refused. The route checks posts (`apps/portfolio/worker/routes/blog-writer.ts:200`,
    `packages/ottablog/src/slug-utils.ts:35-54`); since 9b it also checks translation slugs
    (`apps/portfolio/worker/routes/blog-writer.ts:201`, `:249`). In the first review of #39 (N3) a draft took the slug
    of Kane's Vietnamese translation, and a translation whose slug a post holds is not saved
    (`packages/ottablog/src/ottaorm-models/PostTranslation.ts:615-630`, `:716`); and `/blog/index` answered 307 to
    `/blog` while the sitemap and the feed listed it.
  - **The feeds name the agent:** a writer post's item in the feeds names the agent as its author (K14); Kane's own
    items stay as they are. Today an item carries a title, a link and its guid, a date and an excerpt, and no author
    (`apps/portfolio/worker/lib/kane-feeds.ts:137-139`), so a reader cannot tell a writer post's item from his (the
    first review of #39, N7). That the feed names the agent is the coordinator's choice, of 26 December 2026
    (coordinator; [decisions](decisions.md#the-coordinators-choices-kane-may-change-any), C30).
  - **`noIndex` only as a boolean:** the writer stores a post's or a translation's `seoMeta.noIndex` only as `true` or
    `false`. The page and the sitemap take only `true` as on (`apps/portfolio/worker/lib/blog-seo-inject.ts:36`,
    `:67`; `apps/portfolio/worker/lib/kane-feeds.ts:62`), while the editor shows any other truthy value as on, such as
    `"true"`, `1` and `"false"` (`apps/portfolio/src/pages/admin/content/blog/AdminBlogEditorPage.tsx:455`, `:1735`;
    [#35's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/35#pullrequestreview-6507902869), N1).
    9a's route takes no `seoMeta` at all (`apps/portfolio/worker/lib/blog-writer.ts:211-222`).
  - **9a's words test:** its pattern for K32's row takes a re-aligned table, and its read of the config names the
    writer's row (`apps/portfolio/worker/routes/__tests__/blog-writer-author.test.ts:200`, `:202`). Today a
    formatter that re-aligns K32's table turns `portfolio` red on a pull request that changes only documents, and the
    config is read from the first plugin row
    ([the confirmation review of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#pullrequestreview-6511690420),
    N10 and N11).
  - **A named limit, not work:** the route's own "only a draft" check
    (`apps/portfolio/worker/routes/blog-writer.ts:368`) has no test of its own (the confirmation review of #39, N12, at
    9a's code). What follows is read in the code on `main`, not run. With the check removed alone, a post that is not a
    draft meets the route's next checks first: a translation that is no longer a draft is refused with a 409 of its own
    (`:374-376`), an image, a text or an AI line the route refuses with 422 (`:381-385`), a post with no stored report
    with 422 `NO_REPORT` (`:390`), and one whose report did not pass or does not cover it with 422 (`:391-402`). Only a
    post that passes them all reaches the guard inside the batch (`:68`, read back at `:429`), which gives the same 409
    and writes no version. The test of a post in another state stores a passing report first
    (`apps/portfolio/worker/routes/__tests__/blog-writer.test.ts:112-117`, `:824-832`), so it would still pass.
  - **A named limit, not work: a translation row in the post's own language**
    ([the review of #44](https://github.com/KaneNguyen03/kanenguyen-site/pull/44#pullrequestreview-6519615806), N3).
    On `main` at `0483b550` publish keys each language's hash by the row's language
    (`apps/portfolio/worker/routes/blog-writer.ts:371-386`), so such a row takes the post's place in the hash, and the
    post row is then compared with no report. Only raw SQL can write such a row: the framework's translation route
    refuses it (`packages/ottablog/src/router/handlers.ts:1183-1184`), and the key's translation is always the
    Vietnamese one of an English post (`apps/portfolio/worker/routes/blog-writer.ts:246-248`, `:255`). In the
    review's local run on `ba7b3026`, with a report stored, an `en` row copied from the post by SQL and the post's title then
    changed by SQL, publish answered 200; the page showed the copied row's reported title, and the feeds, which read
    the post row (`apps/portfolio/worker/lib/kane-feeds.ts:107`), would show the changed one.
  - **An excerpt sent empty is stored as absent** (the review of #44, N5): the boundary turns it into no excerpt
    (`apps/portfolio/worker/lib/blog-writer.ts:258`), so the blog API answers `"excerpt":null` for it, where 9a's route
    stored `''` and answered `""`. In the review's local run on `ba7b3026` the page's description and the feed item were the same
    on both. Only writer posts are affected.
  - **The fingerprint's size** (the review of #44, N6): publish binds into its write batch a fingerprint of the post,
    its translations, its tags and its report as it read them (`apps/portfolio/worker/routes/blog-writer.ts:44-52`,
    `:60`, `:404`, `:411`): up to about 1.7 MB, the post's and the translation's stored columns, each quoted: the review
    of #44 measured about 1.57 MB for a post and a translation each sent at 256 KiB with apostrophes, and a post sent
    without `Content-Length`, whose length the route then counts in UTF-16 units
    (`apps/portfolio/worker/routes/blog-writer.ts:148-152`), can hold up to the framework's 512 KB
    (`packages/ottablog/src/types.ts:417-418`): with half its characters three-byte letters and half apostrophes, about
    1.70 MB by the arithmetic of [the review of
    #45](https://github.com/KaneNguyen03/kanenguyen-site/pull/45#pullrequestreview-6520964128), not measured.
    In its local run on `ba7b3026` the review of #44 measured 1,566,486 bytes for a post content of 261,823 bytes with
    apostrophes, which `quote()` doubles, and doubles
    twice for the translation, quoted inside and again as the joined list: 78% of D1's documented 2,000,000-byte limit
    for a string or a row; the statement's text was 1,624 bytes against 100 KB. Measured on a local D1 only, not on a
    real D1; 27 tries it on the real D1 only if Kane's answer to O21 allows it.
- **Depends on:** 9a, and 9c, after which its boundary takes the three blocks again.
- **May touch:** `apps/portfolio/worker/**`, `apps/portfolio/ottabase/**`, `apps/portfolio/db/**`.
- **Must not change:** `packages/**`, `apps/portfolio/src/**`.
- **Verification:** CI, with a test per case: the eleventh draft of a UTC day, a translation's slug and `index`, the
  feeds' author, `noIndex`, and the words test. Live: create, translate, tag, store a passing report, publish; the
  post and its translation are public at both addresses; the report is in no public response; a failing report
  blocks publish; a draft edited after its report passed, in either language, is refused at publish until a new
  report covers it. The migration
  file applies to a local copy of 4's schema (this is where F13's open point, a migration that changes the schema, is
  verified). A writer post holding each of `warning`, `delimiter` and `references` is published, and each shows on
  its page.
- **Size:** about 450 (estimate).

### 23. `fix(admin): the admin lists, opens, edits and deletes the site's posts` (its first step is not a pull request)

- **Delivers:** what
  [the first review of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#pullrequestreview-6511098749)
  found (N1): on `main` the admin's blog list shows none of the site's posts, Kane's five included, and the owner's
  `PATCH` and `DELETE` of one answer 404. The reviewer of #35 could not open the five posts in the local editor
  either: "`GET /api/ottaorm/posts/kane-post-typescript-utility-types` answered 404 to the signed-in owner, and so did
  the translations route, while posts made by the import opened"
  ([#35's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/35#pullrequestreview-6507902869)). Seen
  on local builds; not checked on a deployed site. In two steps:
  1. **The cause, found: by design, not a defect.** This step changed no file and opened no pull request. It ran on 26
     December 2026, on a local build of `main` at `62ab73b0`, and was not checked on a deployed site; its report went
     to the coordinator. The coordinator's reading of that report, each fact as the code on `main` at `6e161851`
     has it, which differs from `62ab73b0` only under `site/docs/` (coordinator):
     - The admin opens in the scope of Kane's own organization, his workspace, because a session always holds one:
       every sign-in makes sure his account has a workspace, and makes one when it has none
       (`apps/portfolio/worker/lib/auth-utils.ts:171-178`; `apps/portfolio/worker/lib/user-provisioning.ts:263-264`),
       the session takes the organization he chose, or else his earliest (`packages/auth/src/session-store.ts:281-293`),
       and the app's security context takes the session's (`apps/portfolio/worker/lib/auth-utils.ts:415-418`). Only a
       Platform pick his browser holds changes that (`apps/portfolio/src/lib/auth.ts:96-99`; below).
     - The site's posts, his five and the writer's, have no organization (`apps/portfolio/db/posts.ts:98`, `:115`;
       `apps/portfolio/worker/routes/blog-writer.ts:112`): they are the platform's posts. The posts' access rule gives
       a session that has an organization only that organization's posts
       (`packages/ottaorm/src/rls/registry.ts:217-218`). List and open
       (`packages/ottaorm/src/rls/secure-crud.ts:442-446`), edit (`:506-517`), delete (`:550-561`) and the
       translations route (`packages/ottablog/src/router/handlers.ts:1088-1093`) each read through that rule, so each
       fails for that one reason.
     - The framework has a scope for them. The rule gives a platform admin with no organization the posts that have
       none (`registry.ts:203-214`). A platform admin who picks "Platform" in the organization menu, in the header
       above the admin (`apps/portfolio/src/components/OrganizationSwitcher.tsx:35-38`, `:107-118`), sends the
       platform value in `X-Org-Id` (`apps/portfolio/src/ottabase/components/layout/ControlsSection.tsx:15-21`;
       `apps/portfolio/src/lib/api.ts:278-280`), and the security context then has no organization
       (`auth-utils.ts:412-425`). In the local run, list, open, edit, delete and the translations route all worked
       there on `main`, with no change. The browser keeps the pick across reloads, and drops it whenever the app clears
       his session in that browser: at sign-out, on a 401 that ends the session, or after a password change
       (`apps/portfolio/src/lib/auth.ts:137-143` and `:155-169` at `6e161851`, which are `:134-140` and `:152-166` on
       `main` since 23's fix; `apps/portfolio/src/lib/api.ts:212`, `:221`;
       `apps/portfolio/src/pages/user/PasswordCard.tsx:70`; `packages/auth/src/react-hooks.ts:64-76`, `:231-242`); it
       does not follow him to another device, since the server keeps no "Platform" choice (`ControlsSection.tsx:32`).
     - A post created or imported in the admin while it is in the workspace's scope gets that organization
       (`registry.ts:229`, `packages/ottaorm/src/rls/engine.ts:380-391`; `handlers.ts:2966-2967`). It is public, since
       in platform mode the blog's lists do not filter by organization (`handlers.ts:748-752`, `:1767`, `:1773`); but
       it is not among the site's posts in the admin's Platform list (`registry.ts:210-213`), and its translation,
       which takes the post's organization (`handlers.ts:1193-1199`), is left out of the Vietnamese list, which takes
       only translations with no organization (`handlers.ts:1965`, `:510-514`).
     - The ways tried, in the local run, with their results as the report gives them:
       - A0, no change: Kane picks Platform, and every action works. The report counts one pick per browser; the code
         drops the pick whenever the app clears his session in that browser (above), so he picks again after each.
       - A1, a platform admin with no stored choice starts in Platform scope: one line in `resolveEffectiveOrgId`
         (`apps/portfolio/src/lib/auth.ts:97`) and one test. In a fresh browser the admin opened in Platform scope and
         listed the site's posts, a pick of the workspace held across a reload, and the public pages answered as
         before. Its editor, save and delete were not run in a browser: A1 sends the requests A0 sends.
       - A2', Kane has no workspace: every action worked by default once his membership was deleted and the sign-in
         hook was changed (`auth-utils.ts:171-178`). Create-owner still makes a workspace on a fresh setup
         (`apps/portfolio/worker/bootstrap/routes.ts:628-645`), so it needs that change too, or a step in the
         runbook. It changes how he signs in, and removes his workspace.
       - B1, the posts carry his workspace: the admin's default scope shows his five, but not the writer's post, and
         the Vietnamese list leaves out their translations (`handlers.ts:1965`).
       - C, a list of the app's own: the other three actions still fail, since the editor and the delete still read
         through the rule. Not tried; the report's reading.
  2. **The fix: A1**, the coordinator's choice, of 26 December 2026; Kane may change it (coordinator;
     [decisions](decisions.md#the-coordinators-choices-kane-may-change-any), C31). In `resolveEffectiveOrgId`
     (`apps/portfolio/src/lib/auth.ts:97`), a platform admin whose browser holds no choice starts in Platform scope,
     as one whose browser holds "Platform" does on `main`. A browser that holds a value keeps what `main` did before
     23: "Platform" if it holds that, else the session's organization, which a pick in the menu also sets
     (`auth.ts:96-99`; `apps/portfolio/src/ottabase/components/layout/ControlsSection.tsx:32-33`). While he has one
     organization, a pick of the workspace lasts until the app clears his session in that browser; after that, and in
     a browser that holds no pick, the admin opens in Platform scope.
     No server code changes. A2' and B1 are not taken, for the reasons above.
     - **Pages that set the scope themselves** (the reviews of
       [#41](https://github.com/KaneNguyen03/kanenguyen-site/pull/41#pullrequestreview-6512293806), N6, and of
       [#43](https://github.com/KaneNguyen03/kanenguyen-site/pull/43#pullrequestreview-6514107438), N3): an
       organization's settings page and its members page store that organization as the scope when they open
       (`apps/portfolio/src/pages/admin/access/organizations/OrganizationSettingsPage.tsx:65-70`,
       `OrganizationMembersPage.tsx:69-74`); the registration page stores a new organization only once it creates one
       (`OrganizationRegistrationPage.tsx:79-82`, `:114`), not when it opens. After any of them the admin is out of
       Platform scope, in an organization's (his workspace's, in each case of the review of #43's local run), until
       Kane picks Platform or the app clears his session in that browser. They are the template's pages, and this entry
       leaves them as they are.
     - **A named limit of its test, not fixed here** (the review of #43, N2): the test's second line, an account with
       `platformAdmin: false` and no permissions (`apps/portfolio/src/lib/__tests__/auth.test.ts:40`), does not
       separate a platform admin from an org admin, or from an account whose session omits the flag. In that review's
       local run at `5afdda70` the test still passed, 6 of 6, with the condition written as
       `(isPlatformAdmin(user) && storedOrgId === PLATFORM_ORG_SENTINEL) || (isOrgAdmin(user) && storedOrgId === null)`,
       and as `user?.platformAdmin !== false && (storedOrgId === PLATFORM_ORG_SENTINEL || storedOrgId === null)`.
       Today no such account can sign in (K10), and the server ignores the platform value in `X-Org-Id` from anyone
       but a platform admin (`apps/portfolio/worker/lib/auth-utils.ts:412-413`).
- **Depends on:** 9a, whose route makes the writer post this entry's Verification lists. **Runs beside:** 9c, 19,
  9b, 10a, 10b, 13, 20 and 21: its two paths are outside every glob of theirs
  ([the check](#checking-the-may-touch-globs)). 10c waits for this entry's merge, since its "for Kane to read or delete
  in the admin" rests on this entry for the default.
- **Waits for Kane:** nothing. The choice of A1 is the coordinator's, and Kane may change it (C31).
- **May touch:** `apps/portfolio/src/lib/auth.ts`, `apps/portfolio/src/lib/__tests__/**`.
- **Must not change:** `packages/**`, `apps/portfolio/worker/**`, `apps/portfolio/src/kane/**`.
- **Verification:** the first step's facts are above, each with its file and line. The fix: CI, with the test, which
  fails on the unchanged line. Live, on a local build, in a fresh browser as the owner: the admin opens in Platform
  scope; its list shows Kane's five posts and a writer post; one opens in the editor, an edit is saved, a delete
  removes a post. Picking the workspace holds across a reload. A browser that already holds the workspace's id needs
  one pick. A request with no session is refused as on `main`. Kane's public pages answer as on `main`. And two
  things the first step did not run: the writer's switch turned off and on in the admin's blog settings under
  Platform scope; and each other admin page that follows the active organization opens under Platform scope without
  an error, each named, the three that set the scope themselves among them (above).
- **Size:** about 10 (estimate: the first step's patch changes one line and adds a test of four lines; the doc comment
  above the function describes the line it changes).

### 10a. `feat(writer): sources, candidate format, structural checks and a dry run`

- **Delivers:** `site/writer/`, Node's standard library only (C18):
  - the allow-list of sources, each with its host, path pattern, feed and licence class. It holds the sources of two
    licence classes only, open licence and repository licence, as [the writer study](writer-study.md)'s paragraph
    "Carried from the survey: sources and licence classes" lists them: Kane chose group 1 (K33), which the item's
    text named source by source, as K33 records.
    Every other source of the study stays out of the list. It is where links narrow. On `main` at
    `0483b550`, after 9b, the boundary takes an https address with a user part, to an IP address, in punycode, and
    `https:///x`, alike in a link of inline text (a paragraph, a list item, a quote's caption, a warning's message) and
    in a reference's address, since it asks each only for the `https:` scheme and a host
    (`apps/portfolio/worker/lib/blog-writer.ts:47-54`, read for a link at `:40` and `:77`, for a reference's address
    at `:140`; for 9a's links, live in
    [the first review of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#pullrequestreview-6511098749),
    N5). The page then shows such an address as a live link, a user part included
    ([the review of #42](https://github.com/KaneNguyen03/kanenguyen-site/pull/42#pullrequestreview-6513081106), N3).
    The writer study's C01 refuses user info, a port and a fragment; 10a holds that, since neither the boundary nor
    the page does;
  - discovery (items at most 48 hours old, nothing repeated) and fetching (HTTPS GET, allow-listed paths only, private
    addresses refused, size and time caps). The fetcher's `User-Agent` is a value of the config: as 10a builds it, a
    generic name with no person's name, no address and no contact; 24 sets it from Kane's answer to O20 (K37), to
    `kanenguyen-writer/1.0 (+https://kanenguyen.com)` (coordinator; C34);
  - the candidate post as a strict JSON format, in the block types the boundary takes once 9b is merged: 9a's six,
    and the three 9b takes again (9c); its `tags` 1 to 5 tag slugs of 40 characters at most, which 10a checks for
    their number, their shape and their length only (the writer's checks C09 and C12): whether the site has each is
    the site's check, since the key refuses an unknown slug with 422 `UNKNOWN_TAG` (C32), and the dry run's draft is
    then left without tags
    ([the first review of #46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46#pullrequestreview-6521397434),
    N6);
  - the structural checks: format, every link on the allow-list and fetched in this run with 200, structure and
    length, and a screen of source text for instructions aimed at the agent. The screen's look for bidi-control and
    tag characters reads the extracted text before normalization removes them: as copied in
    [the writer study](writer-study.md), check C11 reads `T`, which `N` has already cleaned, so it could never fire;
  - a check that refuses a title, an excerpt, a tag or an author's name longer than a limit this entry sets, or
    holding any of these: a C0 control (U+0000 to U+001F) or U+007F; a line or paragraph separator (U+2028,
    U+2029); a direction control (U+202A to U+202E, U+2066 to U+2069). A title, an excerpt, a tag and an author's
    name are each one line, so a tab and a line break are refused too. 8b's injector writes
    each into the first HTML as it is: 10,000-character values gave a 448,691-byte page and took the injector 15.4 ms,
    against 0.6 ms for a plain post, and an override reorders how a title shows
    ([#20's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/20#pullrequestreview-6480677390), N5
    and N6). In the writer this check is called C12, and it is not decision C12 (the first review of #46, N9;
    [`site/docs/writer.md`](writer.md), "The checks");
  - a dry run that runs everything against a local Worker and publishes nothing; this entry has no publish code;
  - `site/docs/writer.md`, and its line in the [index](README.md).
  - **A heading before the references block** (coordinator;
    [decisions](decisions.md#the-coordinators-choices-kane-may-change-any), C33): a reader sees a level-2 heading
    directly before the references block of a writer post, "References" in an English post and "Nguồn tham khảo" in a
    Vietnamese one, two values of the writer's config. Whether the candidate carries the heading and a check holds it,
    or the checking script adds it, is 10a's to choose and report. The coordinator's choice, of 27 December 2026; Kane
    may change it. The block has no heading of its own (`packages/ottarenderer/src/components/References.tsx:96-103`;
    [the review of #42](https://github.com/KaneNguyen03/kanenguyen-site/pull/42#pullrequestreview-6513081106), N7). The same review
    measured the `line` delimiter's 1 px hairline at 1.6:1 in the light theme and 1.73:1 in the dark one, against 5.2:1
    and 6.2:1 for star and dash, on a local build of `7b318cf5`; the key sends a delimiter only as `{}`
    (`apps/portfolio/worker/lib/blog-writer.ts:186`), which draws star.
  - **The writer's diagrams (K30):** the writer's posts carry no diagram. Kane's answer to O18 is
    "Chưa có hình, tính sau" (no pictures yet; to be worked out later), so C10 stays as it is: the writer sends no
    images, and the candidate format has no image block. No entry plans a way for the writer's diagrams to reach the
    site; if one is planned later, it is a new entry, as K30's option said.
  - **As merged ([#46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46)):**
    - The allow-list, `site/writer/allowlist.json`, holds eighteen entries, and six are enabled: React's docs and blog
      (`react-dev`), web.dev (`web-dev`), Chrome for Developers' blog (`chrome-blog`), the V8 blog (`v8-blog`),
      PostgreSQL's release notes (`postgresql-release-notes`) and arXiv cs.SE (`arxiv-cs-se`). The twelve others are
      off, each for the reason its entry gives, read on 27 December 2026: the Cloudflare docs and changelog, whose
      feed announces 10,780,414 bytes, past the fetcher's 5 MB cap, and which has no other feed in the study; the
      WHATWG blog, whose licence page as the entry names it, the blog's home page, states no licence, only a Copyright
      link; the RFC Editor, whose licence page names the Trust Legal Provisions and links them as a PDF, but does not
      itself state the grant of unmodified, attributed excerpts that the study quotes; and all nine repository-licence
      sources, the GitHub release feeds, because `github.com/robots.txt` disallows `/*.atom$` for every agent of its
      `User-agent: *` group, so their feeds cannot be read.
    - What to do about those nine is answered: on 27 December 2026 Kane asked for a legitimate way to read GitHub's
      releases to be found and reported to him (K35), and on 28 December he chose to use them through GitHub's API,
      with a link and a short quotation only (K36). Entry 24 reads seven of the nine that way, and leaves TypeScript
      and workerd off (coordinator).
    - The three dry runs, the author's, ran in a container on the code of `42b43c17` against a local Worker, not a
      deployed site, with the feeds read on 27 December 2026 and each run given its window's date;
      [the first review of #46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46#pullrequestreview-6521397434)
      confirms them against the author's verification comment (item 9):
      - The window of 15 December: the six enabled feeds answered 200, three items were found, three documents were
        fetched, each with 200 and past the screen, every check of 10a passed with `passed` false, and the draft
        stage's four calls answered 201, 200, 200 and 200.
      - The window of 17 December: the six feeds answered 200, two items were found, three documents were fetched,
        each with 200 and past the screen, C02 and C09 failed with `passed` false, and the draft stage's four calls
        answered 201, 200, 200 and 200.
      - The window of 27 December: the six feeds answered 200 and held no new item, a result reported as such, with
        nothing fetched, no candidate and no call to the Worker.
    - Its named limits are in [`site/docs/writer.md`](writer.md), "Limits".
- **Depends on:** 9b.
- **Waits for Kane:** nothing: the source list is answered (K33), and so is O18: no diagrams (K30).
- **May touch:** `site/writer/**`, `site/docs/writer.md`, `site/docs/README.md`, `.github/workflows/site-ci.yml`.
- **Must not change:** `apps/**`, `packages/**`.
- **Verification:** unit tests, `site/writer/**/*.test.mjs` on Node's own runner, which this entry adds to CI as the step
  `node --test "site/writer/**/*.test.mjs"`: a good candidate passes, and each broken one fails exactly its check. Live: three dry
  runs on the real feeds, their reports in the comment. How the three days are taken is the coordinator's reading, of
  27 December 2026 (coordinator): each run takes the 48-hour window of a different day, on the real feeds; the feeds
  may all be fetched on one day, with each run's date given to the run as an argument; no machine's clock is set. A
  window with no new item is a result, reported as such. What this does not show: a feed that changes or fails between
  days, which the dry runs of 10b and the scheduled runs meet.
- **Size:** about 550 (estimate, from the check definitions in [the writer study](writer-study.md)). It merged at
  2,165 hand-written lines, as `site/checks/count.sh` counts them on its branch against `main` before its merge
  ([the fourth confirmation of #46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46#pullrequestreview-6522518144),
  item 6): code 984, tests 905, the allow-list and the config 274, and CI 2, summed per path as `count.sh` sums them.
  Why, in the first review of #46's words at 1,793 lines (N8): "the estimate counted the check definitions only, and
  the entry also asks for the fetcher, robots.txt, extraction, discovery and the dry run". 10b's and 10c's estimates,
  below, are read with this in mind.

### 10b. `feat(writer): content checks against the sources, in both languages`

- **Delivers:** quotations verbatim and capped by licence class; overlap with each source capped; every number,
  version, date and API name found in a cited source; a second model, with no tools, labels each sentence against the
  sources, and code verifies every quotation it gives; no topic repeated within a window. The English post is written
  from the sources and the Vietnamese one from the English: the claim and hard-token checks run on both, the overlap
  check on the English. Thresholds start from [the writer study](writer-study.md)'s values; 10b changes none of them,
  and 25 sets them (K39). 10a's refusal of a title, an excerpt, a tag or an author's name, over its limit or holding a
  character 10a refuses (a C0 control or U+007F, U+2028 or U+2029, a direction control), runs on the Vietnamese post
  too.
  - **As merged ([#48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48)):** as `1983622e`, from the head
    `2c7ef946`, GitHub's merge of `main` into `fed0edfc`, which brings only `site/docs/plan.md` and
    `site/docs/decisions.md`;
    [the fourth review of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6529845482),
    a confirmation, passed `fed0edfc`. The sentence on thresholds above, "Waits for Kane" and "Verification" say what
    K39 changed.
    - The thresholds are [the writer study](writer-study.md)'s, none changed ("Thresholds are the study's, none
      changed", #48's body, "Tradeoffs"). No model was called: each of the four reviews says that no model was called
      by it or by any code it ran, and the author's verification at `fed0edfc` that "No model was called: K38's key
      file is not there yet." The real runs with the second model and the thresholds are 25's (K39).
    - What the rounds of review changed from this entry's first text, each in [`site/docs/writer.md`](writer.md):
      the sentences the first review's S3 added, a quote's caption and a reference's title and note, which a reader
      sees, are read by C06a and C06b but left out of C06b's 50% share and C09's section counts
      ([the second review of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6528437671),
      S-A); a date written with slashes is read as a date in an English post too, either way round, and in a source
      both ways round (the second review, S-B; the third, S-1, below); and the key is struck out of the second model's
      reply, from its raw text
      ([the first review of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6525764802),
      N3) and from each string value it decodes to (the second review, L3, closed by
      [the third review of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6529310062)).
    - Its named limits are in [`site/docs/writer.md`](writer.md), "Limits". Three of them, each its review's:
      - A source's date written with slashes whose day and month are both 12 or less grounds a post's date of either
        reading (the third review, S-1). That review proposed a stricter rule: "when both readings of a source's slash
        date are valid, ground only a post date written with the same slashes and digits (the post's own two-reading
        key), and give a source a reading's keys only when it is the one valid reading." #48 recorded the limit
        instead, with the line the coordinator chose (the author's verification at `fed0edfc`); the rule is a later
        change, which 25 shows Kane (25; coordinator).
      - "a quotation may end at an apostrophe or a hyphen inside a word" (the second review, L1), in C04 and as
        C06b's evidence.
      - The unit rule refuses some good posts (the second review, L2); 25's real runs measure how often (25).
  - **What the reviews of 10a leave to this entry** ([#46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46)).
    The second and third confirmations give N-f and N-g to this entry; every other item here, and what 10b does with
    each, is the coordinator's reading of the reviews (coordinator):
    - **Two quadratic shapes, closed before the writer is scheduled**
      ([the first confirmation of #46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46#pullrequestreview-6521720902),
      N-b): text extraction still takes quadratic time on an opening tag whose name runs on with no `>`
      (`site/writer/lib/text.mjs:46`), and feed parsing does the same on unclosed items (`:95`). In that review's
      local run on `967ee47f`, in a container at a load of 7.89, a 40 KB run took 4.8 s, "so a hostile 5 MB page
      could stall a stage for hours", and 80 KB of unclosed items took 0.36 s. 10b closes both, each with a test.
    - **Three limits of 10a's checks** ([`site/docs/writer.md`](writer.md), "Limits"): a zero-width character in
      place of each space (U+200B, U+2060, or U+00AD, or another default-ignorable character, such as U+034F), which
      glues an agent-directed phrase into one word that the screen passes
      ([the second confirmation of #46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46#pullrequestreview-6521881173),
      N-f, with U+034F from the third's N-g); a phrase with a Hangul filler inside one word and another in place of a
      space elsewhere, which the screen passes too
      ([the third confirmation of #46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46#pullrequestreview-6522118387),
      N-g); and a candidate's own references heading in the other language's word, or with punctuation, which C09
      lets through, so the post shows two headings (the first review of #46, N5). The second and third confirmations
      give N-f and N-g to this entry. 10b closes each of the three, or says why it stays a limit. Any change there
      keeps in view that `N` is read by C09 as well as by the screen: by `words()` (`site/writer/lib/text.mjs:32`),
      which feeds C09's word counts, and by C09's title, heading and hygiene rules (`site/writer/lib/checks.mjs:206`,
      `:230`, `:264`)
      ([the fourth confirmation of #46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46#pullrequestreview-6522518144),
      item 4). In 10a a change of `N` for the screen's sake moved C09 twice: at `967ee47f`, where `N` began to remove
      every default-ignorable character, C09's hygiene rule began to refuse a phrase of its list with U+00AD inside a
      word, which it had passed; and at `d3a3b6a3`, where `N` kept the four Hangul fillers, C09 passed four
      candidates that `967ee47f` refused (the third confirmation, S2‴). `e8bc7aed` gave `N` back its form of
      `967ee47f`, and the screen a normalisation of its own (`NK`, `text.mjs:30`).
    - **What 10a's checks let through** (the first review of #46, N16): blank text, an empty table row, a list of more
      than 100 items and the site's own per-field limits, which the key's draft route then refuses with 400
      (`apps/portfolio/worker/routes/blog-writer.ts:189`) and its publish with 422 (`:385`); and a code share that C09
      rounds to two places before it compares it with 0.4, so 0.404 passes (`site/writer/lib/checks.mjs:239-240`),
      which the site has no rule on. 10b says for each whether a check takes it. On `main`, `site/docs/writer.md`
      ("Limits") says that the site refuses all five with 422, the code share among them: it is wrong there in the two
      ways this sentence gives, and 10b corrects it (coordinator).
- **Depends on:** 10a.
- **Waits for Kane:** nothing: Kane's answer K39 has it merge as code, with the writer study's thresholds, and moves
  the real dry runs with the second model and the thresholds to 25, which waits for O4. O8 is answered: the second
  model is Claude Haiku 5.5, capped at USD 5 a month (K34). The key is Kane's (K34), and he puts it into a file on
  the build machine (K38), whose question named 10b's dry runs; K39 moves the real ones to 25.
- **May touch:** `site/writer/**`, `site/docs/writer.md`.
- **Must not change:** `apps/**`, `packages/**`.
- **Verification:** unit tests per check, as in 10a, run by the CI step 10a adds; dry runs with the new checks, made
  with a stand-in for the second model and no model call, their measured values against the thresholds in the
  comment. The real dry runs, with the second model, are 25's (K39). By its author, for
  [#48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48), which built this entry: at its head `fed0edfc`,
  CI's writer step ran 354 tests, 354 passing, and no model was called, since K38's key file was not
  there ([the verification at `fed0edfc`](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#issuecomment-8148464625));
  the three dry runs used the stand-in, "said so in each report" (#48's body, "Tradeoffs").
- **Size:** about 600 (estimate). It merged at 2,404 hand-written lines, by its author, as `site/checks/count.sh`
  counts them on its branch at `fed0edfc` (#48's body, "Tradeoffs", and the verification at `fed0edfc`); the fourth
  review of #48 found the same count. Why, in the body's words: "The estimate counted the checks; the entry also asks
  for the model's client, both languages and the inherited list, each with its tests."

### 24. `feat(writer): GitHub releases through the REST API`

- **Delivers:** in `site/writer/`, Node's standard library only (C18), the releases of seven of the nine repositories of
  the "repository licence" class, read through GitHub's REST API: Kane asked for a legitimate way to read them (K35),
  and chose to use them with a link and a short quotation only (K36).
  - **Discovery through GitHub's REST API, beside the feed parser.** Each of the seven entries' `feed` becomes the
    repository's release list in GitHub's REST API, `https://api.github.com/repos/{owner}/{repo}/releases`, with a
    `per_page` this entry sets, read with no credential. On `main`, discovery fetches each enabled entry's `feed` as a
    feed (`site/writer/dry-run.mjs:43-48`), only at that exact address (`site/writer/lib/fetch.mjs:74`), and
    `parseFeed` reads only `<item>` and `<entry>` elements (`site/writer/lib/text.mjs:95`), so the API's JSON answer
    would give no item. This entry adds a reader of the release list beside `parseFeed`, chosen by a field of the
    entry: a release's name or tag, `html_url`, `published_at` and `body` give the item's title, address, date and
    summary, and the 48-hour window, the screen and the skip of an address already used then work as they do
    (`site/writer/lib/discover.mjs:11-30`). An answer that is not a release list gives no item and a note, not a
    stopped stage.
  - **What counts as news** (coordinator, 28 December 2026; Kane may change it): a release that the API flags as a
    draft or as a prerelease is not news, and neither is one whose tag carries a prerelease part in the form semantic
    versioning gives it, a hyphen after the version (not a hyphen in a package's name, as in workers-sdk's
    `@cloudflare/vite-plugin@1.72.4`). The builder reports which recent releases of the seven repositories that rule
    leaves out and which it keeps. The investigation found that Node's alphas are not flagged `prerelease`, and that
    Vitest's betas are.
  - **The seven entries switched on.** Each reads `https://api.github.com/repos/{owner}/{repo}/releases` to discover,
    and a post cites the release's own page, `https://github.com/{owner}/{repo}/releases/tag/{tag}`, fetched as a
    document under C01's rule (`site/writer/lib/fetch.mjs:68`): React (`react/react`), NestJS (`nestjs/nest`), Vitest
    (`vitest-dev/vitest`), Playwright (`microsoft/playwright`), Jest (`jestjs/jest`), workers-sdk
    (`cloudflare/workers-sdk`) and Node (`nodejs/node`).
  - **TypeScript and workerd stay off**, each entry with a new `reason`: TypeScript's release text points only to npm
    and, for a beta or a release candidate, to Microsoft's DevBlogs, a "link plus short quotation" source of
    [the writer study](writer-study.md), a group Kane did not choose (K33); workerd's is only a link to a comparison
    page, whose path `github.com/robots.txt` disallows (below). Both rest on the investigation's reading of five
    releases of each, on 27 December 2026.
  - **Two fixes of the allow-list**, which the investigation found. React's repository is now `react/react`: GitHub's
    API answered `facebook/react`'s release list with a 301, and the fetcher refuses a feed that redirects, since every
    hop must itself be an enabled entry's exact `feed`, which `api.github.com/repositories/10270250/releases` is not
    (`site/writer/lib/fetch.mjs:74`, `:216`), so the entry's `feed` and `path` name `react/react`. A workers-sdk tag
    can hold a slash, as `%40cloudflare/vite-plugin%401.72.4` does, which its `path` on `main`,
    `/cloudflare/workers-sdk/releases/tag/[A-Za-z0-9._@%-]+`, cannot match, so its `path` takes one.
  - **The fetcher's name.** `user_agent` in `site/writer/config.json`, `writer-fetcher/0.1` on `main` (`:2`), becomes
    `kanenguyen-writer/1.0 (+https://kanenguyen.com)`, from Kane's answer to O20 (K37) and the coordinator's choice of
    the string (C34), since GitHub asks every API request to name who sends it (below). On `main` a test asserts that
    the name holds no `@`, no `http:` or `https:`, no `.com` and no `kane` (`site/writer/test/fetch.test.mjs:121`);
    this entry replaces it with a test that the name is C34's string. The name robots.txt is read for is the part
    before the first `/` (`site/writer/lib/fetch.mjs:91`), `kanenguyen-writer`, which no group of
    `github.com/robots.txt` names, so its `User-agent: *` group applies.
  - **GitHub's two headers** (coordinator, 28 December 2026): this entry's requests to `api.github.com` carry the two
    headers GitHub's page recommends, `Accept: application/vnd.github+json` in place of `Accept: */*`, and
    `X-GitHub-Api-Version` with the version the builder reads on the page that day, which it names; its requests to
    every other host stay as they are. The page: "Most GitHub REST API endpoints specify that you should pass an
    `Accept` header with a value of `application/vnd.github+json`." and, under `X-GitHub-Api-Version`, "You should use
    this header to specify a version of the REST API to use for your request."
    ([Getting started with the REST API](https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api),
    "Accept" and "X-GitHub-Api-Version", read for [#49](https://github.com/KaneNguyen03/kanenguyen-site/pull/49) at
    20:37 UTC on 27 December 2026.) That day the page showed "API Version: 2026-03-10 (latest)", and its examples
    sent both `2022-11-28` and `2026-03-10`. On `main` the fetcher sends one set of headers to every host: `Host`, the
    config's `User-Agent`, `Accept: */*` and `Accept-Encoding: identity` (`site/writer/lib/fetch.mjs:142`). The draft
    stage's calls to the local Worker send `Authorization` and `Content-Type` (`site/writer/lib/site.mjs:20`), which
    this entry does not change.
  - **What keeps the use inside Kane's answer (K36), as the coordinator reads it (coordinator):**
    - one request at a time: each stage waits for each answer before it sends the next request
      (`site/writer/dry-run.mjs:43-45`, `:67-75`), as GitHub asks: "To avoid exceeding secondary rate limits, you
      should make requests serially instead of concurrently."
      ([Best practices for using the REST API](https://docs.github.com/en/rest/using-the-rest-api/best-practices-for-using-the-rest-api),
      read at 20:37 UTC on 27 December 2026);
    - no token: the fetcher's headers hold no credential (`site/writer/lib/fetch.mjs:142`), and this entry adds none;
    - nothing beyond the release lists, the release pages and the two hosts' robots.txt: the dry run's stages fetch
      only feeds and documents (`site/writer/dry-run.mjs:45`, `:75`), a feed only at an enabled entry's exact `feed`
      and a document only where it matches an enabled entry's `path` (`site/writer/lib/fetch.mjs:68`, `:74`), and
      robots.txt, which the fetcher reads before its first request to a host in a stage (`:219`), only on a host the
      list names (`:76`);
    - a count a day, which this entry states in `site/docs/writer.md` and its Verification shows. The investigation
      counted at most 12 requests a day: 8 to `api.github.com` for one `discover`, its robots.txt, which answered 404
      and counted against the 60 an hour, and the seven lists; and at most 4 to `github.com` for one `fetch` of the
      top three, its robots.txt and three release pages. Only the answers from `api.github.com` carried GitHub's
      rate-limit headers. The fetch stage may be given more addresses, up to the run's 15 documents
      (`site/writer/dry-run.mjs:66`, `:69`), and 10c's gate, which fetches again every address a post cites and the
      primary source's feed (10c), adds its own.
  - **No contributor is named**, as the text above K36's question said ("names no contributor"). Release texts name
    people: "Thanks @..." lines, and commit authors' names in parentheses (the investigation's samples). GitHub's
    Acceptable Use Policies, section 8, "Privacy", read with the pages below: "If you collect any personal information
    from the Service, you agree that you will only use that personal information for the purpose for which that User
    has authorized it." This entry adds the smallest check the code can hold (coordinator): a post's prose, outside its
    code blocks, holds no `@name` handle that the text of a release it cites holds; the builder says how the check
    tells a handle from an npm scope, such as `@cloudflare/`, or a decorator. A name without a handle, such as a commit
    author's name in parentheses, passes that check. Under this entry a post can still name a contributor that way,
    which the text above K36's question said the writer would not do. It stays a named limit in `site/docs/writer.md`,
    "Limits" (coordinator).
  - **Quotation caps.** These sources are of the "repository licence" class (`"licence_class": "repo"` in
    `site/writer/allowlist.json`), whose caps in check C04 are 50 words a quotation and 100 a source
    ([the writer study](writer-study.md), "CHECK C04"). 10b builds C04, and the cap on overlap with each source; this
    entry adds no cap of its own.
  - The dry run's report records the `x-ratelimit-*` headers of each answer of the API; on `main` the discover stage
    keeps only each feed's status and bytes (`site/writer/dry-run.mjs:47`).
  - `site/docs/writer.md`: the sources, seven on and two off and why; the fetcher's name; GitHub's limit and what the
    writer does when it is reached; the count a day; and the named limit above.
  - **GitHub's rules this entry holds**, each page read for
    [#49](https://github.com/KaneNguyen03/kanenguyen-site/pull/49) at 20:37 UTC on 27 December 2026, with one plain
    request and no credential:
    - The `User-Agent`: "All API requests must include a valid `User-Agent` header. The `User-Agent` header identifies
      the user or application that is making the request." "GitHub recommends using your GitHub username, or the name
      of your application, for the `User-Agent` header value. This allows GitHub to contact you if there are
      problems." "Requests with no `User-Agent` header will be rejected. If you provide an invalid `User-Agent` header,
      you will receive a `403 Forbidden` response."
      ([Getting started with the REST API](https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api),
      "User-Agent".) This entry sends C34's name.
    - The limit with no credential: "You can make unauthenticated requests if you are only fetching public data.
      Unauthenticated requests are associated with the originating IP address, not with the user or application that
      made the request." "The primary rate limit for unauthenticated requests is 60 requests per hour." "If you exceed
      your primary rate limit, you will receive a `403` or `429` response, and the `x-ratelimit-remaining` header will
      be `0`. You should not retry your request until after the time specified by the `x-ratelimit-reset` header."
      ([Rate limits for the REST API](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api).)
      The 60 belong to the address, so anything else on the build machine that reads GitHub's API with no credential
      shares them. The fetcher marks a host that answers 403 or 429 refused, asks it nothing more in the run, and
      retries nothing (`site/writer/lib/fetch.mjs:220`, `:230`; `site/writer/dry-run.mjs:32-35`), and discovery goes
      on with the other feeds (`site/writer/dry-run.mjs:49-51`).
    - Automated bulk activity: GitHub's Acceptable Use Policies, section 4, "Spam and Inauthentic Activity on GitHub",
      say "We do not allow content or activity on GitHub that is:", and list among others "using our servers for any
      form of excessive automated bulk activity, to place undue burden on our servers through automated means". Its
      Terms of Service, H, "API Terms": "Abuse or excessively frequent requests to GitHub via the API may result in
      the temporary or permanent suspension of your Account's access to the API. GitHub, in our sole discretion, will
      determine abuse or excessive usage of the API."
      ([Acceptable Use Policies](https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies);
      [Terms of Service](https://docs.github.com/en/site-policy/github-terms/github-terms-of-service), effective 27
      April 2026.) Neither sets a number. That about 12 requests a day, one at a time, is not "excessive automated bulk
      activity" is the investigation's judgement, not GitHub's words (coordinator).
    - Section 7, and why this entry exists. Section 7 of the Acceptable Use Policies, "Information Usage
      Restrictions", opens "You may use information from our Service for the following reasons, regardless of whether
      the information was scraped, collected through our API, or obtained otherwise:" and lists two: "Researchers may
      use public, non-personal information from the Service for research purposes, only if any publications resulting
      from that research are open access." and "Archivists may use public information from the Service for archival
      purposes." It does not say that these are the only uses. The Terms of Service, D.8, "Public Repositories and
      Lawful Access": "Unless specifically set forth herein, these Terms do not restrict lawful access to or use of the
      contents of public repositories by third parties, or by GitHub or its Affiliates." Read strictly, section 7's
      list is the whole of what a User may do with information from GitHub, and a blog writer is neither research nor
      archiving; read narrowly, it grants two uses, forbids spam, and leaves the rest to D.8, under which a link and a
      short quotation are allowed. The words fit both readings, as the coordinator's account in K36's text says. Kane
      chose to use the releases, with a link and a short quotation only (K36), and that is why this entry exists. The
      risk that remains is his, and the seven entries can be switched off in `site/writer/allowlist.json`
      (`enabled: false`), as K36's text said.
  - **`github.com/robots.txt`**, read at the same time (30,190 bytes): its `User-agent: *` group (line 618) holds
    `Disallow: /*.atom$` (line 656) and `Disallow: /*/*/compare/*` (line 829), and no line of the file names
    `releases`. Run through the writer's own `robotsAllows` (`site/writer/lib/fetch.mjs:90-115`) with C34's name, it
    allows `/nestjs/nest/releases/tag/v12.7.6`, `/react/react/releases/tag/v19.3.1`,
    `/cloudflare/workers-sdk/releases/tag/%40cloudflare/vite-plugin%401.72.4` and
    `/nodejs/node/releases/tag/v26.15.1`, and disallows `/microsoft/TypeScript/releases.atom` and
    `/cloudflare/workerd/compare/v1.20261222.1...v1.20261223.1`. The file opens with "# If you would like to crawl
    GitHub contact us via https://support.github.com?tags=dotcom-robots". Whether a daily reader of three pages is the
    crawling it asks to be told about, the investigation left open, and named GitHub as who could settle it (the
    investigation's report of 27 December 2026, "What I could not settle, and who could", item 5).
  - **As merged ([#51](https://github.com/KaneNguyen03/kanenguyen-site/pull/51)):** as `e3d02887`, from the head
    `0353290f`, which
    [the third review of #51](https://github.com/KaneNguyen03/kanenguyen-site/pull/51#pullrequestreview-6537716473), a
    confirmation, passed.
    - **The hold-off between runs**, which this entry's text did not name
      ([the first review of #51](https://github.com/KaneNguyen03/kanenguyen-site/pull/51#pullrequestreview-6534461705),
      N12): after an answer whose `x-ratelimit-remaining` is 0, the fetcher asks that host nothing before its
      `x-ratelimit-reset`; after a `retry-after`, nothing for that many seconds; after a 403 or a 429, nothing for at
      least a minute (`site/writer/lib/fetch.mjs:226-237`). The latest of these is kept in the work folder's
      `wait.json`, which is read as the script starts, for every stage (`site/writer/dry-run.mjs:34-35`), and written
      again at the end of the discover and fetch stages (`:36-39`, `:69`, `:100`). Its
      two caps: a reset counts as at most an hour away and a `retry-after` as at most a day (`fetch.mjs:232-233`), and
      a stored hold is read as at most a day from now (`:214-218`). Before the caps, one header could hold the host
      until the year 33658 (the first review, S1).
    - **The check for handles, C13** (coordinator, as above): a post's title, excerpt and prose, outside its code
      blocks, may hold no handle that the text of a release it cites holds; a login is compared without case, an npm
      scope, a decorator called with `()` and an email address are not handles, and a field that takes inline markup is
      read also as an HTML view shows it, its tags removed and its character references decoded
      (`site/writer/lib/checks.mjs:338-348`; [`site/docs/writer.md`](writer.md), "Handles, C13").
    - **The sources as they are**, in `site/writer/allowlist.json`: thirteen of its eighteen entries are on, 10a's six
      and this entry's seven. Off are the Cloudflare docs and changelog, the WHATWG blog and the RFC Editor, for the
      reasons 10a's "As merged" gives, and TypeScript and workerd, for the reasons above.
    - **Known behaviours**, each its review's or read in the code:
      - Without a key, the check stage reports the second model's check, C06b, as `error`, not as "not run" (the first
        review, N9; `site/writer/lib/claims.mjs:155`), against this entry's Verification; its dry run made no call to
        the second model.
      - When the site answers the tag request with 422 `UNKNOWN_TAG`, the draft stage goes on: the report is sent
        with an empty tag set and the stage ends with status 0 (the first review, N10;
        `site/writer/dry-run.mjs:158-159`).
      - Every release of an allowed repository that is neither a draft nor flagged a prerelease, and whose tag's
        version after its last `@` has no prerelease part, counts as news, whatever package of that repository its tag
        is for: the rule does not tell a package the repository keeps for its own use from one it publishes for others
        (`site/writer/lib/text.mjs:195-199`).
      - A release's date is its `published_at` in UTC, so C06a grounds the UTC day
        ([`site/docs/writer.md`](writer.md), "Limits"; the first review, item 7).
      - A host already refused in the run keeps its stored hold as written for that run, neither capped nor stored
        again, since the fetcher refuses it before it reads the hold; the hold still never takes effect for more than a
        day
        ([the third review of #51](https://github.com/KaneNguyen03/kanenguyen-site/pull/51#pullrequestreview-6537716473),
        N2; `site/writer/lib/fetch.mjs:251-252`).
      - C13 reads a hexadecimal character reference with a capital `X`, by the `i` flag at
        `site/writer/lib/checks.mjs:340`, but no test holds it: with that flag removed every test passes (the third
        review, N1, which asks for a test case `&#X40zoe-dev`; 25).
- **Depends on:** 10b: both may touch `site/writer/**` and `site/docs/writer.md`. **Runs beside:** 13, 19, 20 and 21:
  its paths are outside every glob of theirs ([the check](#checking-the-may-touch-globs)). 10c waits for this entry's
  merge, so that 10c's gate, which fetches again every address a post cites, is built with these sources in the list
  (coordinator).
- **Waits for Kane:** nothing: K35 and K36 are why it exists, and K37 answers O20, the fetcher's name it sets.
- **May touch:** `site/writer/**`, `site/docs/writer.md`.
- **Must not change:** `apps/**`, `packages/**`.
- **Verification:** unit tests on made-up API answers, run by the CI step 10a adds: a release list gives its items; a
  release whose `html_url` is off the list is skipped; a workers-sdk tag with a slash matches its entry; an answer that
  is not a release list gives no item and a note; the window applies to `published_at`; the handle check fails a post
  that names a handle a cited release holds; the fetcher's name is C34's string. Live: one dry run that reads the real
  API for the seven repositories with no credential, its report showing the `x-ratelimit-*` headers GitHub returns on
  each answer and how many requests each host got, and that takes one release through the checks to a draft on a local
  Worker, not a deployed site; and the robots verdict for each address it reads, `api.github.com`'s and `github.com`'s
  robots.txt included. That dry run makes no call to the second model: it runs every check that needs no model call
  and reports the second model's check as not run, because Kane's answer on the key (K38) named 10b's dry runs, and
  K39 moved the real runs with the second model to 25 (coordinator). As merged, the check stage reports that check as
  `error` without a key ("As merged", above).
- **Size:** about 120 (estimate: the investigation's sketch of a reader beside `parseFeed`, the seven entries and
  their tests; it did not count the handle check or the fetcher's name). 10a's estimate was about 550, and it merged at
  2,165 hand-written lines, about four times as many (10a, "Size"); this estimate is read with that in mind. It merged
  at 659 hand-written lines, by its author, as `site/checks/count.sh` counts them on its branch at `0353290f` (#51's
  body, "Tradeoffs", and [its verification at `0353290f`](https://github.com/KaneNguyen03/kanenguyen-site/pull/51#issuecomment-8165747111));
  the second review of #51 counted 625 at `2da6ddfb`, before the last round. The body gives the size against the
  rules' 600, not this estimate: "659 hand-written lines against about 600, after the reviews' fixes (S1, S2, N6, N7,
  then B1 and N1), of which 152 lines are their tests and code".

### 25. `feat(writer): the real dry runs with the second model, and the thresholds`

- **Delivers:** what Kane's answer K39 made a step of its own, after 10b merges as code:
  - three dry runs of the writer with the real second model, Claude Haiku 5.5 (K34), against a local Worker, not a
    deployed site, each report giving every measured value beside its threshold;
  - Kane's answer to O4, the thresholds, which the coordinator asks once the three reports exist. It is recorded as a K
    row by a `docs(plan)` pull request before this entry merges, since [the rules](rules.md#questions-for-kane) record
    each answer of his through one (step 3), and this entry may not touch `site/docs/decisions.md`;
  - the checks' thresholds in `site/writer/config.json` set to what he answers;
  - a fix, with its test, for anything the first real replies show that the stand-in could not.
  - **What the real runs are known to decide**, the first five each the finding of a review of
    [#48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48), which built 10b and merged as `1983622e` (10b), at
    the head that review read, and the last its author's report; each is said as its review found it, not as a fact
    read in the merged code:
    - whether the reply's model name equals the name C06b compares it with: C06b needs the reply's `model` to be
      `claude-haiku-5-5` exactly, and "If the provider answers with a dated id, every post fails. The first real call
      will show it." ([the first review of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6525764802),
      N14, at `528bda0e`);
    - how the second model labels a references title or a caption that holds a number or a name: labelled
      `navigational`, C06b refuses the post, and labelled `sourced`, it needs a quotation of 5 or more words
      ([the re-review of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6528437671),
      N-a, at `fe3b0b6b`); labelled `analysis`, it passes with no quotation, and C06a still checks its hard tokens
      ([the confirmation of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6529310062),
      S-2, at `7ac48012`), so the real runs also show how often the model picks that label;
    - how often the unit rule and the names rule refuse a good post: the re-review's L2, at `fe3b0b6b`, lists good
      posts the unit rule refused, among them a Vietnamese time word after a version ("Widget 2.0 lần này") and "40
      minutes" against a source's "40-minute"; the first review's N8, at `528bda0e`, finds that the names rule refuses
      a post that names something no cited source names, and a correct date written "Dec. 18";
    - whether a real reply quotes part of a code word: the stand-in quotes on word boundaries, but "The code still
      refuses a part-word example quotation", and "A real reply that quotes part of a code word will be refused, which
      is a false refusal and the safe direction"
      ([the second review of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6528437671),
      N-b, at `fe3b0b6b`);
    - what to do with a source's date written with slashes whose day and month are both 12 or less, which grounds a
      post's date of either reading
      ([the third review of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6529310062),
      S-1, at `7ac48012`), a named limit as 10b merged (10b, "As merged"). That review proposed a stricter rule:
      "ground only a post date written with the same slashes and digits (the post's own two-reading key), and give a
      source a reading's keys only when it is the one valid reading." This entry shows Kane the rule beside the real
      runs' measured values: how many of the stored documents hold such a date, and which posts the rule would refuse
      (coordinator). #48's author found none in the 19 stored documents of 10a's and 10b's dry runs, read as the
      checks read them ([the verification at `fed0edfc`](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#issuecomment-8148464625));
    - the stand-in runs' own results, as #48's author reports them: in the three dry runs, checked again at `7ac48012`
      with the stand-in and no model call, two are refused by C07's area rule ("web-platform is the previous post's
      area"), and one, of 17 December, has C06b's sourced and example sentences at 38.2%, under its 50%; the
      Vietnamese posts' prose is 754, 755 and 818 words against the English posts' 632, 659 and 637
      ([the verification at `7ac48012`](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#issuecomment-8147053613));
      the author's verification at `fed0edfc` says nothing under `site/writer/lib/` changed since.
  - **What the reviews left in its paths**, which a `docs(plan)` pull request may not change and this entry may; that
    it takes them is the coordinator's reading (coordinator):
    - the doc comment at `site/writer/lib/model.mjs:29`, "every text it gives has the key struck out", which "still says
      more than the code does": the message it gives still holds the key when a reply writes it escaped as a property
      name, or inside the claim table's JSON; "align the comment when `lib` is next touched. It changes no behaviour."
      ([the fourth review of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6529845482),
      N-1);
    - the limit line in [`site/docs/writer.md`](writer.md), "Limits", on a key a reply writes escaped, which names a
      property name and a claim's id: a key escaped as a quotation's `source_id` inside the claim table's JSON also
      reaches the report, and the same review gives the wider line, "A key that a reply writes escaped, as a property
      name or anywhere inside its claim table's JSON, such as a claim's id or a quotation's source id, is not struck
      out." (the fourth review, L-1b; the narrower cases are the third review's L-1);
    - a test that C13 reads a hexadecimal character reference with a capital `X`, "`&#X40zoe-dev`", which no test holds
      ([the third review of #51](https://github.com/KaneNguyen03/kanenguyen-site/pull/51#pullrequestreview-6537716473),
      N1; 24, "As merged");
    - a line in [`site/docs/writer.md`](writer.md), "Limits", on a `refused.json` of the wrong shape, beside the one on
      a broken `wait.json`: "An object is not iterable: the stage throws before any request", and "A string adds its
      letters as host names"
      ([the first confirmation of #46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46#pullrequestreview-6521720902),
      "This round's additions, judged"). On `main` every stage reads the file as the script starts, outside the
      stages' error handling (`site/writer/dry-run.mjs:33`, `:173-178`);
    - a clause in the same "Limits", on a record in `robots.json`: it says that a stage that meets a host already
      refused saves that host's robots.txt as unreadable over an earlier stage's record, and does not say it of a host
      that is held. "A hold can make a same-date robots lookup fail and save over an earlier good record, so C01
      refuses until a fresh read. That fails closed, and the remedy adds a rule: a limit."
      ([the second review of #51](https://github.com/KaneNguyen03/kanenguyen-site/pull/51#pullrequestreview-6536116139),
      N5; `site/writer/lib/fetch.mjs:199-209`, `:252-253`; `site/writer/dry-run.mjs:37`).
  - **The limits on the real runs** (coordinator, 28 December 2026; Kane may change them):
    - the key reaches the runs only as the path of the file Kane wrote (K38); no agent opens, prints or copies it;
    - at most 30 calls to the second model, and USD 1, for the whole entry;
    - no model call by a unit test or by CI.
- **Depends on:** 10b, and 24: both 24 and this entry may touch `site/writer/**` and `site/docs/writer.md`, so they are
  not open at once, and 24, which waits for nothing of Kane's, goes first (coordinator); this entry waits for his key
  file (K38) and O4. **Runs beside:** 13, 19, 20, 21, 26, 11, 28, 29 and 30: its paths are outside every glob of theirs
  ([the check](#checking-the-may-touch-globs)). 10c depends on this entry, so that nothing can be published under
  thresholds Kane has not set (coordinator).
- **Waits for Kane:** cannot start its real runs before the key file is on the build machine (K38), cannot send C06b
  a post that cites a GitHub release before O22, whether a release's text may go to the second model's provider as it
  is, and cannot merge before O4's thresholds. The same holds for a post that cites an address on another listed host
  that redirects to a release page, since C06b would send that release's text (coordinator;
  [the confirmation of #54](https://github.com/KaneNguyen03/kanenguyen-site/pull/54#pullrequestreview-6540474346),
  N1, which found no such redirect on any listed source and names it as a limit). The fetch stage follows a redirect, at
  most 5 for an address, to any address that matches one enabled entry and that its host's robots.txt allows
  (`site/writer/lib/fetch.mjs:244-276`), and stores the copy with the address asked and the final one
  (`site/writer/lib/discover.mjs:52`). The check stage finds the copy by either address
  (`site/writer/lib/checks.mjs:159-161`), and C06b is sent it (`:377-392`, `:412`) although C02 refuses the link ("cite
  the final URL", `:171`), since C06b is asked first (`:451`, `:456`). A real run whose post cites neither sends no
  release's text, since C06b sends only the sources a post cites, and does not wait for O22.
- **May touch:** `site/writer/**`, `site/docs/writer.md`.
- **Must not change:** `apps/**`, `packages/**`.
- **Verification:** the three runs' reports in the comment, every measured value beside its threshold; every call to the
  second model made, with its usage and its cost, and their sums against the limits above; proof that nothing was
  published; unit tests for any fix, run by the CI step 10a adds, with no model call. This entry's brief asks that a
  verification comment write a placeholder, `<slug>`, for each of a candidate's slugs, in both languages, since a slug
  is the candidate's title in slug form (coordinator;
  [the first review of #46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46#pullrequestreview-6521397434),
  N12; [the first review of #51](https://github.com/KaneNguyen03/kanenguyen-site/pull/51#pullrequestreview-6534461705),
  N11; [the first review of #54](https://github.com/KaneNguyen03/kanenguyen-site/pull/54#pullrequestreview-6540336138),
  N1).
- **Size:** about 100 (estimate: the thresholds in `site/writer/config.json`, and a fix with its test for what the first
  real replies show, which cannot be counted before they come). 10a's estimate was about 550, and it merged at 2,165
  hand-written lines (10a, "Size"); 10b's was about 600, and it merged at 2,404 (10b, "Size").
  This estimate is read with that in mind.

### 26. `test(blog): the rules of the blog that no test holds`

- **Delivers:** what the reviews of [#32](https://github.com/KaneNguyen03/kanenguyen-site/pull/32),
  [#35](https://github.com/KaneNguyen03/kanenguyen-site/pull/35),
  [#36](https://github.com/KaneNguyen03/kanenguyen-site/pull/36) and
  [#55](https://github.com/KaneNguyen03/kanenguyen-site/pull/55) left with no test that holds it: nine Notes, of
  which two are the same one. No shipped line changes. No review made a test for any of them a
  condition of its merge; that this entry adds a test for each of the first six points, seven of the Notes, and only
  names the last two is the coordinator's reading (coordinator). Each line names its file and line on `main` at
  `e16d5d45`.
  - Tests this entry adds:
    - **Another app's translation in a feed.** With `row.get('appId') === appId` taken out of the feed's read
      (`apps/portfolio/worker/lib/kane-feeds.ts:101`), every test passed: no fixture hangs another app's translation on
      this app's post ([the re-review of #32](https://github.com/KaneNguyen03/kanenguyen-site/pull/32#pullrequestreview-6503573006),
      N4, which calls it "a limit, not a test the brief names", since the app itself cannot write such a row;
      [the confirmation of #32](https://github.com/KaneNguyen03/kanenguyen-site/pull/32#pullrequestreview-6503863062),
      N2: "N4 still stands as a limit"). A fixture and an assertion in
      `apps/portfolio/worker/lib/__tests__/kane-feeds.test.ts`.
    - **The French fixture is there.** The case of a post whose only translation is in a third language asserts
      absence only (`kane-feeds.test.ts:603-608`), so it passes when its fixture (`:571-575`) is gone (the
      confirmation of #32, N1: "One positive line would anchor it, for example an assertion that the French row
      exists").
    - **Every robots tag of a page, and the 404's own value.** The test of the first HTML reads only the first robots
      tag (`kane-feeds.test.ts:508-511`) and compares Kane's 404 with its own file (`:547`, `:553`), so a second tag
      after `about.html`'s own, and `404.html`'s tag turned into `noindex`, each passed
      ([the first review of #35](https://github.com/KaneNguyen03/kanenguyen-site/pull/35#pullrequestreview-6507902869),
      N2: "Reading every robots tag would close it"). The value to hold is `noindex, nofollow`
      (`apps/portfolio/404.html:11`).
    - **No stray alternate on a post's page.** The helper reads only `link[rel="alternate"][hreflang]`
      (`apps/portfolio/worker/lib/__tests__/blog-seo-inject.test.ts:58-63`), so a `<link rel="alternate" href="…">` on
      post pages alone passed (the first review of #35, N3).
    - **Every feed link is counted.** The count (`kane-feeds.test.ts:636-639`) does not see a second link typed
      `application/rss+xml; charset=utf-8` or `application/atom+xml`
      ([the re-review of #35](https://github.com/KaneNguyen03/kanenguyen-site/pull/35#pullrequestreview-6508787850),
      L3, under "Limits (not held)").
    - **The tags a recorded order does not name keep the API's order.** The cases use tags the API gives in name order
      (`apps/portfolio/src/kane/__tests__/five-posts.test.tsx:135-142`), so a page that put the others in name order
      passed ([the review of #36](https://github.com/KaneNguyen03/kanenguyen-site/pull/36#pullrequestreview-6509122764),
      N2: "A disagreeing case whose unrecorded tags come in an order other than name order would close it").
  - Limits, named here with no test asked:
    - **The diagram check's own rules.** "Nine of the check's 22 rules can be undone one at a time with every test
      still green" (`apps/portfolio/src/kane/__tests__/diagrams.test.ts:17-57`), since other rules refuse the same
      cases: the not-well-formed test, `javascript:`, `data:`, `foreignObject`, a backslash in a style, a backslash in
      an attribute, an address in the text, and the two normalising steps, dropping tabs and newlines and reading `\`
      as `/`. "The remedy is new cases beyond the reviews' list, so this is a limit to record."
      ([The review of #55](https://github.com/KaneNguyen03/kanenguyen-site/pull/55#pullrequestreview-6543768254), N1.)
    - **The stylesheet's width rule from 1024 px.** "No test reads the width rule in the stylesheet": with
      `width: auto` changed to `437px` (`apps/portfolio/src/kane/post-body.css:300-304`), `post-body.test.tsx` stayed
      green (the review of #55, N4, "a limit"). Read in the code, not run:
      `apps/portfolio/src/kane/__tests__/post-body-css.test.ts:13-18`, which that review does not name, counts the
      rules that hold `437px`, so it would fail at that value, but not at another width.
  - **As merged ([#59](https://github.com/KaneNguyen03/kanenguyen-site/pull/59)):** as `804e3fce`, from the head
    `f58f793c`, GitHub's merge of `main` into `4a6f78a3`, which
    [the re-review of #59](https://github.com/KaneNguyen03/kanenguyen-site/pull/59#pullrequestreview-6550397675)
    passed. Five limits of its tests, each a Note of
    [the first review of #59](https://github.com/KaneNguyen03/kanenguyen-site/pull/59#pullrequestreview-6548596240):
    - Two older cases still read only the first robots tag, so a second one, `index, follow`, on a post whose noindex
      switch is on passes (N1; `kane-feeds.test.ts:187`, `:391`).
    - The stray-alternate case renders only posts in both languages and refuses only an untyped or HTML link, so a stray
      link on posts in one language, or one typed `application/xhtml+xml`, passes (N2; `blog-seo-inject.test.ts:189-195`).
    - A second feed link typed `application/xml` or `application/json`, on posts alone or on the Vietnamese list alone,
      is not counted (N3; `kane-feeds.test.ts:682`).
    - The case of the tags a recorded order leaves out runs in English only, so name order under `/vi/` alone passes
      (N4; `five-posts.test.tsx:144-149`).
    - Three correct pages would fail: one with a second robots tag that holds only `max-image-preview:large`, a post's
      page with an untyped `alternate stylesheet` link, and one with a link typed `application/rdf+xml` to data that is
      no feed (N5; `kane-feeds.test.ts:577`, `:682`; `blog-seo-inject.test.ts:190-194`).
- **Depends on:** nothing: the files it touches are on `main`. **Runs beside:** 25, 10c, 11, 27, 28, 29, 31 and 30:
  its three files are outside every glob of theirs ([the check](#checking-the-may-touch-globs)).
- **Waits for Kane:** nothing.
- **May touch:** `apps/portfolio/worker/lib/__tests__/kane-feeds.test.ts`,
  `apps/portfolio/worker/lib/__tests__/blog-seo-inject.test.ts`,
  `apps/portfolio/src/kane/__tests__/five-posts.test.tsx`.
- **Must not change:** every other path, and so every file the site ships: `apps/portfolio/*.html`,
  `apps/portfolio/cloudflare-worker.ts`, `apps/portfolio/public/**`, `apps/portfolio/db/**`,
  `apps/portfolio/ottabase/**`, `packages/**`, `apps/portfolio/package.json`, `pnpm-lock.yaml`, and everything in
  `apps/portfolio/worker/**` and `apps/portfolio/src/**` but the three test files above. No test is removed or
  weakened.
- **Verification:** CI. In a scratch copy, never committed, each of the six is undone, one at a time, by the wrong
  change its line names (the check taken out, the fixture removed, the tag or the link added, the value changed, the
  other tags put in name order): its new test fails for that reason, and passes again once the file is restored. The
  comment gives each red run. `git diff --name-only origin/main...HEAD` prints the three files and nothing else.
- **Leaves:** the two limits above, and the five under "As merged".
- **Size:** about 30 (estimate: a few lines for each of the six).

### 28. `feat(home): Archivo, the new colours, the bar and the first screen with its tower`

- **Delivers:** the first part of Kane's look C (K43): the bar and the first screen of the finished draft, in its type
  and colours, in both schemes, on a wide window and on a phone. The finished draft is a throwaway page and its notes
  for builders; the coordinator's brief says where they are. Its words, order and look count, and its code does not:
  this entry writes the site's own code, and every fact about this repository comes from the code on `main`.
  - **The parts it builds**, as the draft's notes name them, and where their words come from. `h` is `home` in
    `apps/portfolio/src/kane/i18n/strings.ts`, and `P` the data in `apps/portfolio/src/kane/data/portfolio.<lang>.ts`:

    | Part | Words |
    | ---- | ----- |
    | Bar | Links to the parts of the page: `nav.experience`, `nav.projects`, `h.shipEyebrow`, `h.stackEyebrow`, `h.credentialsEyebrow`, `h.writingEyebrow`, `nav.contact`. `common.menu`; the theme button `common.switchToDark` and `common.switchToLight`; the Pause button `h.pauseMotion` and `h.playMotion`; the CV link is labelled `heroSection.downloadCv` |
    | 1 First screen | `h.heroStatus`, `h.heroWhere`, `h.heroLead`, `h.heroProof`, `h.ctaSecondary`; `heroSection.viewProjects`, `heroSection.downloadCv`; `P.personalInfo.name` and `.title`; the tower's four labels, `h.stackLayers.*.label`, their list named `h.stackTitle` |

    **Every word of the page comes from the site's own strings and data: the builder writes no claim, no figure and no
    sentence of its own.** Six short texts are in no string or data file, and stay fixed text in the code, all but the
    draft's "CV" as today: "Kane Nguyen" (`Header.tsx:135`), "CV", "EN" and "VI" (`Header.tsx:48`), the language group's
    label "Language" (`:33`) and "Skip to content" (`mount.tsx:22`), the last two marked `lang="en"`. No key is added
    for them (for the name in large letters, see "Waits for Kane").
    - "View Projects" goes to the projects on the page, as in the draft; today it goes to `/projects`
      (`HeroSection.tsx:140`). "Email me" opens a mail to `P.personalInfo.email`, and the CV is the file
      `HeroSection.tsx:18` imports.
    - The bar's links and the tower's labels go to the ids the sections have today: `record-title`, `work-title`,
      `ship-title`, `stack-title`, `credentials-title`, `writing-title` and `cta-title`. 29 and 30 keep those ids, so no
      link breaks between the three entries, and each place clears the fixed bar; 30 then gives each tower label its own
      layer. The other pages stay reachable from the footer.
  - **Changed strings**, in Vietnamese only, to sentence case as the draft's notes ask. Only the home page reads either
    key:
    - `heroSection.viewProjects`: "Xem Dự Án" becomes "Xem dự án";
    - `home.credentialsEyebrow`: "Chứng Nhận" becomes "Chứng nhận".
  - **The font.** One new package, `@fontsource-variable/archivo` 6.0.1 (OFL-1.1), the newest version the npm registry
    listed on 29 December 2026 (K45). It is the variable package because the draft needs Archivo at a width of 125 %,
    and the registry's page gives this package the axes `wdth` and `wght`, weights 100 to 900, and the subsets `extra`,
    `latin`, `latin-ext` and `vietnamese`; `@fontsource/archivo`, the static one, lists no width. The draft really uses
    width 125 at 300 and 900, and at 500 for the step numbers only, where its notes say 300 would do; and width 100 at
    400, 500 and 600. The builder:
    - reads the licence text in the installed package, and checks that the stylesheet it imports has the `wdth` range up
      to 125 %, the weights above, and one `@font-face` for the Vietnamese subset. It imports the upright style that
      carries both axes and no italic;
    - gives the size of each `.woff2` file its stylesheet names, as the budget step prints it, and of the files the page
      really loads in English and in Vietnamese;
    - names the family as the package does (its page says "Archivo Variable"), not "Archivo" as the draft does, in the
      stylesheet and in the text the scene draws;
    - adds a fallback face with metrics fitted to Archivo at each width, as `apps/portfolio/src/kane/index.css:7-34`
      does for today's fonts, so that the swap moves nothing it did not move on `main`.

    The other pages keep IBM Plex Sans, JetBrains Mono and Space Grotesk: `mount.tsx:4` imports them for every page but
    this one after 30. Until then the home page loads both sets, for the sections the new look has not reached.
  - **Colours.** The draft's palette in both schemes, from its notes, in a stylesheet of the home page's own under
    `apps/portfolio/src/kane/homepage/`. Its custom properties and classes have names that `index.css` does not use,
    since both stylesheets are on this page until 30 and both have an `--ink` and a `--line` otherwise. So the sections
    below the first screen look as they do on `main`, seam included; the pictures Kane sees say so.
  - **The home page's own root.** `mount.tsx` gives every page the shared header, footer, fonts and stylesheet, and
    eight other pages use it. The home page gets a root of its own in `apps/portfolio/src/kane/homepage/`, which
    `entry.tsx` calls, with the new bar in place of `Header`. It keeps `ThemeProvider` and `LanguageProvider`, and until
    30 also `Footer`, `index.css`, the old fonts, `MotionConfig` and the grain layer (`mount.tsx:28`), for the old
    sections.
  - **`index.html`.** What the page draws before its script is the new first screen: the same words it holds today, in
    the new type, colours and places, with the tower's still. Its title, description, canonical, Open Graph tags and its
    theme script stay; `kane-feeds.test.ts:570` reads the title. The preload of `/kane-logo.webp` goes, since the new
    bar shows the name as text, and `theme-color` becomes the new dark ground, `#090f12` (both coordinator). Its other
    lines, the jobs, the projects and the links, stay in the HTML below the first screen for a reader with no script.
  - **The tower**, in three.js, as the draft's notes describe it under "The objects": four glass plates, their parts,
    the light that passes through, two layers so that the text stands between the tower's halves, and never over NGUYEN.
    It floats by itself, turns with the pointer and with the scroll. `stackRenderer.ts` is rewritten for it. Its element
    keeps `data-scene="stack"` and `data-state` (`poster`, `live`, `still`), and the section keeps
    `aria-labelledby="hero-title"`, which the checks read.
  - **The Vietnamese half leaves the first load.** Today `useTranslation.ts`, `data/portfolio.ts` and `data/blog.ts`
    import both languages, so every page's entry holds both. The Vietnamese strings move to
    `apps/portfolio/src/kane/i18n/strings.vi.ts`, in a commit that moves them unchanged; `strings.ts` still exports
    `strings` with both, which `five-posts.test.tsx:14` reads and no page then imports. The three modules read
    Vietnamese from one pack, which holds the strings, the data and the posts:
    - on the home page the pack is a chunk of its own, asked for after `load`. One exception: it is asked for at once
      when the visitor's stored choice is Vietnamese, or when they press "VI" before it came. The page then changes
      language when the pack is there, and never shows half of each (coordinator). Until then a visitor with Vietnamese
      stored sees the page in English, its `lang` too: one request later than on `main`, whose first render is
      Vietnamese. A pack that fails to load leaves the page as it was. The stored choice stays `vi` all the while, also
      when the pack fails: `LanguageProvider` writes its language to storage as it mounts (`LanguageContext.tsx:72-75`),
      so it must not write `en` while it waits;
    - `mount.tsx` imports the pack statically, so the other pages behave as today; `vitest.setup.ts` does too, so no
      test changes.
  - **As merged ([#64](https://github.com/KaneNguyen03/kanenguyen-site/pull/64)):** as `252fc2ac`, on 30 December 2026,
    from the head `c4581251`, GitHub's merge of `main` into `71801f2b`, which
    [the second review of #64](https://github.com/KaneNguyen03/kanenguyen-site/pull/64#pullrequestreview-6557556285)
    passed; [the first](https://github.com/KaneNguyen03/kanenguyen-site/pull/64#pullrequestreview-6555134293)
    read `d5979990`. Paths here are under `apps/portfolio/src/kane/`. How it came out, where the text above does not say
    it:
    - The Vietnamese pack is built as one file that imports nothing, which `homepage/loadVietnamese.ts` asks for (`:1`,
      `:20`) and which hands itself to the page through one property of `globalThis` (`i18n/pack.ts:11-17`); after a
      failed request a press on "VI" asks a new address, with no timer and no retry by itself
      (`homepage/loadVietnamese.ts:7-17`, `contexts/LanguageContext.tsx:91-98`; the second review, "S1: closed").
    - With Vietnamese stored, the page waits for the pack up to 2 seconds before it replaces the first HTML
      (`homepage/root.tsx:46-58`).
    - The tower's rear half, the glass behind the large name included, is shaded around the name's letters
      (`components/stack/stackRenderer.ts:70-74`, `:160`, `:179`), which the finished draft does not have (the first
      review, N2).
    - Check 5 reads the large name by the pixels its letters cover and 2 px around them, the tower's front half left
      out (the author's first comment, "Check 5, contrast"), because with this look it fails in both schemes by entry
      14's line-box method, which also reads parts of the tower that no letter touches (the first review, "Is the name
      readable, and is check 5's method honest?" and N4).
    - The first load of the home page is 171,443 bytes gzipped, and each of the eight other pages is 3,101 to 3,120
      above what it was (the second review, item 4), which the coordinator allowed up to 3,500 (coordinator).
    - Going on from the home page to `/about` in Vietnamese loads 11.2 kB more than at `d5979990`, since the pack no
      longer shares its texts with the other pages (the second review, "The fix, read as new work").
    - The stills asked for before `load` are 77,932 bytes in the light scheme and 83,291 in the dark on a wide window,
      against the ceiling of 120,000, and 29,093 and 32,238 on a phone, against 60,000
      ([the author's first comment](https://github.com/KaneNguyen03/kanenguyen-site/pull/64#issuecomment-8204533078),
      "The stills"; the first review, item 2).
  - **Its named limits**, each from the two reviews:
    - A pack that comes after the 2 seconds moves words, a layout shift of 0.0091 at 1440 and 0.0194 at 390 (the first
      review, N1; the second, N4).
    - With the font held back 1.5 seconds, the page shifts once, by 0.00028 at 1440 in English, where the bar's links
      move 10 px, and by up to 0.00044 at 390 in Vietnamese; before this entry the page gave 0.00013 to 0.00016 on a
      slow line (the second review, "Layout shift").
    - `/* @vite-ignore */` in `homepage/loadVietnamese.ts:20` has no reason beside it (the second review, N2), and
      stands as a directive the build tool reads (coordinator).
    - Not verified by anyone: Safari, Firefox, a real phone, a graphics card, a high-density screen, a screen reader
      (the second review, "Not verified, for a person").
  - **The gap it left on `main` is closed:** with Vietnamese stored, a pack that arrived after the first draw and before
    the language provider's effect left the page in English until "VI" was pressed or the scene went live (the second
    review, N1). [#67](https://github.com/KaneNguyen03/kanenguyen-site/pull/67), merged on 31 December 2026 as
    `43f6fa68`, closed it: that effect now always draws the page once more before it asks for the pack
    (`contexts/LanguageContext.tsx:100-104`;
    [the review of #67](https://github.com/KaneNguyen03/kanenguyen-site/pull/67#pullrequestreview-6565185628)).
  - **One fault is open on `main`:** the tower can go on drawing while it is off screen. A busy browser can hand the
    tower's `IntersectionObserver` two entries at once, "in view" and then "out of view", and the scene reads only the
    first of them (`components/stack/stackRenderer.ts:626-630`); the worlds' scene of 29 reads the last
    ([the author's comment on #68 at
    `d5d5dba0`](https://github.com/KaneNguyen03/kanenguyen-site/pull/68#issuecomment-8277879468), "Stops and Pause"). A
    pull request of its own closes it before the first production deploy (coordinator).
- **What it replaces and what stays** of what 14 built (K43 stands beside K21: the stack of four layers stays as the
  idea).
  - Removed: `HeroSection.tsx` and `StackPoster.tsx`, with the card, the layer buttons and their panel, "Send a
    request", turning the stack by dragging, the bloom, the halo and the particles.
  - Rewritten: `stackRenderer.ts`, `StackScene.tsx`, and in `types.ts` the layers' colours.
  - Kept, and 29's scene keeps them too: `canRunScene` and `whenIdleAfterLoad`, exported from `StackScene.tsx`, which
    `WorkGallery.tsx` imports until 29; the still under the canvas until the scene is ready; a fresh canvas after a lost
    context; every GPU object disposed at teardown; the stop off screen and in a hidden tab
    (`stackRenderer.ts:907-927`); the lighter path at 767 px or less or with a coarse pointer (`StackScene.tsx:126`);
    the Pause control, now one button in the bar.
- **The limits.** Each is a line this entry must meet, with where it is checked. 29 and 30 hold them too.
  - **First load (C13):** the entry script, its modulepreloads and its stylesheets are at most 192,081 bytes gzipped.
    Checked by the budget step in CI, `apps/portfolio/scripts/first-load.mjs`, which this entry does not change. `main`
    is at 186,427 for `index.html` ([run at
    `7b97e7b3`](https://github.com/KaneNguyen03/kanenguyen-site/actions/runs/52537283807)), 5,654 under. The Vietnamese
    half is about 20,100 bytes gzipped as source (4,740 for the strings, 7,900 for the data, 7,489 for the posts), so
    taking it out makes the room. If a build cannot stay within it, the builder stops and tells the coordinator: no
    entry raises the budget.
  - **After `load`:** three.js is never in the entry (the budget step) and is requested only after `load`, as the
    scene's code and the Vietnamese pack are, but for the pack's exception above (check 1).
  - **Pictures of the first view:** at most two stills are requested before `load`, the tower's back half and its front
    half, of the scheme and the width in use only, as AVIF, which the browsers of the site's floor (15b) show. Together
    at most 120,000 bytes on a wide window and 60,000 on a phone (coordinator). The figure is apart from C13, as the
    font files are (C26). It is a ceiling the coordinator set and nobody measured: the draft's notes give its two at
    about 300 kB of WebP and ask for less, and its four full-screen world stills are 21 to 43 kB each. If they cannot be
    made to look right within it, the builder stops and tells the coordinator. No other picture is requested before
    `load`. Each has its box reserved in `index.html`, so nothing moves when it comes (checks 1 and 6).
  - **When no scene runs**, the stills take the same places and three.js is not requested: reduced motion; no WebGL 2,
    or only with a major performance caveat; data saver (`saveData`), and `prefers-reduced-data` as in the draft; forced
    colours; 2 GB of memory or less; two cores or fewer. `canRunScene` has all of these but reduced motion, which
    `StackScene.tsx` reads beside it (`:26-35`, `:103`), and forced colours and `prefers-reduced-data`, which this entry
    adds. This entry exports the reduced-motion hook too, for 29 (checks 2 and 3).
  - **A slow frame:** above 30 ms a frame on average the resolution steps down; above 90 ms the stills come back, for
    good on that visit. The rule is a function of its own, with a unit test on lists of frame times. It leaves out only
    a frame that follows a stop (coordinator); the draft also leaves out every frame of 400 ms or more, so there the
    slowest device never gets the still. Today's renderer steps down and has no way back to the still
    (`stackRenderer.ts:853-871`).
  - **A phone** gets the lighter path: a pixel ratio of at most 1.5, and no multisampling, as in the draft. No check
    reads this, nor that the light path and the stills follow a resize: the reviewer reads both in the code.
  - **Stops:** nothing is drawn off screen or in a hidden tab, or while paused with nothing moving (check 4).
  - **Pause (WCAG 2.2.2):** motion that starts by itself, the float and the light, stops at the Pause button; what
    follows the visitor's own pointer and scroll goes on. The button shows only while a scene that moves by itself is
    live.
  - **Contrast:** every text at 4.5:1 or more in both schemes (check 5).
  - **Layout shift:** no worse than `main`'s (check 6). With Vietnamese stored, the change of words after the page is
    drawn may count as a shift where `main`'s first render does not, so this limit can ask for room reserved for both
    languages ([the confirmation of
    #61](https://github.com/KaneNguyen03/kanenguyen-site/pull/61#pullrequestreview-6547460737), N3).
  - **Fonts** from the site and never from another host (K16, C26), checked by the budget step.
  - **Its own HTML entry:** no framework script, stylesheet or provider on `/` (check 1's list).
- **The draft's shortcuts this entry replaces:**
  - it takes the font from Google and three.js 0.170.0 from another host: the site's own files, and the `three` 0.187.0
    already installed. The scene is looked at again, since it was drawn with another version;
  - "Email me" goes to the contact page, the CV is not there, and links name a fixed host: the site's data, the imported
    file, and paths on the site;
  - it holds every word twice more, in the page and in a list, and swaps them with `innerHTML`; a pattern sets the
    no-break spans: React text from the strings, with the spans as elements;
  - it keeps its own `lang` and theme keys and uses `light-dark()` and the `popover` attribute, both newer than the
    site's floor of Chrome 111 and Safari 16.4: the site's two providers with their keys, the `.dark` class, and a menu
    that opens, takes the focus, closes on Escape and gives the focus back in every browser of that floor;
  - its tower stills load even where WebGL runs. They stay the first picture everywhere, since the scene comes only
    after `load` and the place would be empty until then, but within the figure above. This one is kept on purpose,
    smaller (coordinator);
  - without a script a visitor with a dark system gets the light still: with no class on `<html>`, `index.html` follows
    `prefers-color-scheme`;
  - it reads the window's width once: the light path and the stills follow a resize;
  - its address options for a still, a language or a part are for taking pictures: none is in the site;
  - its "Skip to content" jumps past the first screen: `#main`, as today;
  - its scene frees nothing: disposed, as 14 does;
  - its tower's place in the name is set by hand for "Kha (Kane) Nguyen". Kept as numbers for that name, and set again
    if O25's answer changes the letters.
- **The stills** are captures of this entry's own tower at rest, without text and without grain, made in the checks'
  browser and encoded with sharp 0.35.6, as 13's tool is installed. The draft's own stills show what they look like, and
  may be encoded instead where they lie on the scene to the pixel. The comment names which was used for each, and its
  size.
- **What could not be tested, and who tests it.** The build machine has no graphics card, so smoothness is never judged
  there. Safari, Firefox, a real phone and a screen reader have seen nothing of the draft. The checks measure what 14's
  measure instead. Kane looks at the rest: his own phone at 29, and once the site is live (11) the frame rate on a real
  graphics card, Safari and Firefox, a high-DPI screen, and a screen reader. Until then they are listed as not verified.
- **Depends on:** 15b, whose page it changes. **Runs beside:** 25, 26, 10c, 11 and 27: its paths are outside every glob
  of theirs ([the check](#checking-the-may-touch-globs)).
- **Waits for Kane:** nothing: this entry has merged ("As merged", above). O26, his look at pictures of the built part,
  is answered: yes, as in the pictures (K53), and the thirteen things of the old page that the new part does not have
  stay out (K54). His yes was given on pictures of the build at `0ac8b08c`, and the coordinator reads it as covering the
  head that merged ([decisions](decisions.md#kanes-decisions), under K54, says why; coordinator).
  O23, his yes to the finished
  draft, is answered (K49), and this entry started on 29 December 2026. O25, which held only the name on the Vietnamese
  page, is answered too (K52): the first screen shows `P.personalInfo.name` in both languages, as today, `home.heroName`
  is not added, and nothing changes in the footer, the pages' titles or the about page. The next sentences, down to "in
  two spellings", are the record of what O25 asked and of its other answer, which is not built. O25 asks
  about the name in large letters on the Vietnamese home page's first screen, and no other place (coordinator). A new
  spelling is shown there only, from a string of the home
  page's own, `home.heroName`, which is then added with today's spelling in English. The data does not change, since
  `personalInfo.name` also feeds the footer (`Footer.tsx:91`), the title, author, keywords and structured data of every
  page that uses `SEO` (`SEO.tsx:103`, `:110`, `:128`, `:150`) and the about page (`AboutPage.tsx:55`). Those keep the
  name as it is until Kane says they follow, which the coordinator asks him if his answer is (b); until he has answered
  that, the Vietnamese home page shows the name in two spellings. Under O26's (b), a change he asked for would have been
  a new commit on the same branch, never a rewrite of pushed history, then O26 again for the new head. A later head that
  shows another look goes to him again (coordinator).
- **May touch:** `apps/portfolio/src/kane/homepage/**`, `apps/portfolio/src/kane/entry.tsx`,
  `apps/portfolio/src/kane/mount.tsx`, `apps/portfolio/src/kane/pages/HomePage.tsx`,
  `apps/portfolio/src/kane/components/HeroSection.tsx`, `apps/portfolio/src/kane/components/stack/**`,
  `apps/portfolio/src/kane/i18n/**`, `apps/portfolio/src/kane/data/portfolio.ts`,
  `apps/portfolio/src/kane/data/blog.ts`, `apps/portfolio/src/kane/contexts/LanguageContext.tsx`,
  `apps/portfolio/index.html`, `apps/portfolio/vitest.setup.ts`, `apps/portfolio/package.json`, `pnpm-lock.yaml`.
- **Must not change:** every other path: the pictures (`apps/portfolio/src/kane/assets/**`), `index.css`, `fonts.ts`,
  `Header.tsx`, `Footer.tsx` and the other sections, every other HTML entry, `apps/portfolio/vite.config.ts`, the budget
  script (`apps/portfolio/scripts/**`), `apps/portfolio/worker/**`, `apps/portfolio/public/**`, `packages/**`, and the
  tests that exist. In `package.json`, one line. In the strings, no word but the two above, and `home.heroName` if O25's
  answer is (b).
- **Verification:**
  - CI, with the budget step's lines for every page in the comment; the size count. `pnpm-lock.yaml` in a commit of its
    own ([rules](rules.md#size)).
  - The moved Vietnamese strings: the lines `strings.ts` loses are the lines `strings.vi.ts` gains, shown by a `diff`
    that prints only the two changed strings and the file's frame.
  - **The home look's checks**, which 29 and 30 run too: 14's three.js checks, each on its head against its parent, with
    the same harness, browser, container and two builds, and each result in the comment as 14 says. What differs:
    - the harness is 14's, which the coordinator keeps for these entries. The reviewer reads the builder's diff of it.
    - Its clock. Software drawing takes about a second a frame, so the slow-frame rule would rightly bring the stills
      back at once. In every check the harness gives the page's `requestAnimationFrame` and `performance.now` a clock
      that moves 16 ms a frame, and measures check 8's times and its own limits with the true one. Every wait for the
      page to settle, each "at rest" of 28 to 30 included, is counted in the page's clock: 2 seconds of it, 125 frames,
      after the last scroll or pointer move. At 14's 0.7 frames a second that is about 3 true minutes, so such a wait
      may take 5, and one that runs out fails. One more run, with the page on the true clock, shows the stills come
      back, with no error.
    - Check 1 also lists every picture requested before `loadEventEnd`, with its bytes, against the figure above; the
      Vietnamese pack's start, with English stored, with Vietnamese stored, and with "VI" pressed; with Vietnamese
      stored and the pack's request aborted, that the page stays whole in English and `localStorage` still holds `vi`;
      and no request to another host.
    - Checks 2 and 3 are repeated for forced colours, data saver, `prefers-reduced-data`, 2 GB and two cores, each
      emulated alone; for `prefers-reduced-data` the harness answers that `matchMedia` query.
    - Check 4 also presses Pause: once the page's clock is 2 seconds past the pointer's last move, the draws in the next
      2 true seconds are 0; Play brings them back.
    - Check 5 runs at the top of the page and at each part this entry builds, at 1440×900 and at 390×844, in both
      languages. A text drawn as an outline is read by its stroke's colour.
    - Check 6 asks the same of the head as in 14, and in place of 14's known flake compares each build's CLS over five
      loads with English stored and five with Vietnamese: in each the head's highest is no more than the parent's
      highest.
    - Check 7's captures are at 1440×900 and 390×844, in both schemes and both languages, of each part this entry
      builds, live and with reduced motion, the ones O26 shows Kane. Everything below the first screen is the parent's
      to the pixel, but for the live gallery's own motion.
    - The bar and its menu by keyboard at 390×844 and 1440×900: every control reached, named and shown in focus; Escape
      closes the menu. No sideways scroll at 320, 390, 820, 821, 1100, 1180 and 1440 px.
  - The other pages: captures of the eight at 1440×900, in both languages, are the parent's, the two blog pages on one
    local database.
  - Red runs, each made locally and never committed: the renderer imported statically (budget step and check 1); the
    Vietnamese pack imported statically by the home root (check 1); reduced motion taken out of the gate (check 2);
    forced colours taken out of it (its repeat of check 2); the off-screen stop taken out (check 4); the Pause button
    not wired (check 4); one text in its ground's colour (check 5); a block of 40 px added above the first screen's text
    once the still has loaded (check 6), which the builder shows going red before relying on check 6; a still of the
    other scheme loaded too (check 1's list).
- **Leaves:** the projects (29); the other parts, the strings no code reads any more, and what the old look leaves in
  `index.css` (30).
- **Size:** about 1,200 lines added, about 1,650 removed, and about 275 moved, which the count takes twice. Estimate,
  from the length of the draft's own code at this repository's line length: the renderer about 550; the root, the bar
  with its menu and the first screen about 270; the stylesheet about 200; `index.html` about 70; the language pack about
  50; the tests about 60. Removed: `HeroSection.tsx`'s 347 lines, `StackPoster.tsx`'s 55, `stackRenderer.ts`'s 1,008,
  and parts of others. The body gives the reason ([rules](rules.md#size)): the removed files are read by their names and
  the moved strings by the `diff` above. The commits come in this order, each building and passing its tests, so that
  each is read alone: the font; the Vietnamese half; the bar and the first screen with its stills; the tower. It merged
  at 4,229 lines by the count, 2,445 added and 1,784 removed, against the 1,200 and 1,650 above, and the
  275 moved, which the count takes twice; the reason, as
  [#64](https://github.com/KaneNguyen03/kanenguyen-site/pull/64)'s body gives it: "The moved strings are 281 of
  them; the stylesheet has 680, one declaration a line; the renderer and the module it shares have 760."

### 29. `feat(home): the four projects as worlds the page turns through`

- **Delivers:** part 4 of the finished draft (28 says what that is): Selected Work as one stage, on which four scenes,
  one for each project, turn past as the page scrolls.
  - **Its words.** `h`, `P` and the rule that the builder writes no words of its own are 28's:

    | Part | Words |
    | ---- | ----- |
    | 4 Projects, its head | `h.selectedWork`, `h.selectedWorkSubtitle`, `h.viewAllProjects` |
    | Each project | Its `name`, cut at the dash into title and subtitle as today (`HomeProjectTeaser.tsx:31`); `responsibilities[0]`, but `[1]` for B-eInvoice; `period`; the first five of `technologies`; links to `liveDemo` (`h.playInBrowser`), `github` (`common.sourceCode`) and `/projects` (`common.readMore`); `common.opensInNewTab` |
    | Poke Life v2's picture | From the 2024 project, "Poke Life Food Management": its `image`, `name`, `period` and `liveDemo` (`common.liveDemo`) |
    | The large picture | `common.close` |

    The four projects and their order are today's (`FEATURED`, `HomeProjectTeaser.tsx:14-19`); the list moves with the
    part. Poke Life v2 has no picture in the data, so the draft shows the 2024 app's. Its caption there is cut out of a
    sentence of Poke Life v2, and no string holds it: the caption here is the 2024 project's own `name` and `period`
    (coordinator).
  - **Changed strings**, in Vietnamese only, to sentence case. Only the home page reads either key:
    - `home.selectedWork`: "Công Việc Tiêu Biểu" becomes "Công việc tiêu biểu";
    - `home.viewAllProjects`: "Xem Tất Cả Dự Án" becomes "Xem tất cả dự án".
  - **The stage first, in 2D.** A section four screens long holds a stage as high as the window that stays in place
    while it is scrolled. Each project has its title, its facts and its picture; the text of the one in front is shown,
    the list of the four turns to any of them, and so do the arrow keys while the stage fills the window. Under them is
    a still of the world in front. Every project's text stays in the page in its order, so a screen reader reads all
    four, and a link that takes the focus turns its project to the front. On a sideways window less than 560 px high the
    four stand one under another on their stills, with no stage.
  - **Then the scenes, in three.js**, as the draft's notes describe them under "Four worlds": the ring, the camera that
    stands in its middle, the four objects with their floor, fog and motes, and each world's colours. A renderer of its
    own in `apps/portfolio/src/kane/homepage/`, on a canvas and a context of its own, as today's gallery has. What it
    shares with the tower (the mesh builder, the noise, the slow-frame rule) is in one module that both import. The
    stage keeps `data-scene="gallery"` and `data-state`, and the section `aria-labelledby="work-title"`, which the
    checks read.
  - **The bar** takes its light colours while the stage is under it.
  - **As merged ([#68](https://github.com/KaneNguyen03/kanenguyen-site/pull/68)):** as `f7414249`, on 1 January 2027,
    from the head `5908f929`, GitHub's merge of `main` into `d5d5dba0`, which
    [the second review of #68](https://github.com/KaneNguyen03/kanenguyen-site/pull/68#pullrequestreview-6585325446)
    passed on one condition, that Kane be told of the change of colour below;
    [the first](https://github.com/KaneNguyen03/kanenguyen-site/pull/68#pullrequestreview-6574990251) failed
    `99f5cd48`. Paths here are under `apps/portfolio/src/kane/homepage/`. How it came out, where the text above does not
    say it:
    - Each text over a world stands on a soft ground, which lowers whatever is brighter than one dark colour of that
      world to that colour (`worlds.css:162`). Without it, text fell under 4.5:1 at 18 of the 20 windows the first
      review read (B1). The lowest contrast by formula is 5.17:1, and the page's grain lowers it to 4.78 in the dark
      scheme (the second review, N1).
    - Half way through each turn all the grounds take the colour of the next world in one step (`Worlds.tsx:295`; the
      second review, S1). Kane tried that very build on a phone before the yes of K57, and the coordinator named the
      step to Kane afterwards (coordinator).
    - For the same contrast, and otherwise than the finished draft: a soft shadow at the titles, stronger shades at the
      sides, and objects about 7 % smaller on a wide window (#68's body, "Tradeoffs").
    - The four also stand one under another on a window at most 820 px wide and less than 620 px high, or less than 640
      at 350 px wide or less, where the longest text does not fit the stage (#68's body, "Tradeoffs").
  - **Its named limits:**
    - At 844×390, going back by keyboard, the second picture stands 9 of its 126 px under the bar (the second review,
      N5).
    - One frame is drawn behind the large picture when it is opened before the scene is ready (the first review, N1).
    - A window that crosses the line between the two layouts keeps its scroll position, not its project; the scene is
      built again at each crossing; and the bar can keep the other layout's colours until the next scroll (the first
      review, N2).
    - An address such as `/#neon-arcade`, opened from elsewhere, stays at the top of the page, as one such as
      `/#work-title` did before (the first review, N4).
    - Not verified by anyone: a graphics card, Safari, Firefox, a high-density screen, a screen reader, and the contrast
      while the worlds turn (the second review, "Not verified"). The first five need a person who has them.
- **What it replaces and what stays** of what 15a and 15b built (K21's idea stays: the four projects in three.js).
  - Removed: `HomeProjectTeaser.tsx`, `gallery/WorkGallery.tsx` and `gallery/galleryRenderer.ts`, with the rows, the
    column of texts beside a stage, the pictures hung as planes, and the drawn card of Poke Life v2.
    `ProjectPlaceholder.tsx` stays: the projects page uses it (`ProjectsPage.tsx`).
  - Kept, as 15b settled them: the renderer is asked for only when the stage is within a screen, after `load` and an
    idle moment, and when `canRunScene` says yes and the visitor has not asked for reduced motion. The gallery on `main`
    got the second from `GALLERY_QUERY` (`HomeProjectTeaser.tsx:132`), which goes, so this scene reads the hook 28
    exports from `StackScene.tsx`. Kept too: the 2D stage is under the canvas until the scene is ready, and comes back
    when it fails or loses its context; a switch of language changes the text and does not rebuild the scene; one place
    for each project, counted from the list and never fixed at four; everything disposed at teardown.
  - Changed: a phone and a touch tablet get this stage and its scene too. 15b gave them the rows.
- **The limits.** All of 28's hold, with the same checks. For this part:
  - **First load (C13)**, 192,081 bytes gzipped: the budget step. The stage in 2D is in the entry, the renderer is not.
    If a build cannot stay within it, the builder stops and tells the coordinator.
  - **Nothing of this part is requested before `load`** but what the entry holds: no still, no project picture. The
    pictures are lazy, and a world's still is asked for when it is near (check 1).
  - **No scene** (reduced motion, no WebGL 2, data saver, forced colours, 2 GB or two cores or less) and a **slow
    frame**: the four stills, on the same stage. With reduced motion the worlds change with no turn between them, and
    the page does not scroll smoothly (checks 2 and 3).
  - **A phone:** the lighter path, with a pixel ratio of at most 1.5, no multisampling, and 44 motes in place of 130. No
    check reads this, nor that the light path and the stills follow a resize: the reviewer reads both in the code.
  - **Stops:** nothing is drawn off screen, in a hidden tab, or behind the open large picture; the tower and the worlds
    draw together only while both are in view (check 4).
  - **Pause (WCAG 2.2.2):** the objects sway and the motes drift by themselves, so 28's button stops them too. The turn
    follows the visitor's scroll and goes on.
  - **Contrast:** 4.5:1 or more in both schemes for every text of each world at rest, over the live scene and over its
    still. The next world's title stands at the edge as an outline: its stroke is held to the same figure (check 5).
  - **Layout shift:** the stage's place and size are fixed before the first paint (check 6).
  - **Pictures (K40, K41).** A project picture is the file on `main`, the one the data's `image` names, shown whole in
    its own proportions, and the large view shows the same file. The draft shows a part of each: its box has other
    proportions than all four files, and it enlarges them behind it. A crop is a new picture, and this entry makes none
    (coordinator). None of the four is among the seven 13 covered: 13 lists all four among the pictures that show no one
    else's detail. The picture of B-eInvoice is `beinvoice.webp`, and no other picture of that employer is shown.
    `apps/portfolio/src/kane/assets/**` does not change.
- **The draft's shortcuts this entry replaces:**
  - its links to a project are marks at fixed heights, so on a sideways phone those to projects 2 to 4 land wrong: each
    link goes to its project where it is, in both layouts;
  - each title's width and each picture's crop are typed by hand: the title is fitted to its measured width, in Archivo;
  - its outline of the next title is drawn at 62 % of its colour, which can fall under the figure above where a sky is
    light: made stronger wherever check 5 says so;
  - its arrow keys answer wherever the focus is: they leave a menu, the large picture and a pressed modifier alone;
  - the choice of the phone's stills is made once, at the start: it follows a resize;
  - its scene frees nothing: disposed, as 15b does;
  - what 28 lists for the whole page: three.js from another host, words held twice, links to a fixed host, address
    options.
- **The stills:** one for each world and width, eight files, since the worlds are the same in both schemes. Made as 28
  makes its own, from this entry's scene at rest, without text or grain. The gradient that darkens the stage behind the
  text stays in the stylesheet, over the still and over the canvas.
- **What could not be tested, and who tests it:** as in 28. This is the heaviest scene of the page and the first the
  phone gets here, so **this entry ends with Kane trying the page on his own phone** (O27, answered: K56 and K57). The
  build machine cannot show him how smooth it is.
- **Depends on:** 28, whose root, bar, stylesheet and scene code it uses. **Runs beside:** 25, 26, 10c, 11 and 27: its
  paths are outside every glob of theirs ([the check](#checking-the-may-touch-globs)).
- **Waits for Kane:** nothing: this entry has merged ("As merged", above). O27, Kane's look at pictures of the built
  part and the try on a phone, is answered
  with yes twice: on 31 December 2026 for `49df6453` (K56), and on 1 January 2027 for `d5d5dba0`, after the fix of the
  first review had changed the look (K57). The three things of today's Selected Work that K50's text gives to this entry
  stay out (K55). This entry deploys nothing.
- **May touch:** `apps/portfolio/src/kane/homepage/**`, `apps/portfolio/src/kane/pages/HomePage.tsx`,
  `apps/portfolio/src/kane/components/HomeProjectTeaser.tsx`, `apps/portfolio/src/kane/components/gallery/**`,
  `apps/portfolio/src/kane/components/stack/**`, `apps/portfolio/src/kane/i18n/strings.vi.ts`.
- **Must not change:** every other path, as 28 lists them, `apps/portfolio/index.html`, `apps/portfolio/package.json`
  and `pnpm-lock.yaml` among them: no package is added. The tower looks and moves as 28 left it. In the strings, no word
  but the two above.
- **Verification:**
  - CI, with the budget step's lines for every page; the size count.
  - The home look's checks (28), on the head against its parent, with these differences:
    - check 1: the worlds' chunk is not requested at the top of the page, and is once the stage is within a screen, at
      1440×900 and at 390×844; never with reduced motion;
    - checks 2 to 5 at each of the four worlds at rest, as 28 counts it in the page's clock, at both sizes, and check 5
      in both languages; on the head the stage's `data-state` is `live` first, and a wait that runs out fails the place.
      A wait of 5 true minutes for 125 frames needs 0.42 frames a second; heavier scenes may draw slower on the build
      machine, and then the builder reports the rate ([the confirmation of
      #61](https://github.com/KaneNguyen03/kanenguyen-site/pull/61#pullrequestreview-6547460737), N2); the wait stays as
      28 has it.
      Check 4 also opens the large picture over each world: once the page has settled, the draws in 2 true seconds are
      0, and above 0 again after it closes;
    - check 6: the parent's stage is another one, so its box is not compared. At each world the head's stage is as high
      as the window and its top is at 0, within 0.6 px, two frames after the scroll and 3 seconds later;
    - check 7's captures are of the four worlds, live and as stills, the ones O27 shows Kane, and of a sideways window
      of 844×390. The rest of the page is the parent's.
  - A link to each project, from the top of the page, lands on it at 1440×900, 390×844 and 844×390. By keyboard: the
    arrow keys, each link in order, and the large picture, which opens, holds the focus, closes on Escape and gives it
    back.
  - Playwright's `ariaSnapshot()` of the section in both languages: four headings in order, each with its text and its
    links, whichever world is in front.
  - After a switch of language at the second world the scene is still `live` and the text is in the other language.
  - With three projects and with five in the list, on a scratch change never committed: each has its place and the turn
    ends at the last.
  - Each project picture's drawn proportions are the file's, within a pixel.
  - Red runs, made locally and never committed: the renderer imported statically (budget step and check 1); the stills
    hidden while no scene runs (check 3); the off-screen stop taken out (check 4); the Pause button not passed to this
    scene (check 4); the outline at a fifth of its strength (check 5); 40 px added above the stage's box inside its
    section (check 6); a picture given the draft's box (the proportions).
- **Leaves:** the other parts, and `.gallery-stage` and its colours in `index.css`, which nothing uses after this (30).
- **Size:** about 850 lines added and about 880 removed, the three removed files whole. Estimate, as 28's: the renderer
  about 450, with its four objects and what stands behind them; the stage, its turn and the large picture about 200; the
  stylesheet about 130; the tests about 50; the calls and the shared module about 20. The body gives the reason
  ([rules](rules.md#size)). The stage in 2D with its stills is one commit and the renderer the next, as 15a and 15b were
  two entries, so that each is read alone. It merged at 3,039 lines by the count, 2,096 added and 943 removed; by
  [#68](https://github.com/KaneNguyen03/kanenguyen-site/pull/68)'s body, the three removed files are 877 of them, the
  stylesheet has 739, one declaration a line, and the renderer 711.

### 31. `feat(projects): Moon Rabbit Tea Garden leaves the site, Contact Sheet joins the projects page`

- **Delivers:** Kane's two decisions on the list of projects (K58 and K59), in both languages.
  - **Moon Rabbit Tea Garden leaves every page**, and its code goes whole: Git keeps it. Where it stands, at `d5d5dba0`,
    the head of 29's pull request; paths are under `apps/portfolio/src/kane/` but for the last:
    - `data/portfolio.en.ts` and `data/portfolio.vi.ts`: the project's entry (`:146-168`), its import (`:9`), and one
      sentence of the about text (`:33`);
    - `assets/projectImages.ts` (`:10`, `:29`) and `assets/moon-rabbit-tea-garden.webp`;
    - the `garden` world: `homepage/Worlds.tsx:23`; `homepage/stage.ts:1` and `:7`; `homepage/worlds.css:134-136` and
      `:614-616`; in `homepage/worldsRenderer.ts` its object (`:306-351`), what stands behind it (`:392-412`), its turn
      in `FACES` (`:415`), and what only it uses, the `MOON` surface (`:57`, `:125-128`, `:160`) with `vFacing`,
      which only that surface reads (`:101`, `:108`, `:120`), and the import of `CylinderGeometry` (`:5`); its two
      stills, `homepage/stills/garden-wide.avif` and `garden-phone.avif`; and its cases in
      `homepage/__tests__/worlds.test.tsx` (`:26`, `:74`, and "all four" in the title at `:66`);
    - `components/HomeShipLoop.tsx:10`, the list of the links under "How I work";
    - `home.shipSubtitle`, in `i18n/strings.ts:303` and `i18n/strings.vi.ts:114`;
    - the text a reader with no script gets, `apps/portfolio/index.html:96`.
  - **The home page's stage then has three worlds**: B-eInvoice, Poke Life v2 and Neon Arcade, in today's order, each as
    29 left it. Nothing takes the fourth place now.
  - **Four sentences change with it**, and no other (coordinator):

    | Where | Today | Then |
    | ----- | ----- | ---- |
    | `home.selectedWorkSubtitle`, English | "then three products" | "then two products" |
    | the same, Vietnamese | "và ba sản phẩm" | "và hai sản phẩm" |
    | `home.shipSubtitle`, English | "Moon Rabbit Tea Garden and Neon Arcade were both built this way." | "Neon Arcade and Poke Life v2 are both built this way." |
    | the same, Vietnamese | "Moon Rabbit Tea Garden và Neon Arcade đều được làm theo cách này." | "Neon Arcade và Poke Life v2 đều được làm theo cách này." |
    | the about text, English | "Moon Rabbit Tea Garden (Unity) and Neon Arcade (Rust + WebAssembly) are built this way." | "Neon Arcade (Rust + WebAssembly) and Poke Life v2 (NestJS + React) are built this way." |
    | the same, Vietnamese | "Moon Rabbit Tea Garden (Unity) và Neon Arcade (Rust + WebAssembly) đều được làm theo cách này." | "Neon Arcade (Rust + WebAssembly) và Poke Life v2 (NestJS + React) đều được làm theo cách này." |
    | `index.html:96`, English only | ", Moon Rabbit Tea Garden (Unity)." at its end | "." |

  - **Contact Sheet gets a card on the projects page**, after Poke Life v2's in the data (coordinator). It has no
    `image`, so the page draws `ProjectPlaceholder`, as it does for Poke Life v2; `liveDemo` is empty; `github` is
    `https://github.com/KaneNguyen03/contact-sheet`. The card's own face shows the name, the period, the role and the
    technologies; the `responsibilities` show in the window its architecture button opens
    (`pages/ProjectsPage.tsx:124-149`, `components/ArchitectureModal.tsx`), which draws no diagram for it, as for Poke
    Life v2. **These are its words, whole. The builder copies them and the reviewer compares them** (coordinator). They
    were checked against the repository at `bff0168c`:
    - `name`, in both languages: "Contact Sheet – Street-Food Photo Search".
    - `period`: "Dec 2026 (in progress)"; in Vietnamese "Dec 2026 (đang phát triển)", with the month as that file writes
      its months.
    - `technologies`, in both: "TypeScript", "React", "Vite", "Hono", "Cloudflare Workers", "D1 (SQLite FTS5)", "R2",
      "GitHub Actions".
    - `role`, English: "Product owner directing a team of coding agents — I set the scope, approve the plan and the look
      and make the decisions; builder agents build one plan PR at a time and an independent review agent QAs each before
      it is merged."
    - `role`, Vietnamese: "Product owner điều phối một đội coding agent — tôi chốt phạm vi, duyệt kế hoạch cùng giao
      diện và ra quyết định; agent builder làm lần lượt từng PR theo kế hoạch, và một agent review độc lập QA từng PR
      trước khi merge."
    - `responsibilities`, English:
      1. "A collection of 4,000 openly licensed street-food photos. 3,850 of them are in a gallery, each with a page of
         its own, and can be found by words: full-text search over titles and captions. It runs on a local machine and
         is not deployed yet."
      2. "Still planned: search by meaning and by an example photo, fused with the word search into a hybrid search, and
         answers in plain language that cite their photos."
      3. "The evals came before the search: a golden set of 300 label queries, 300 paraphrased queries, 150 photo
         queries and 65 question-and-answer cases. Search methods are scored with recall, nDCG and MRR and their 95%
         intervals; the question-and-answer cases have fixed checks, ready for the answers still to come. CI fails when
         a results file no longer matches the code."
      4. "Every photo carries its author and its licence, and a test fails on one without them."
    - `responsibilities`, Vietnamese:
      1. "Bộ sưu tập 4.000 ảnh ẩm thực đường phố có giấy phép mở. 3.850 ảnh trong số đó có trong thư viện ảnh, mỗi ảnh
         một trang riêng, và tìm được bằng từ khóa: tìm kiếm toàn văn trên tiêu đề và chú thích. Hiện chỉ chạy trên máy
         local, chưa deploy."
      2. "Sắp tới: tìm theo ý nghĩa và tìm bằng ảnh mẫu, kết hợp với tìm theo từ khóa thành hybrid search, và trả lời
         bằng ngôn ngữ tự nhiên có dẫn nguồn là các bức ảnh."
      3. "Phần đánh giá (eval) được làm trước phần tìm kiếm: bộ golden dataset gồm 300 truy vấn theo nhãn, 300 truy vấn
         diễn đạt lại, 150 truy vấn bằng ảnh và 65 ca hỏi đáp. Các phương pháp tìm kiếm được chấm bằng recall, nDCG và
         MRR kèm khoảng tin cậy 95%; các ca hỏi đáp có sẵn bộ kiểm tra cố định, chờ phần trả lời sẽ làm sau. CI báo lỗi
         khi file kết quả không còn khớp với code."
      4. "Ảnh nào cũng ghi rõ tác giả và giấy phép; thiếu một trong hai là test báo lỗi."

    A line break inside a quotation above is this page's, not the text's. Contact Sheet is not deployed anywhere, so no
    word may suggest that a visitor can open it.
  - **The CV file**, `assets/Kane_Nguyen_CV.pdf`, is replaced by the one of Kane's profile repository, byte for byte, in
    a `Copied-from` commit of its own ([rules](rules.md#size)); the one before it named the project, and was also older
    than the profile's (coordinator). The entry allowed it a pull request of its own (coordinator), and it came so:
    [#72](https://github.com/KaneNguyen03/kanenguyen-site/pull/72), merged on 2 January 2027 as `8278dc72`, brought
    the profile's file at `c15ee3fa`, where Poke Life v2 takes the project's place (K62) and which Kane had seen (K63).
    No agent writes a word of the CV in this repository.
  - **As merged ([#70](https://github.com/KaneNguyen03/kanenguyen-site/pull/70)):** as `33054ae5`, on 2 January 2027,
    from the head `aa7ba95e`, GitHub's merge of `main`, which brought the CV alone, into `f773525b`, which
    [the review of #70](https://github.com/KaneNguyen03/kanenguyen-site/pull/70#pullrequestreview-6588079173)
    passed with no condition. Paths here are under `apps/portfolio/src/kane/`. How it came out, where the text above
    does not say it:
    - Two more sentences changed than the four above (coordinator): in "How I work", the steps "Brief" and "Build" say
      "task", in Vietnamese "việc", where they said "issue", since the repositories that stay do not work from issues.
      Kane saw them (K60).
    - One file outside "May touch" changed (coordinator): `components/ProjectPlaceholder.tsx:24`. The date on a card
      without a picture breaks onto another line before it reaches the drawing; on a phone it ran across it.
    - The contrast was read at twelve windows and not at the ones named under "Verification", and the whole test suite
      was run once. The coordinator cut both: the second review of #68 had read the same stylesheet at 32 more windows,
      and this entry only takes lines out of it ([the author's
      comment](https://github.com/KaneNguyen03/kanenguyen-site/pull/70#issuecomment-8295953403), "Contrast, at twelve
      windows" and "Tests, CI, scope").
    - Neon Arcade is the last world now, and at 1440×900 it is drawn 0.47 px higher than before, as the fourth was (the
      author's comment).
    - Three effects on the projects page that nobody had named before the review (N1): at 1440 px Poke Life v2's card
      stands in the other column; Neon Arcade's card is 48 px taller; and the filter "React" shows nine projects, not
      eight. The coordinator named them to Kane on 2 January 2027, after K60 (coordinator).
  - **Its named limits**, from that review:
    - Poke Life v2's date also breaks at some widths where it stood just clear of the drawing before: 370 to 384 px in
      English, 420 to 450 and 892 to 932 px in Vietnamese (N2).
    - At 320 px with a scrollbar that takes room, the title "Contact Sheet" wraps and the last letter of "Contact"
      touches the drawing, at 4.18:1 in the dark scheme (N3).
    - A missing still does not stop the build, and the project put back in one language's data turns no test red, as
      before (N4).
    - Not verified by anyone: a graphics card, a real phone, Safari, Firefox, a high-density screen, a screen reader,
      and the contrast while the worlds turn. Of the causes for no scene, data saver, `prefers-reduced-data` and 2 GB of
      memory were not run again, nor was the slow-frame rule (the review and the author's comment, "Not verified").
- **The limits:** all of 28's and 29's, with the same checks, now at three worlds.
- **Depends on:** 29. **Runs beside:** 25, 26, 10c, 11 and 27: its paths are outside every glob of theirs ([the
  check](#checking-the-may-touch-globs)). It may touch the home page's own folder, as 30 may, so the two do not run at
  the same time, and 30 depends on this entry too. 30's builder could start once this entry's pull request was open,
  and takes this entry's merge in before its own first push (coordinator). 11's first production deploy waited for this
  entry, which has merged (coordinator).
- **Waits for Kane:** nothing: this entry has merged ("As merged", above). O29, Kane's look at the stage with three
  worlds and the projects page with the new card, in pictures, and at the card's words and the changed sentences, is
  answered: yes, as in the pictures and as in the words (K60), for the head `f773525b`.
- **May touch:** `apps/portfolio/src/kane/homepage/**`, `apps/portfolio/src/kane/components/HomeShipLoop.tsx`,
  `apps/portfolio/src/kane/data/portfolio.en.ts`, `apps/portfolio/src/kane/data/portfolio.vi.ts`,
  `apps/portfolio/src/kane/i18n/strings.ts`, `apps/portfolio/src/kane/i18n/strings.vi.ts`,
  `apps/portfolio/src/kane/assets/projectImages.ts`, `apps/portfolio/src/kane/assets/moon-rabbit-tea-garden.webp`,
  `apps/portfolio/src/kane/assets/Kane_Nguyen_CV.pdf`, `apps/portfolio/index.html`.
- **Must not change:** every other path: every other picture, 13's seven included, `apps/portfolio/package.json` and
  `pnpm-lock.yaml`. In the strings and the data, no word but the ones above. The three worlds that stay, their
  stills included, are as 29 left them.
- **Verification:**
  - CI, with the budget step's lines for every page; the size count.
  - A search of `apps/portfolio/` for "Moon Rabbit", "moon-rabbit" and "moonRabbit", and for the word `garden`, finds
    nothing but the CV, if it is not replaced yet.
  - The home look's checks (28), at the three worlds, with 29's differences, but that outside the part the page is the
    parent's except for the line (`home.shipSubtitle`) and the links under "How I work"; and the contrast of every text,
    still and live, over the window sizes the fix of #68 was checked at: 20 windows of the review, every pair of the
    widths 320, 600, 820, 821, 1100, 1101 and 2560 with the heights 360, 559, 560, 619, 620, 900 and 1300, and 360×740
    and 390×664
    ([the author's comment](https://github.com/KaneNguyen03/kanenguyen-site/pull/68#issuecomment-8277879468), "B1").
  - Each of the three worlds at rest is drawn as its parent draws it, but for the noise the parent has against itself
    and for what follows from the count: the places of the motes, which are drawn over the whole ring
    (`worldsRenderer.ts:499-504`), the list of the projects, and, beside Neon Arcade, whatever of the world that left
    stood at the edge, its outlined title included.
  - `ariaSnapshot()` of the part in both languages: three headings in order, each with its text and its links.
  - The projects page and the about page, captured in both languages and both schemes at 1440×900 and 390×844; the other
    pages are the parent's.
  - Each claim of the card beside its line in the repository of Contact Sheet, at the commit the builder read.
  - No request for a removed picture, and none of them in the built files.
  - One red run, made locally and never committed: the project's entry put back in one language only, which the search
    above finds.
- **Leaves:** a world for Contact Sheet, which is an entry of its own once its demo of the hybrid search is public
  (K59).
- **Size:** about 45 lines added and about 145 removed. Estimate, from the lines named above: removed, the renderer's
  about 75, the two entries of the data with their imports 48, the stylesheet's 8, and the changed lines; added, the two
  cards about 30, and the changed lines. It merged at 212 lines by the count, 54 added and 158 removed.

### 30. `feat(home): the rest of the new home page, and what the old look leaves behind`

- **Delivers:** parts 2, 3 and 5 to 9 of the finished draft (28 says what that is), in both schemes, on a wide window
  and on a phone, in both languages; and the removal of what the old look left on the home page.
  - **The parts it builds**, and where their words come from. `h`, `P` and the rule that the builder writes no words of
    its own are 28's:

    | Part | Words |
    | ---- | ----- |
    | 2 From 45 to 5 | `h.recordTitle`, `h.fullExperienceTimeline`, `h.impact[0]` |
    | 3 Jobs | `h.impact[1]` to `[3]`; `P.workExperience` (`company`, `position`, `period`); `P.education` (`institution`, `degree`, `period`, `honors`); the project "Building Maintenance and Crack Monitoring System": `name`, `period`, and its `role` up to the dash; its link to `/projects`, `nav.projects`; the part's label `nav.experience` |
    | 5 Loop | `h.shipTitle`, `h.shipSubtitle`, `h.shipSteps`, `h.builtWithAgents`; the names of Neon Arcade and Poke Life v2, each linked to its `liveDemo` where the data has one and to its `github` where it has none, as `HomeShipLoop.tsx:21` does today (coordinator) |
    | 6 Stack | `h.techStackTitle`, `h.techStackSubtitle`, `h.stackLayers.*.label` and `.proof`, but for Data `responsibilities[4]` of Poke Life v2, and for Cloud its `proof` without the first sentence; the technologies of each layer |
    | 7 Certificates | `h.credentialsTitle`, `h.viewAllCredentials`; the first certificate marked `featured` with its `summary`, and the next three, from `apps/portfolio/src/kane/data/certifications.ts`; `education.verify` |
    | 8 Writing | `h.technicalLabTitle`, `h.technicalLabSubtitle`, `h.allPosts`; the first three posts of `useBlogPosts()`: `title`, `excerpt`, `date`, two `tags` |
    | 9 Contact | `h.heroStatus`, `h.heroWhere`, `h.ctaTitle`, `h.ctaBody`, `h.ctaSecondary`; `heroSection.downloadCv`; `P.personalInfo` (`email`, `name`, `github`, `linkedin`); `footer.allRightsReserved`; `nav.about`, `.projects`, `.experience`, `.education`, `.blog`, `.contact` |

    The technologies of each layer are in neither the strings nor the data: they are the list `CLUSTERS` in
    `TechStack.tsx:7-12`, which moves to the new part unchanged. "LinkedIn" and "GitHub" stay fixed text, as in
    `Footer.tsx:20-21`. The year beside the name is the current one, as there. A post's link stays `/blog/<slug>`, as
    today.
  - **Changed strings**, in Vietnamese only, to sentence case. Only the home page reads any of the four:
    - `home.fullExperienceTimeline`: "Xem Toàn Bộ Kinh Nghiệm" becomes "Xem toàn bộ kinh nghiệm";
    - `home.techStackTitle`: "Công Nghệ Sử Dụng" becomes "Công nghệ sử dụng";
    - `home.credentialsTitle`: "Chứng Chỉ" becomes "Chứng chỉ";
    - `home.viewAllCredentials`: "Xem Tất Cả Chứng Chỉ" becomes "Xem tất cả chứng chỉ".

    The education page's own "Chứng Chỉ" (`education.certificationsHeading`) is another key and stays.
  - **The line of jobs.** O24 asked Kane how it is drawn: in equal parts, or to the scale of time. He chose equal parts
    (K51). This entry builds the first of the two ways below, and only that one. The finished draft draws the line to
    scale, and that is not built: the second way stays here as the record of what was asked.
    - In equal parts: one part for each job, of one width, in the order of the draft; the project and the two degrees in
      a row of their own below, not placed against the jobs.
    - To the scale of time: every place is worked out from `period` by `parsePeriod` in
      `apps/portfolio/src/kane/lib/experience.ts`, which that file then exports. It does not refuse a period whose end
      is followed by words, as the degree still under way has: it takes the current month as its end
      (`experience.ts:44-49`). The words are taken off before it is called, and stay on in what is printed. The
      function's own result stays as it is, since the experience and about pages use it.
    - Either way each item prints its `period` as the data has it, and the entry adds no text about time.
  - **The slats of part 2** are drawn from `h.impact[0].value`: as many slats as the first number, and the second
    number's in green. A value that does not read as two numbers with an arrow shows as plain text. The drawing is
    hidden from a screen reader, which reads the value.
  - **The objects of parts 5, 6, 7 and 9 are stills**, not a scene: one plate behind each layer's word and on the first
    certificate, the four plates together in part 9, both in each scheme, and Neon Arcade's and Poke Life v2's objects
    cut out in part 5 (coordinator). They come from 28's tower and 29's worlds, made as 28 makes its stills. No three.js
    is asked for by these parts.
  - **The tower's four labels** (28) now go each to its own layer in part 6.
- **What it replaces.** The home page's old sections go: `HomeImpactStats.tsx`, `HomeShipLoop.tsx`, `TechStack.tsx`,
  `HomeCredentials.tsx`, `BlogSection.tsx`, `HomeCtaBand.tsx`, and `SectionHeading.tsx` and `MagneticButton.tsx`, which
  only they and 28's and 29's removed files used. The home page's root stops loading what was there for them: `Footer`,
  `index.css`, the three old font families, the grain layer, and `MotionConfig` with framer-motion.
  - **What stays:** `Footer.tsx`, `Header.tsx`, `fonts.ts`, `CertificationCard.tsx`, `CountUp.tsx` and
    `ProjectPlaceholder.tsx`, which other pages use, and the other pages' look.
  - **`index.css`** loses the rules only the old home page used: `.section-padding`, `.surface`, `.stage`,
    `.stage-halo`, `.gallery-stage`, `.status-dot` with its keyframes and its reduced-motion rule, and the `--stage-*`,
    `--halo-opacity` and `--gallery-*` colours in both schemes. The builder shows by `grep` that no page left uses each
    one before it goes.
  - **Strings no code reads any more** go from the type and both languages: `home.heroSub`, `.stackHint`,
    `.stackHintStatic`, `.sendRequest`, `.motionTargetStack`, `.recordEyebrow`, `.workEyebrow`, `.credentialsSubtitle`,
    `.ctaEyebrow`, `.ctaPrimary`, the `tech` of each of `.stackLayers`, and `heroSection.awsBadge`, which nothing reads
    on `main` either. Again shown by `grep`.
- **The limits.** All of 28's hold, with the same checks. For these parts:
  - **First load (C13)**, 192,081 bytes gzipped: the budget step, whose list for `index.html` names no `.woff2` file but
    Archivo's. The step prints built file names, and framer-motion and `index.css` show in none of them, on `main`
    either. So the files it lists for `index.html` are searched for two strings: one that only framer-motion holds, and
    one that only `index.css` holds and this entry leaves there, such as `--grid-dot`. Each is first shown present in
    the parent's files, and then absent from the head's. The string for framer-motion must be one that `MotionConfig`'s
    own code holds, and the red run shows a wrong choice ([the confirmation of
    #61](https://github.com/KaneNguyen03/kanenguyen-site/pull/61#pullrequestreview-6547460737), N1). If a build
    cannot stay within it, the builder stops and tells the coordinator.
  - **Pictures:** none of these parts' stills is requested before `load`; each is asked for when it is within a screen
    (check 1), and has its box from the start (check 6).
  - **Motion:** the bead that goes round the loop and any other motion that starts by itself and does not end stop at
    28's Pause button, which now also shows while the bead moves and no scene is live. Off screen the bead stops. The
    slats light up once. With reduced motion nothing moves: the slats are lit and the bead stands still (checks 2 and
    4).
  - **Contrast** at 4.5:1 or more in both schemes, the words over a plate and over the ring included (check 5); **layout
    shift** no worse than the parent's (check 6).
  - **Fonts** from the site (K16, C26), and **its own HTML entry** with no framework script, stylesheet or provider.
- **The draft's shortcuts this entry replaces:**
  - the loop's words are one element for each letter: each word is one label for a screen reader, and its letters are
    hidden from it;
  - the places on the line of jobs and the two year labels on a phone are typed by hand: neither is there, since
    the line is drawn in equal parts (O24, answered: K51);
  - the year beside the name, the links to LinkedIn and GitHub, and the lines of the last question are typed in: the
    data's, and a break the browser balances;
  - "Email me" goes to the contact page: a mail to `P.personalInfo.email`;
  - it uses `subgrid`, which Chrome 111 to 116 do not have, `backdrop-filter` with a mask, and gradients in `oklch`:
    each gets a plain form where it is missing, and the text stays readable without it;
  - what 28 lists for the whole page.
- **What could not be tested, and who tests it:** as in 28. The notes name the three style features above as the first
  to look at in Safari and Firefox. Once a [later deploy](runbook.md#a-later-deploy) has put this entry on the live site,
  Kane looks at the whole page there, on his phone and with a screen reader. Until then it is not verified.
- **Depends on:** 29 and 31. **Runs beside:** 25, 26, 10c, 11 and 27: its paths are outside every glob of theirs ([the
  check](#checking-the-may-touch-globs)). 11's first production deploy does not wait for this entry (K61), which reaches
  the live site by the runbook's [later deploy](runbook.md#a-later-deploy) (coordinator).
- **Waits for Kane:** it cannot merge before O28, his look at pictures of the built parts, with the whole page. O24, how
  the line of jobs is drawn, is answered: in equal parts (K51). A change he asks for is a new commit on the same
  branch, then O28 again for the new head.
- **May touch:** `apps/portfolio/src/kane/homepage/**`, `apps/portfolio/src/kane/pages/HomePage.tsx`,
  `apps/portfolio/src/kane/components/HomeImpactStats.tsx`, `apps/portfolio/src/kane/components/HomeShipLoop.tsx`,
  `apps/portfolio/src/kane/components/TechStack.tsx`, `apps/portfolio/src/kane/components/HomeCredentials.tsx`,
  `apps/portfolio/src/kane/components/BlogSection.tsx`, `apps/portfolio/src/kane/components/HomeCtaBand.tsx`,
  `apps/portfolio/src/kane/components/SectionHeading.tsx`, `apps/portfolio/src/kane/components/MagneticButton.tsx`,
  `apps/portfolio/src/kane/components/stack/**`, `apps/portfolio/src/kane/i18n/**`,
  `apps/portfolio/src/kane/lib/experience.ts`, `apps/portfolio/src/kane/index.css`.
- **Must not change:** every other path, as 28 lists them: `apps/portfolio/src/kane/data/**`,
  `apps/portfolio/src/kane/assets/**`, `apps/portfolio/index.html`, every other page, `apps/portfolio/package.json` and
  `pnpm-lock.yaml` among them. In the strings, no word but the four above, and no key but the ones named. The first
  screen and the projects stay as 28, 29 and 31 left them.
- **Verification:**
  - CI, with the budget step's lines for every page; the size count.
  - The home look's checks (28), on the head against its parent, at each part this entry builds. Check 4 counts the
    bead's running animations (`getAnimations()`) as it counts draws. Check 7's captures are of each part and of the
    whole page, at 1440×900 and 390×844, in both schemes and both languages, the ones O28 shows Kane.
  - The other pages: captures at 1440×900 and 390×844, in both schemes, are the parent's to the pixel, since `index.css`
    lost rules.
  - `ariaSnapshot()` of the whole page in both languages: one `h1`, a heading for each part in order, the four words of
    the loop each read as one word, every link with a name and a new tab announced.
  - Every link of the page answers on the local build, and each link to another host is the data's own. Every in-page
    link lands below the bar.
  - No word of the page is outside the strings, the data, `CLUSTERS` and 28's list of fixed texts: the builder lists the
    page's texts in both languages, each with its key, in the comment.
  - Red runs, made locally and never committed: `MotionConfig` put back in the root, and then `index.css`, so the search
    of the listed files finds each one's string; a still of part 6 loaded at once (check 1); the bead not passed the
    Pause button (check 4); a layer's word in its plate's colour (check 5); the size taken off one of part 5's two
    cut-out objects, which stand in the flow (check 6), which the builder shows going red before relying on check 6; a
    rule another page uses taken out of `index.css`, so that page's capture differs; a loop word without its label, so
    the snapshot reads letters.
- **Leaves:** what today's home page has and the finished draft does not. None is put back without a word from Kane.
  What stands here under the bar and the first screen left `main` with 28, and what stands under Selected Work left it
  with 29. The drawn details of the parts this entry replaces, which its builder found, stand last, and O28 names them
  to Kane in words (coordinator).
  - Everywhere: the numbers 01 to 06 beside the small headings, the parts that rise into view as the page scrolls, and
    the buttons that lean toward the pointer.
  - Bar: links to the home, about, projects, experience, education, blog and contact pages; the new bar goes to the
    parts of this page. The footer reaches all of them but home, which is this page. The logo becomes the name as text.
  - First screen: the line on how he works with agents under the lead (`home.heroSub`); the row of eight technologies
    (`HeroSection.tsx:27`); the link from the third figure to his certificate. "View Projects" goes to the projects on
    this page and no longer to `/projects`, which part 4's own link reaches. Of the stack's card: its heading on screen,
    now only a label for a screen reader; choosing a layer to read its text there; "Send a request"; turning it by hand;
    its hint; and, on a window of 1,100 px or less or while no scene runs, the names of the four layers there.
  - Production record: the small heading "Production record" (`home.recordEyebrow`).
  - Selected Work: the small heading (`home.workEyebrow`), which says nearly what the title says; each project's number,
    01 / 04; "Built with coding agents" on each of three projects, which the draft has once, in the loop; for B-eInvoice
    the text on the report exports, whose place another of its texts takes; the second link to all projects, and the
    second link to the experience page. On a window of 1,100 px or less, also the line under the title
    (`home.selectedWorkSubtitle`).
  - How I work: the small heading, which stays in the bar. The link to Poke Life v2, which the finished draft leaves
    out, comes back in part 5's row, and O28 names it to Kane in words as well as in the pictures (coordinator).
  - Stack: each layer's short `tech` line; Data's own `proof`; the first sentence of Cloud's; how many technologies each
    layer has. Its small heading stays in the bar.
  - Certificates: the line under the title; of the first certificate, its four skills, its type and platform, the short
    name "AWS" and its "Featured" mark. The small heading stays in the bar.
  - Writing: the small heading, which stays in the bar.
  - Contact: the "Get in touch" button to the contact page, which the footer's link reaches.
  - Footer: his email, phone and place as text, which the contact page has; the three small headings; the large "Kane
    Nguyen"; the line on what the site is made with.
  - Drawn details, by part; paths are under `apps/portfolio/src/kane/components/`, at `33054ae5`:
    - every part's head: the thin line above it (`SectionHeading.tsx:25`);
    - links that stay on this site: the small arrow after them, and at the end of each post (`HomeImpactStats.tsx:28`,
      `HomeCredentials.tsx:72`, `BlogSection.tsx:28`, `:56`, `:64`);
    - production record: the frame and ground of the four number cards (`HomeImpactStats.tsx:41`); the line above the
      jobs (`:59`) and, on a window under 1,024 px, those between them (`:61`);
    - How I work: the four icons in circles (`HomeShipLoop.tsx:61-63`); the line that fills with green as the page
      scrolls (`:38-48`); the line above the two links (`:79`);
    - Stack: the coloured square before each layer's name (`TechStack.tsx:33`); the line under each name (`:31`);
    - Certificates: the first one's green frame and its lift when pointed at (`CertificationCard.tsx:22-23`), in whose
      place the draft has a ground of warm colour; the line above its date (`:62`);
    - Writing: the round frame of each tag (`BlogSection.tsx:51`);
    - Contact: the card's frame (`HomeCtaBand.tsx:22`), its dotted grid (`:24`), its green glow (`:25-29`), the ring
      that pulses round its status dot (`:32`), and the envelope on the email button (`:54`);
    - footer: the line above it and the one above its last row (`Footer.tsx:25`, `:89`).
- **Size:** about 850 lines added and about 720 removed. Estimate, as 28's: the seven parts about 430; the stylesheet
  about 350, a third of it for narrower windows; the tests about 50; the calls about 20. Removed: the eight files' 601
  lines, and about 120 of `index.css`, the strings and the root. The body gives the reason ([rules](rules.md#size)). The
  parts go in by two or three commits, each part whole, and the removal is a commit of its own after them.

### 10c. `feat(writer): the AI line, publishing, and the scheduled start`

- **Delivers:**
  - The AI line (K6) in K22's words: "Written by AI from these sources and published after automatic checks, without
    a human review: …" in English, "Bài này do AI viết từ các nguồn sau và được đăng sau khi qua các bước kiểm tra tự
    động, chưa qua người duyệt: …" in Vietnamese; in the post's language, listing the sources it cites, added by
    the checking script
    at the end of the post; the model never writes it. The script adds it before it takes the content's hash, so the
    report covers the line, and 9a and 9b check both again at publish.
  - Publishing through 9a and 9b only when every check passed (K1); a post that fails stays a draft with its report.
    In platform mode, which this site has, only a platform administrator puts a post live or scheduled
    ([#22's files comment](https://github.com/KaneNguyen03/kanenguyen-site/pull/22#issuecomment-7996034583), "What
    later entries will meet"), so the key 10c sends must put a post and its translation live as 9a and 9b say; a
    passing run leaves the post `published`, not a draft or a 403.
  - The script sends one translation call at a time, never two at once
    ([the review of #44](https://github.com/KaneNguyen03/kanenguyen-site/pull/44#pullrequestreview-6519615806), N1).
    Two at once, for one post or for one slug on two posts, can answer 500 `BLOG_WRITER_FAILED`: the route checks the
    slug before it inserts (`apps/portfolio/worker/routes/blog-writer.ts:249-257`), so both calls pass the check, and
    the framework takes the loser's insert error as a conflict only when its message names one
    (`packages/ottablog/src/ottaorm-models/PostTranslation.ts:678-700`). In the review's local run on `ba7b3026` that
    was 3 of 10 rounds for one post and 1 of 5 for one slug, 422 or 409 otherwise, and never a second row.
  - One message to Kane per run, quiet days included, where O9 says.
  - Stopping: the file `STOP` in the state folder of the writer's installed copy. It belongs to the checking script's
    OS user; that user, the coordinator and Kane can create it, the writing agent's user cannot. The script reads it
    at the start of every run and creates it itself after two failed runs in a row ([the writer
    study](writer-study.md), "OPERATIONS, after two failed days"). The schedule itself is switched off in the
    scheduler, by the coordinator or Kane. On the site, 9a's switch stops drafts and publishes whatever the build server
    does, and the script turns it off itself after two failed runs in a row. Rotating the site key is
    `wrangler secret put` of a new key and the same key into the checking script's key file, done by Kane (K46;
    coordinator) for production, never from a worktree.
  - A failed day: the post stays a draft with its report, for Kane to read or delete in the admin. That holds once the
    admin is in Platform scope, where the site's posts are (23): it rests on 23 for the default (C31), and, where 23
    is not yet deployed, on Kane's pick of "Platform" in the organization menu. In his workspace's scope, where a
    build without 23 opens the admin unless the browser holds that pick, it lists none of the site's posts and cannot
    delete one
    ([the first review of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#pullrequestreview-6511098749),
    N1; 23). The writer does not try it again, that day or later (its topic stays blocked), and it does not count
    against the one-post-a-day limit, which counts publishes only (9a).
  - Two facts, named here and not work of this entry (the first review of #39):
    - The public studio state (`GET /api/blog/studio/state`) shows any visitor the writer's row, and, while the switch
      is on, its name, its description and its config, which holds the AI line; while it is off, the row with
      `enabled: false`, its plugin id in place of its name, and no description or config
      (`packages/ottablog/src/router/handlers.ts:927-936`, `:1026`; N4).
    - An edit by Kane between the publish's check and its batch (N6): on `main` at `0483b550`, since 9b, the batch
      goes ahead only while the post, its translations, its tags and its report read as they did at the check
      (`apps/portfolio/worker/routes/blog-writer.ts:44-52`, `:63-71`), and refuses it otherwise with 409:
      `NOT_A_DRAFT` where the edit left the post no longer a draft, as a publish or a delete in the admin does (`:429`),
      and `CHANGED` for any other change (`:430`).
      [The review of #44](https://github.com/KaneNguyen03/kanenguyen-site/pull/44#pullrequestreview-6519615806) timed
      nineteen kinds of edit into that gap in its local run on `ba7b3026`, and each was refused with nothing live (item 3). Columns
      only the admin writes, footnotes, categories, series and `meta`, are outside it; none of Kane's pages shows them
      (the same review, the author's choice 4). Kane can edit a writer post that is still a draft, in Platform scope
      (23).
  - The scheduled start: the scheduler starts the writing agent on the build server (K2) from an installed copy of a
    merged commit, never a worktree, as its own OS user, with the site key readable only by the checking script's user
    ([the writer study](writer-study.md)'s two-user split). Creating those users is a root action on the build server: Kane's, asked
    first. The scheduler entry is created switched off; 27 switches it on, once the site is live.
  - **What the reviews of 10a leave to this entry** ([#46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46)).
    No review gives these to 10c by name: the first review's N13 reports that #46's author gave the re-fetch to 10c,
    and the fourth confirmation calls a throwaway key for dry runs operational, for 10c and 11. Which entry delivers
    each, and how, is the coordinator's reading of the reviews (coordinator):
    - **The gate's own re-fetch** ([the writer study](writer-study.md), "PIPELINE 8 of 12, freeze and re-fetch";
      [the first review of #46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46#pullrequestreview-6521397434),
      N13): the checking script freezes the candidate with its sha256, then itself fetches every address the candidate
      cites and the primary source's feed, and only the documents it fetched count as fetched in this run. No entry
      built it before this one. On `main` the check stage reads `manifest.json` and `robots.json` from the same work
      folder as the other stages (`site/writer/dry-run.mjs:91-92`), so C02's "fetched in this run" rests on that
      folder's `manifest.json`, and a record left in its `robots.json` can decide C01 for a host that no stage of the
      run read; C02 then refuses that link, unless the folder's `manifest.json` is forged too
      ([the first confirmation of #46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46#pullrequestreview-6521720902),
      N-a).
    - **C03, on the gate's own fetch** (coordinator, 28 December 2026): 10c builds C03 as
      [the writer study](writer-study.md) defines it ("CHECK C03, freshness"): the primary source's feed, as the gate's
      re-fetch brings it, has an item whose link is the candidate's `primary_source_url`, published or updated at most
      48 hours before the run starts, and first seen at most 48 hours ago. Why: the re-fetch already brings that feed,
      and the study's rule is that code, not the model, decides what is new ("PIPELINE 3 of 12"). Without C03 at the
      gate, a candidate can name as its primary source an allow-listed page that is not among the items discovery
      found, and nothing holds it to the 48-hour window: on `main` the checks are given the manifest and the robots
      records, read only the stored copies the manifest names, and read no feed and no list of discovery's items
      (`site/writer/dry-run.mjs:92`; `site/writer/lib/checks.mjs:162`, `:273`), and the fetch stage fetches any
      allow-listed address it is given (`site/writer/dry-run.mjs:66`). Besides the feed, the study's C03 reads
      `state/seen.jsonl`. 10a keeps a `seen.jsonl` of another kind, in the work folder and not in the gate's state: one
      line each time the check stage passes a candidate's C00, with the run's date and its primary source's address and
      area, written by the check stage (`site/writer/dry-run.mjs:105-108`) and read by discovery, for a run of another
      date, to skip an address already used and to rotate areas (`:37-38`, `:54`). It records no time at which a feed's
      item was first seen. 10c adds that record, in the gate's own state, for C03's "first seen" rule. On `main`,
      `site/writer/lib/checks.mjs:312` and [`site/docs/writer.md`](writer.md) ("The checks") say that no entry builds
      C03; 10c changes both.
    - **What it checked is what it sends** (the first review of #46, N16): 10a's draft stage reads `candidate.json`
      again after `check` (`site/writer/dry-run.mjs:117`). 10c's gate sends exactly what it checked.
    - **The environment the writer runs in** (the first confirmation of #46, N-d): `NODE_OPTIONS` can carry
      `--import`, the test stub's or any module's, so whoever sets the run's environment sets its transport. 10c's
      scheduled start sets the environment the writer runs in.
    - **Two limits of 10a that the scheduled start meets** (the first review of #46, N2 and N15;
      [`site/docs/writer.md`](writer.md), "Limits"): the 20-second cap is per request, not per address, so five
      redirects, each answered after 15 s, took one call 75 s in that review's local run on `cce433ea`; and the draft
      stage sends the key to `127.0.0.1` on whatever port it is given, since it cannot tell a Worker from another local
      listener. 10c's scheduled start answers both: how long a run may take, and where the key may go.
    - **A throwaway key for the dry runs: not decided** (coordinator). The fourth confirmation of #46 (item 6) calls it
      CodeRabbit's remedy for the second of those two limits. Whether dry runs use one is settled when this entry is
      briefed, and creating any key is Kane's own act.
  - **The sources' licences, before the first post is published** (coordinator): the coordinator reads each enabled
    source's licence against the use 10b and this entry make of it, and tells Kane what he found. #46's author named it
    as what "only a person can check"
    ([the verification of #46](https://github.com/KaneNguyen03/kanenguyen-site/pull/46#issuecomment-8120151708),
    "Not verified"), when six sources were enabled; 24 enabled seven more (24, "As merged").
  - **What the reviews of 10b and 24 leave to this entry**
    ([#48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48), [#51](https://github.com/KaneNguyen03/kanenguyen-site/pull/51)). Each is its review's finding, in its words. The
    first review of #48 gives N5 to 10c's environment item; which entry takes each of the others, and that 10c closes
    each or says why it stays a limit, is the coordinator's reading of the reviews (coordinator):
    - **What answered C06b**
      ([the first review of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6525764802),
      N5): "A report does not say what answered C06b. Under the stand-in, `report.json` and `checker-calls.jsonl` look
      exactly like a real run". Whoever sets the run's environment can choose the answerer: `NODE_OPTIONS=--import`,
      or a hosts entry with `NODE_EXTRA_CA_CERTS`. The review calls it "a limit for 10c's environment item", the item
      above on the environment the writer runs in.
    - **The request's size** (the same review, N13): "Spending per run is bounded, but the request size is not." C06b
      "sends every cited stored document whole, and it is asked even when C02 has already refused the candidate", so
      the cost of a call "is bounded only by the model's context window"; a check stage makes at most 4 calls, and its
      worst wall time is "about 24 min".
    - **An earlier candidate without its fields**
      ([the second review of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6528437671),
      N-d): "An earlier candidate that parses but lacks fields (`{}`) makes C07 throw", and the check stage writes no
      report; "It fails safe." Its remedy: "return `problem` for a candidate without `blocks`, `title` and
      `primary_source_url`".
    - **A stale report**
      ([the third review of #48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48#pullrequestreview-6529310062),
      N-3): "when C07 throws, the check stage writes no report, but an earlier run's `report.json` for the same date
      stays, and the draft stage can read it. In 10b `passed` is always false."
    - **A broken `wait.json`**
      ([the first review of #51](https://github.com/KaneNguyen03/kanenguyen-site/pull/51#pullrequestreview-6534461705),
      N3): "When the file is not JSON or is cut short, every stage of every date, `check` and `draft` included, stops
      with `SyntaxError` before its own error handler runs." On `main` the file is parsed as the script starts, outside
      the stages' error handling (`site/writer/dry-run.mjs:35`, `:173-178`), and no run gets past it until a person
      removes the file ([`site/docs/writer.md`](writer.md), "Limits").
- **Depends on:** 24, which comes after 10b, so that the gate, which fetches again every address a post cites, is built
  with 24's seven GitHub sources in the list (coordinator); 25, so that nothing can be published under thresholds Kane
  has not set (coordinator); and 23, which makes Platform scope the admin's default,
  where its "for Kane to read or delete in the admin" holds. **Runs beside:** 13, 19, 20, 21, 26, 11, 28, 29 and 30.
- **Waits for Kane:** cannot merge before O9 (the message's channel). O20 is answered: the fetcher's `User-Agent` is a
  name with the site's address (K37), which 24 sets (coordinator; C34). O1 is answered: the agent's name is
  `Kane's AI Writer` (K31, K32). O2 is answered: the draft (K22).
- **May touch:** `site/writer/**`, `site/docs/writer.md`.
- **Must not change:** `apps/**`, `packages/**`.
- **Verification:** CI, with the unit tests run by the step 10a adds. Live, against a local Worker: a passing run publishes one post with the AI line
  in both languages and its sources; a failing run leaves a draft and its report; a second run the same day is
  refused; the stop file stops the next run. This entry's brief asks, as 25's does, that a verification comment write
  `<slug>` for each of a candidate's slugs (coordinator; 25, "Verification", which names the reviews).
- **Size:** about 400 (estimate).

### 11. `docs(ops): deploy and cutover runbook`

- **Delivers:** `site/docs/runbook.md`, and its line in the [index](README.md), for a site with no writer (K44; what
  needs the writer is 27's): the resources (D1, KV, the rate-limiter ids, the Worker), the secrets and build variables,
  the writer's key left out, first setup through 4's SQL, the five posts' import, the deploy command, the custom
  domain, which the deploy of the runbook's step 8.7 binds with `--domain`, moving `kanenguyen.com`'s name servers to Cloudflare (only Kane can, at the
  registrar), keeping the old hosting for 14 days after the new site serves and then turning it off (K47; after
  a rollback, the 14 days count again from when the new site serves again (coordinator)), and rollback
  for each step (the previous Worker version; the old name servers while the old hosting still exists). Its first
  production deploy of a build that holds the project pictures, and so everything after it, has a precondition: 13 is
  merged on `main` (K18). A deploy is public at once, at the Worker's
  `workers.dev` address, which `apps/portfolio/wrangler.jsonc` does not turn off. The first production
  deploy has four more preconditions (coordinator): 28 and 29, of the home page's new look (K43), are merged on `main`,
  as they are; 31, the list of projects, is merged on `main`; the tower's fault that 28 names under "As merged" is
  closed on `main`; and the CV's new file is in `apps/portfolio/src/kane/assets/`, since the one there still names the
  project that 31 removes. It does not wait for 30: Kane chose to go live before the rest of the new home page is built
  in (K61), and 30 reaches the live site by the runbook's [later deploy](runbook.md#a-later-deploy) (coordinator). Until
  then a visitor sees the new bar, first screen and projects; the production record between the first screen and the
  projects, and everything below the projects, stay in the old type and colours. This entry's
  pull request does not wait for them: it may touch no file of the home page. The runbook follows 5's outcome. If the
  upstream base is more than a month old, an update (12) lands first.
  Kane runs the production deploy and the cutover himself (K46), so the runbook is written for him to follow one step at
  a time, and each step says what he types, what he must see, what to do when he sees something else, and whether he can
  stop there without harm (coordinator).
  The runbook also says:
  - Leave `AUTH_DISABLE_CREDENTIALS` and `AUTH_REQUIRE_EMAIL_VERIFIED` unset. Since the first update, a value in the
    environment overrides the file, `false` included
    ([#22's files comment](https://github.com/KaneNguyen03/kanenguyen-site/pull/22#issuecomment-7996034583), "What
    later entries will meet"); `true`, `yes` and `on`, in any case, lock the one account out of
    password sign-in; and requiring a verified email locks out an owner whose email is not verified
    ([#22's review](https://github.com/KaneNguyen03/kanenguyen-site/pull/22#pullrequestreview-6482628068), item 5,
    the table of the two settings).
  - A deploy on a preview host, such as the `workers.dev` address, names `https://kanenguyen.com` as the canonical of
    every blog page, as every static page already does. That is intended
    ([#20's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/20#pullrequestreview-6480677390), N7).
  - So do 8d's sitemap, feeds and `robots.txt`: on a preview host, before the domain moves, they name
    `https://kanenguyen.com`, as every canonical does, while that name still serves the old site
    ([#32's review](https://github.com/KaneNguyen03/kanenguyen-site/pull/32#pullrequestreview-6502583932), N5).
  - 8d's sitemap reads every published post on each request. The Worker's own cache, the Cache API, which works on the
    custom domain only and not on the `workers.dev` address, is the place to bound that
    ([#32's review](https://github.com/KaneNguyen03/kanenguyen-site/pull/32#pullrequestreview-6502583932), S1). It is
    a named limit: no entry may yet change the Worker for it, and this one may not touch `apps/portfolio/worker/**`
    ([#33's review](https://github.com/KaneNguyen03/kanenguyen-site/pull/33#pullrequestreview-6503532653), N8).
  - The dependency audit (`pnpm audit --prod`): 143 advisories in the workspace, 13 low, 72 moderate, 52 high and 6
    critical, the same before and after the first update, and the same in the coordinator's audit of 29 December 2026, at
    `e16d5d45`, which found the same six critical ones. The six critical are not in what the site ships: four, in
    `next`, are in an upstream app the site does not build (`apps/otta-landing`); two, in `seroval`, are tree-shaken
    out of the Worker and the pages
    ([#22's review](https://github.com/KaneNguyen03/kanenguyen-site/pull/22#pullrequestreview-6482628068), item 8).
    Sorting the 52 high, each into what the site ships or not, is a precondition of the first production deploy, beside
    13's merge: both are the coordinator's, of 23 December 2026. It is met: that audit sorted them, and these are its
    figures. 23 are in what the site does not build, 2 are used at build time only, 21 come in with packages the site
    uses, and the bundlers left their vulnerable code out of what it ships, and 6 are in what it ships. It took the lists of what ships from the bundlers'
    own output of one build, with nothing deployed. The six, with the installed version and the first patched one:
    - `dompurify` 3.4.0: GHSA-hrxw-jjj6-2g2j, patched in 3.5.0;
    - `nodemailer` 7.0.12: GHSA-r7g4-qg5f-qqm2, patched in 8.0.8; GHSA-p6gq-j5cr-w38f, in 9.0.1; GHSA-2x7j-588g-ccc2, in
      9.1.0; GHSA-v53p-9fqp-m79j, in 10.0.6;
    - `zod` 3.25.76: GHSA-mrhx-c7xc-m3w5, patched in 4.6.6.

    By that audit, none of the six can be reached with the configuration in the repository, and two of `nodemailer`'s,
    GHSA-2x7j-588g-ccc2 and GHSA-v53p-9fqp-m79j, can be reached by a visitor who is not signed in once SMTP carries the
    sign-in mail (the line on SMTP below). It did not sort the moderate and the low ones, and it holds for the lockfile and the
    code at `e16d5d45`, not for a later change to either. Before the first production deploy, `pnpm audit --prod`
    is run again at the head that is deployed, its counts are set beside these, and a high or critical advisory that is
    new is sorted before the deploy (coordinator). The coordinator's run of 1 January 2027, at `f7414249`, gave 147, 13
    low, 72 moderate, 56 high and 6 critical, with nothing gone or changed, and its four new high ones, which the
    runbook's step 1.5 names, are all in `ws` 8.13.0, of which the site ships one stub that only throws, by the build of
    29 December 2026, since no build was made for this run.
  - Set no secret for mail, bind no mail provider, and leave `EMAIL_PROVIDER` unset (coordinator; C35). The secrets that
    [first setup](database.md#first-setup) names are `AUTH_SECRET`, `AUTH_URL` and `BOOTSTRAP_OWNER_SECRET`, and no
    entry gives the site a mail provider. So no sign-in link and no reset mail goes out: the sign-in link route answers
    500 `MAGIC_LINK_UNAVAILABLE` (`packages/auth/src/backend-handler.ts:575-582`), and a request for a password reset
    answers 500 `CONFIG_ERROR` (`apps/portfolio/worker/routes/auth.ts:297-305`).
  - How Kane gets back in if he forgets his password, since no mail can reach him (coordinator).
  - In any case, while `nodemailer` is below 10.0.6, leave `EMAIL_SERVER` unset and do not name SMTP, `nodemailer`, in
    `EMAIL_PROVIDER`. The Worker picks the provider of its sign-in mail from its environment
    (`packages/email/src/streams.ts:102-115`, `:163-206`): first the dev trap, which delivers nothing, when
    `DEV_EMAIL_TRAP_ENABLED` is on and KV is bound; then the one `EMAIL_PROVIDER` names, if it is configured; else the
    first configured of Cloudflare's `OBCF_EMAIL` binding, which `apps/portfolio/wrangler.jsonc` holds commented out
    (`:126-130`, `:270-274`), SES (`AWS_ACCESS_KEY_ID` and `AWS_SECRET_ACCESS_KEY`), Resend (`EMAIL_RESEND_API_KEY`) and
    SMTP (`EMAIL_SERVER`), the last. Once one is picked, `POST /api/auth/signin/email` takes any text that is not empty
    as an address, checks neither its form nor its length, looks up no account, and hands it to the mailer
    (`packages/auth/src/backend-handler.ts:556-614`). Before that stand a limit of 10 a minute for one IP address, the
    bot check, which runs only when its keys are set, a minute's pause for an address just mailed, and a CSRF token
    (`apps/portfolio/worker/routes/auth.ts:978-1016`; `packages/auth/src/backend-handler.ts:567`).
  - `apps/portfolio/ottabase/packages/core.ts:138-142` describes a rate-limiter binding for API keys,
    `OBCF_RATE_LIMITER_API_KEYS`, as "Required in production". It is for a package this site does not install, and is
    not needed ([#22's review](https://github.com/KaneNguyen03/kanenguyen-site/pull/22#pullrequestreview-6482628068),
    N4).
  - Create no password-protected post (C27).
  - The posts' import, 8c's `apps/portfolio/db/generated/posts.sql`, runs once, into a fresh database: a second import
    fails, exits 1, and leaves the rows and the settings as they were
    ([#28's first review](https://github.com/KaneNguyen03/kanenguyen-site/pull/28#pullrequestreview-6499230278), N6).
  - A rollback of the Worker to a build before 8c, once the posts are imported, leaves the three posts with a diagram
    holding image blocks the old renderer skips, so each loses both its diagram and its text alternative: the runbook
    pairs the database's rollback with the deploy's
    ([#28's re-review](https://github.com/KaneNguyen03/kanenguyen-site/pull/28#pullrequestreview-6499989340), N15).
  - A tag renamed in the admin loses its place in a post's own order and falls to the end, on Kane's five posts too: a
    post's recorded order holds the tags' names (`apps/portfolio/src/kane/pages/BlogPostPage.tsx:29-33`). In the
    review's local run, `nodejs` renamed to `node` turned `#aws #nodejs #architecture` into `#aws #architecture #node`.
    "For Kane to know before he renames a tag in the admin."
    ([The review of #36](https://github.com/KaneNguyen03/kanenguyen-site/pull/36#pullrequestreview-6509122764), N3.)
  - A brand kit or a blog theme made in production adds nothing to a post's page, whatever its slug, nor to `/vi/blog`:
    the Worker returns those pages (`apps/portfolio/cloudflare-worker.ts:138`) before its injectors run (`:148-160`).
    Nor to `/blog`, which the static assets serve before the Worker runs (8b). This is read in the code, not run;
    [the first review of #35](https://github.com/KaneNguyen03/kanenguyen-site/pull/35#pullrequestreview-6507902869)
    left what they would add to a post as not verified.
  - A post taken down can stay for up to an hour in a copy of a feed or of the sitemap that a reader or a crawler
    already holds, since the three files are sent with `Cache-Control: public, max-age=3600`
    (`apps/portfolio/worker/lib/kane-feeds.ts:174`; [#32](https://github.com/KaneNguyen03/kanenguyen-site/pull/32)'s body, "Tradeoffs").
  - The admin's scope (23): the organization menu, in the header above the admin, offers "Platform" to Kane, a
    platform admin. Platform is the scope of the site's posts, his five and the writer's, which have no organization;
    in his workspace's scope the admin lists none of them. Under 23 (C31) the admin opens in Platform scope unless the
    browser holds another pick.
  - In the admin, posts are created and imported in Platform scope. A post created or imported in the workspace's
    scope gets the workspace's organization: it is public, but it is not among the site's posts in the admin's
    Platform list, and its translation is left out of the Vietnamese list (23).
  - A browser that was signed in to the site before 23 was deployed, and in which the app has not cleared his session
    since, keeps the scope it held then: where that is the workspace's, Kane picks Platform there once. The app clears
    it at sign-out, on a 401 that ends the session, and after a password change (23).
  - Opening an organization's settings or members page switches the admin to that organization; pick Platform again
    after it (23; [the review of #41](https://github.com/KaneNguyen03/kanenguyen-site/pull/41#pullrequestreview-6512293806),
    N6). "After visiting an organization's settings or members page, check that the header reads Platform before you
    create or edit posts." Creating an organization switches it too. Both rest on 23's facts on those pages, and on
    [the review of #43](https://github.com/KaneNguyen03/kanenguyen-site/pull/43#pullrequestreview-6514107438) (N3),
    whose local run at `5afdda70` found the blog list in the workspace's scope after either page, also after a reload,
    and after creating an organization, until one pick of Platform.
  - "If the admin will not stay in your workspace, the browser is blocking site storage. Use one that allows it.
    Platform, where the site's posts are, needs no stored choice." (the review of #43, N1.) It rests on the code: the
    scope is stored through a helper that drops a failed write (`packages/ui/components/ui/hooks.ts:170-179`), a
    browser that cannot store it reads none (`apps/portfolio/src/lib/auth.ts:30-32`), and a platform admin with none
    starts in Platform scope (`:97`). In that review's local run at `5afdda70`, with the storage write made to throw, a pick of the
    workspace was back to Platform within 6 seconds, and after a reload.
  - "After changing the scope in one tab, reload the other admin tabs." (the review of #43, N4.) It rests on the
    code: the organization menu's label follows the stored scope across tabs (`packages/ui/components/ui/hooks.ts:200`),
    but the API calls send the scope the tab holds in memory (`apps/portfolio/src/lib/api.ts:58-63`), which the
    session root sets again when the session changes (`apps/portfolio/src/lib/auth.ts:124-149`), and across tabs it
    listens only for the session's own key (`:162-163`). In that review's local run at `5afdda70` another tab showed the new label
    and still sent its old `X-Org-Id` until it reloaded.
- **As merged ([#60](https://github.com/KaneNguyen03/kanenguyen-site/pull/60)):** as `79adc162`, from the head `2e4d1494`, which
  [the third review of #60](https://github.com/KaneNguyen03/kanenguyen-site/pull/60#pullrequestreview-6550050126)
  passed. It changed `site/docs/runbook.md` and `site/docs/README.md`, and nothing else.
  - **No tracked configuration binds the custom domain**, and `apps/portfolio/wrangler.jsonc` did not change. This entry's first
    text put the domain in that file. The runbook gives it with `--domain` on the command of step 8.7
    ([the runbook](runbook.md#87-switch-cloudflare-only)), because a domain in the file would attach on the first
    deploy, and a test pins the file's keys (`apps/portfolio/src/__tests__/wrangler-bindings.test.ts:39-46`;
    [the first review of #60](https://github.com/KaneNguyen03/kanenguyen-site/pull/60#pullrequestreview-6547315355), item 8).
  - A named limit: the runbook's words on Windows line ends in step 1.6 hold, and no build was made with such a file
    (the third review of #60, N15).
- **Depends on:** 5's result. It no longer waits for the writer's entries, 25 and 10c (K44). **Runs beside:** 13, which
  must be merged before the first production deploy; 19, 20, 21, 25, 10c and 26; 28, 29 and 31, which must be merged
  before it too; and 30, for which it does not wait (K61).
- **Waits for Kane:** nothing. O5 (who deploys) is answered: Kane (K46). O7 (when the old hosting goes) is answered: after 14
  days (K47). O15 (upstream's `e3ffde69`) is answered: it is left out (K48). O6 is answered: the Free plan (K15).
- **May touch:** `site/docs/runbook.md`, `site/docs/README.md`, `apps/portfolio/wrangler.jsonc`.
- **Must not change:** every other path.
- **Verification:** the reviewer follows the runbook on a fresh local database with local flags in place of
  `--remote`, through first setup, the posts' import and the first sign-in; every secret it names is read by the code
  (`grep`); every forward step has its rollback; the first production deploy names 13's merge, the sorted audit,
  the merges of 28 and 29, of the home page's new look, the merge of 31, the tower's fault of 28 closed, and the CV's
  new file, as its preconditions.
  The real run is done by Kane (K46), after merge. The runbook lists the live checks that run makes on the
  deployed site, each recorded with its result:
  - A media file uploaded in the admin: which organization it lands in, and whether the public site shows it. By the
    code, an upload takes the session's organization in either scope and never reads `X-Org-Id`
    (`apps/portfolio/worker/routes/files.ts:53-71`). The review of #43 could not run it on its local build: the
    upload answered 503 `STORAGE_UNAVAILABLE` in both scopes (N5). The reason is in the code, not only in the local
    build: the files service stores an upload in an R2 bucket (`apps/portfolio/ottabase/files.ts:52`), answers 503
    when the bucket is missing (`packages/ottaupload/src/server/files.ts:436-440`), and `apps/portfolio/wrangler.jsonc`
    binds none (C6). So on the deployed site the check is expected to answer 503 too; it records what it answers.
  - More live checks, each named by a review, or by a pull request's author, as not verified. Each says what to look at
    and what a pass is; none is a new gate on the cutover (coordinator). They stand in two runs (coordinator). The first,
    here, can be made on a site with no writer; the second, which needs the writer, is 27's:
    - `/sitemap.xml`, `/rss.xml` and `/vi/rss.xml` as deployed, at the `workers.dev` address and at
      `https://kanenguyen.com` once it points at the new site. A pass: each answers 200 with its content type and
      `Cache-Control: public, max-age=3600` (`apps/portfolio/worker/lib/kane-feeds.ts:162-176`) and lists the posts,
      and Cloudflare's dashboard shows no request for them ended for its CPU time; the CPU time it shows is recorded.
      Neither was seen on Cloudflare ([the first review of #32](https://github.com/KaneNguyen03/kanenguyen-site/pull/32#pullrequestreview-6502583932),
      "Not verified"; so [the re-review](https://github.com/KaneNguyen03/kanenguyen-site/pull/32#pullrequestreview-6503573006) and
      [the confirmation](https://github.com/KaneNguyen03/kanenguyen-site/pull/32#pullrequestreview-6503863062)).
    - What a search engine reports of the sitemap, the pages' tags and `noindex`. A pass: it reads the sitemap with no
      error, takes a blog post as one it may index, takes `/login` as `noindex`, and reports `/admin` as an
      address `robots.txt` keeps it from reading (`apps/portfolio/public/robots.txt:4`). No entry opens an account with
      a search engine, so the check is made only if Kane has one (coordinator). (The first review of #32, "Not
      verified"; [the first review of #35](https://github.com/KaneNguyen03/kanenguyen-site/pull/35#pullrequestreview-6507902869)
      and [its re-review](https://github.com/KaneNguyen03/kanenguyen-site/pull/35#pullrequestreview-6508787850), "Could not verify".)
    - A feed reader given the address of a page, not of a feed: `/blog`, `/vi/blog`, and a post in each language. A
      pass: from each it finds the feed of that page's language, by the link in the first HTML (22a). (The first review
      of #35, "Could not verify".)
    - `//`, `//about`, `/%2F` and `/about%2F` on Cloudflare, asked for as a browser does. A pass: each answers a
      redirect, as the asset layer of `wrangler dev` answered 307 before the Worker ran, and none answers the
      framework's shell. If `//` reached the Worker, "the Worker's own code would give it the shell"
      (`apps/portfolio/cloudflare-worker.ts:28-33`, `:139-142`; the first review of #35, N5 and "Could not verify").
    - A blog post in Safari, in Firefox, on a real phone, with a screen reader and in forced colours. A pass: the whole
      post shows and can be read, its diagram included, and the screen reader says the diagram's text alternative. The
      reviews ran headless Chromium only
      ([the review of #36](https://github.com/KaneNguyen03/kanenguyen-site/pull/36#pullrequestreview-6509122764),
      [the review of #42](https://github.com/KaneNguyen03/kanenguyen-site/pull/42#pullrequestreview-6513081106) and
      [the review of #55](https://github.com/KaneNguyen03/kanenguyen-site/pull/55#pullrequestreview-6543768254), "Not verified").
    - The five posts as deployed, in both languages and both themes, with their wide drawings, on a screen of a high
      pixel density too. A pass: each post with a diagram shows the wide drawing from 1024 px and the narrow one below
      it (19), whole, from Cloudflare. (The reviews of #36 and #55, "Not verified"; the second tried one post only at a
      pixel density of 2.)
    - The admin on Kane's own browser. A pass: it opens in Platform scope and lists the site's posts (23), and he sees
      nothing wrong on its screens, which the review read from the DOM and did not look at
      ([the review of #43](https://github.com/KaneNguyen03/kanenguyen-site/pull/43#pullrequestreview-6514107438), "What I could not
      verify").
    - The writer's routes before their key is set on the Worker, with the real rate limiter. A pass: a call answers 503
      `WRITER_NOT_CONFIGURED`, and calls repeated from one address within a minute come to answer 429: the binding allows
      10 a minute, and it is asked before the key is read (`apps/portfolio/worker/routes/blog-writer.ts:127-135`). A 500
      with the code `CONFIG_ERROR` is the limiter's own: the binding is missing or gave no verdict, and no KV is bound to
      stand in for it (`apps/portfolio/worker/lib/rate-limiting.ts:89-125`, `:25-27`, `:222-223`). A key counts as none
      unless it is 32 or more printable ASCII characters, `!` to `~`, so with no space
      (`apps/portfolio/worker/lib/blog-writer.ts:9-13`;
      [the confirmation of #57](https://github.com/KaneNguyen03/kanenguyen-site/pull/57#pullrequestreview-6545131904), N-a).
      ([The author's verification of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#issuecomment-8076755364),
      "Not verified", for the limiter.)
    - Kane's own checks on his own devices, "once the site is live (11)": entries 6a, 14, 15a and 15b say what each is,
      and the runbook points to them there. 28 and 29 have replaced what 14, 15a and 15b built, so it now points to
      6a, 28 and 29, and asks for the check again after the deploy that brings 30 (coordinator).
- **Size:** a document. No line of configuration ("As merged", above).

### 27. `docs(ops): the runbook's second part, the writer on the live site`

- **Delivers:** a second part of `site/docs/runbook.md`, for the site 11 has put live (K44): the agent's author record
  (`apps/portfolio/db/agent-author.sql` from 9a, K29), the writer's report table
  (`apps/portfolio/db/migrations/0001-writer-check-reports.sql` from 9b, after `init.sql`), setting the writer's key on
  the Worker, switching the writer's schedule on, and rollback for each step.
  The two SQL files stand here and not in 11 (coordinator), since the deployed Worker needs neither while no writer runs:
  - The writer's routes are the only ones that need the author's record and the writer's switch, which `agent-author.sql`
    creates (`apps/portfolio/worker/routes/blog-writer.ts:137-145`, `:441-445`), and the only ones that read or write the
    report table (`:51`, `:59`, `:93-100`). Until the key is set, each refuses a call before it reads the database
    (`:127-135`).
  - The feeds read the agent's record only when a post they list is the agent's
    (`apps/portfolio/worker/lib/kane-feeds.ts:104`).
  - Without the author file, the public studio state shows no row of the writer's (10c, "Two facts") on a site that has
    no writer.
  Both are applied before the key is used. With the key set and no author record or switch, the routes that make, change
  or publish a draft, or store its report, answer 503 `WRITER_NOT_CONFIGURED`
  (`apps/portfolio/worker/routes/blog-writer.ts:142`); with the switch off, as the file leaves it, they answer 403
  `WRITER_DISABLED` (`:143`), so Kane turns it on in the admin (9a) before the first scheduled run.
  Kane runs this part too (K46), so it is written as 11 says: one step at a time, for him (coordinator).
  This part of the runbook also says:
  - It applies 9a's `apps/portfolio/db/agent-author.sql` once Kane's own account exists, since the file creates
    nothing in a database with no user (`apps/portfolio/db/agent-author.sql:3`), and leaves the writer's switch off,
    as the file creates it (`:6`, `enabled` 0).
  - It changes the agent's name with one `UPDATE` of the record's name: `users.name` of the record whose `id` is
    `ai-writer` (`apps/portfolio/db/agent-author.sql:1-2`).
  - It takes a writer post down by deleting or archiving it, never by setting it back to a draft. The day counts
    writer posts live now (`apps/portfolio/worker/routes/blog-writer.ts:70` on `main` at `0483b550`), so a post set
    back to a draft no longer counts: another writer post can go live that day, and the key can publish this one
    again, that day or a later one (`:68`)
    ([the first review of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#pullrequestreview-6511098749),
    N9). What 11 says of a copy of a feed or of the sitemap holds for it too.
  - It applies 9b's `apps/portfolio/db/migrations/0001-writer-check-reports.sql` after `init.sql`. Without it the
    key's report routes and its publish answer a bare 500 `BLOG_WRITER_FAILED` and publish nothing, while creating,
    translating and tagging a draft still work: only the two report routes and the publish read or write the table
    (`apps/portfolio/worker/routes/blog-writer.ts:51`, `:59`, `:93-100`), and an error there answers 500
    (`:174-180`). [The review of #44](https://github.com/KaneNguyen03/kanenguyen-site/pull/44#pullrequestreview-6519615806)
    found this on a local database set up without it, on `ba7b3026` (N2).
  - Watch the database's size, and delete stale writer drafts (the review of #44, N4). By that review's count, C29's ten
    drafts a day, each keeping a post of up to the framework's 512 KB (with a chunked body), a translation and a report
    of up to 256 KiB, with nothing removing old drafts, come to up to about 8 MB a day with `Content-Length` bodies and about
    13 MB chunked: the Free plan's 500 MB a database in roughly six weeks, instead of the 145 MB an hour one address
    could write before C29's cap. A deleted draft leaves its kept report: nothing in the site's code deletes from that
    table, whose only writer is the report route (`apps/portfolio/worker/routes/blog-writer.ts:93-96`), and the table
    declares no foreign key to posts, so deleting a post leaves its row
    (`apps/portfolio/db/migrations/0001-writer-check-reports.sql`).
- **Depends on:** 10c, which builds the scheduled start, and 11, whose file this entry adds to and whose cutover comes
  first (K44). **Runs beside:** 13, 19, 20, 21, 26, 28, 29 and 30: its one path is outside every glob of theirs
  ([the check](#checking-the-may-touch-globs)).
- **Waits for Kane:** cannot merge before O21 (a test post on the deployed site).
- **May touch:** `site/docs/runbook.md`.
- **Must not change:** every other path.
- **Verification:** the reviewer follows this part on a fresh local database with local flags in place of `--remote`,
  after 11's first setup; every secret it names is read by the code (`grep`); every forward step has its rollback.
  The real run is done by Kane (K46; coordinator), after merge and after 11's own run. This part lists the live checks
  that run makes on the deployed site, each recorded with its result:
  - The largest writer post the routes take, published on the real D1: run only if Kane's answer to O21 says so, and
    in the way his answer says. Until then it is a named limit: the review of #44 measured a fingerprint of 1,566,486
    bytes on a local D1 at `ba7b3026` only, for a post and a translation each sent at 256 KiB with apostrophes (9b; N6), and no run
    has bound a value of that size on the real D1. What the check would do: a post sent without `Content-Length`, its
    content near the framework's 512 KB of UTF-8, half three-byte letters such as ế and half apostrophes, and its
    Vietnamese translation at the routes' 256 KiB of apostrophes (`apps/portfolio/worker/routes/blog-writer.ts:36`,
    `:148-152`; `packages/ottablog/src/types.ts:417-418`), are published, both go live, and the post is then taken down
    as above.
  - The writer's first publishes on two UTC days in a row, recorded when they happen after the schedule is switched
    on: the second is not refused by the day's limit.
    No run of the review of #44 crossed a real UTC midnight; it set the day's boundary with stored times.
  - The first writer post's items in `/rss.xml` and `/vi/rss.xml`, read in a feed reader: what it shows as the
    item's author, which the feed writes as the agent's address and its name (`apps/portfolio/worker/lib/kane-feeds.ts:105`,
    `:143`; C30). The review of #44 did not check it.
  - That post in the admin, in Platform scope: it opens with its translation and its tags. The review of #44 did not
    check it.
  - Two points that review could not run are not live checks. The batch as one transaction on the real D1: showing
    it needs a statement made to fail inside the batch, as the review's trigger did, and the runbook puts no trigger
    in the production database; 9b's test runs the publish batch in a transaction with such a trigger
    (`apps/portfolio/worker/routes/__tests__/blog-writer.test.ts:517-538`), as Cloudflare's reference says D1 runs a
    batch whose writes "commit or roll back together"
    ([D1 Database, `batch()`](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch), read on 27 December
    2026). And D1's own error text: of the key's routes, only the translation route's answer to two calls at once
    rests on it (`packages/ottablog/src/ottaorm-models/PostTranslation.ts:678-700`), and 10c does not send two at once.
  - The second of the two runs that 11's "More live checks" names, under the same rule: each says what to look at and
    what a pass is, and none is a new gate (coordinator).
    The second run needs the writer's key, a run of the writer or a writer's post:
    - The key on the writer's routes, and what Cloudflare's edge does with a space after it. A pass: a call with a wrong
      key answers 401 (`apps/portfolio/worker/routes/blog-writer.ts:133-134`); a read of a report with the right key and
      a space after it is recorded, whichever it answers.
      ([The author's verification of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#issuecomment-8076755364),
      "Not verified".)
    - The first real 403 or 429 from GitHub, recorded when it comes, from the work folder's `requests.jsonl`. A pass:
      the writer asks that host nothing more in the run and nothing before the hold ends, and discovery goes on with the
      other feeds ([`site/docs/writer.md`](writer.md), "GitHub's limit, and the count a day"). It was shown only on
      made-up answers, and GitHub's answer to a writer that reads it every day was not verified either
      ([the author's verification of #51](https://github.com/KaneNguyen03/kanenguyen-site/pull/51#issuecomment-8157728872),
      "Not verified").
    - The warning, delimiter and references blocks of a writer's post in Safari, in Firefox, on a real phone, with a
      screen reader and in forced colours, since none of Kane's five posts holds one of the three (9c). A pass: each
      shows and can be read. (The review of #42, "Not verified".)
- **Size:** a document.

## Checking the "May touch" globs

Two things must hold: every glob matches a path that exists now or that its own entry or an earlier one creates, and no
path can match two entries that run at the same time (12 beside 6a, 12 beside 6b, 16 beside 17, 18 beside 8d and 22a,
8d beside 22b, 13 beside each of 8d to 27, 19 beside 13 and each of 9b to 27, 22a beside 22b, 23 beside each of 9c,
19, 9b, 10a and 10b, 20 beside each of 8c, 18, 8d, 13, 19 and 9a to 27, 21 beside each of 18, 8d, 13, 19, 22a, 22b
and 9a to 27, 11 beside each of 25 and 10c, 26 beside each of 25, 10c, 11 and 27, and 28, 29, 31 and 30 each
beside 25, 26, 10c, 11 and 27).
This reads the globs from this page, takes today's paths from Git, maps the template's paths to `apps/portfolio` for
what 2 creates, and adds the paths each later entry names as new, which stay listed when a later entry removes the
file. For the overlap it compares the globs themselves: a
path matched by two globs starts with both their literal prefixes (the text before the first `*`, `?` or `[`), so if
neither prefix starts with the other, no path, listed or not, can match both. Run from the repository root:

```sh
python3 -I - site/docs/plan.md <<'EOF'
import fnmatch, re, subprocess, sys
text = open(sys.argv[1], encoding="utf-8").read()
order = ["1", "2", "3", "4", "12", "6a", "6b", "7a", "7b", "14", "15a", "15b", "8a", "8b", "16", "17", "8c", "20", "18",
         "8d", "21", "13", "22a", "22b", "9a", "9c", "23", "19", "9b", "10a", "10b", "24", "11", "25", "26",
         "28", "10c", "29", "27", "31", "30"]
together = [("12", "6a"), ("12", "6b"), ("16", "17"), ("18", "8d"), ("22a", "18"), ("22a", "22b"), ("22b", "8d")]
together += [("23", "9c"), ("23", "9b"), ("23", "10a"), ("23", "10b")]
together += [("13", e) for e in ("8d", "22a", "22b", "9a", "9c", "9b", "23", "10a", "10b", "24", "25", "10c", "11", "27")]
together += [("19", e) for e in ("13", "9b", "23", "10a", "10b", "24", "25", "10c", "11", "27")]
together += [("20", e) for e in ("8c", "18", "8d", "13", "19", "9a", "9c", "9b", "23", "10a", "10b", "24", "25", "10c", "11", "27")]
together += [("21", e) for e in ("18", "8d", "13", "19", "22a", "22b", "9a", "9c", "9b", "23", "10a", "10b", "24", "25", "10c", "11", "27")]
together += [("26", e) for e in ("25", "10c", "11", "27")]
together += [("11", e) for e in ("25", "10c")]
together += [(n, e) for n in ("28", "29", "31", "30") for e in ("25", "26", "10c", "11", "27")]
git = subprocess.run(["git", "ls-files"], capture_output=True, text=True, check=True).stdout.split()
template = [p.replace("apps/otta-web/", "apps/portfolio/", 1) for p in git if p.startswith("apps/otta-web/")]
created = {
    "2": template + ["pnpm-lock.yaml", ".github/workflows/site-ci.yml", "site/checks/scan.sh"],
    "4": ["apps/portfolio/db/init.sql", "site/docs/database.md"],
    "12": ["site/update/apply.mjs", "site/docs/update.md", "OTTABASE_LOCAL.md", ".ottabase-upstream.json",
           ".github/workflows/site-ledger.yml"],
    "6a": ["apps/portfolio/src/kane/entry.tsx", "apps/portfolio/app.html",
           "apps/portfolio/src/kane/assets/moon-rabbit-tea-garden.webp"]
          + [f"apps/portfolio/src/kane/components/{n}.tsx"
             for n in ("HeroSection", "HomeImpactStats", "SectionHeading", "MagneticButton")],
    "6b": ["apps/portfolio/scripts/first-load.mjs"]
          + [f"apps/portfolio/src/kane/components/{n}.tsx"
             for n in ("HomeProjectTeaser", "HomeShipLoop", "TechStack", "HomeCredentials", "BlogSection",
                       "HomeCtaBand")],
    "7a": [f"apps/portfolio/{n}.html" for n in ("about", "projects", "experience", "education")],
    "7b": ["apps/portfolio/contact.html", "apps/portfolio/404.html"],
    "15a": ["apps/portfolio/src/kane/components/gallery/WorkGallery.tsx"],
    "15b": ["apps/portfolio/src/kane/components/gallery/galleryRenderer.ts"],
    "8a": ["apps/portfolio/blog.html", "apps/portfolio/blog-post.html"],
    "19": ["apps/portfolio/public/diagrams/nestjs-grpc-microservices.en.light.wide.svg",
           "apps/portfolio/src/kane/__tests__/diagrams.test.ts",
           "apps/portfolio/src/kane/__tests__/post-body.test.tsx"],
    "10a": ["site/writer/run.mjs", "site/docs/writer.md"],
    "11": ["site/docs/runbook.md"],
    "28": ["apps/portfolio/src/kane/homepage/HomeRoot.tsx", "apps/portfolio/src/kane/i18n/strings.vi.ts"],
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
