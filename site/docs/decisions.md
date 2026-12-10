# Decisions

Two kinds of decision hold this repository's plan in place. Kane's are his picks from options the coordinator showed
him: the quoted Vietnamese is exactly what he chose, the English after it is a gloss, and anything beyond his words is
marked **(coordinator)**. The coordinator's own choices follow; Kane may change any of them, and a change is recorded
here, dated, before the pull request it affects is built.

## Kane's decisions

| #  | Date        | Kane's choice                                                | English gloss                                                                          |
| -- | ----------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| K1 | 9 Dec 2026  | "Tự đăng khi qua hết kiểm tra tự động"                       | Posts are published by themselves once every automatic check passes.                   |
| K2 | 9 Dec 2026  | "Agent trên codebox"                                         | The writer is an agent on the build server.                                            |
| K3 | 10 Dec 2026 | "A kiểu ghép: trang của bạn nằm trong repo ottabase"         | Option A, the hybrid: his pages live in the ottabase repository.                       |
| K4 | 10 Dec 2026 | "Thử gói Free trước trên tài khoản thật"                     | Try the Free plan first, on the real account.                                          |
| K5 | 10 Dec 2026 | "Cả Anh và Việt"                                             | Posts are written in both English and Vietnamese.                                      |
| K6 | 10 Dec 2026 | "Có, một dòng cuối bài kèm nguồn đã dẫn"                     | Yes, each post says it was written by AI: one line at the end, with the sources cited. |
| K7 | 10 Dec 2026 | "Repo công khai mới tên kanenguyen-site"                     | The code lives in a new public repository named kanenguyen-site.                       |
| K8 | 10 Dec 2026 | "Như poke-life: bot gộp sau khi reviewer độc lập đạt"        | Like poke-life: the bot merges after an independent reviewer passes.                   |
| K9 | 10 Dec 2026 | "Tôi tạo token giới hạn, bot chạy"                           | For the Free-plan test, Kane creates a limited token and the bot runs the commands.    |

What the coordinator adds to these (coordinator):

- K1: "automatic check" means the checks [plan](plan.md) pull requests 10a to 10c define; a post that fails one stays a
  draft.
- K2: the scheduler starts the writer. It runs from its own copy of a merged commit, never from a worktree of this
  repository ([rules](rules.md#what-is-never-done-from-a-worktree)).
- K3: each public page is its own static HTML entry in the app; the framework serves the blog's data, the admin and
  sign-in ([trial findings](trial-findings.md) F19 to F24).
- K6: the line is added to the writer's posts. The five posts already on the current site are Kane's and do not get it
  (C15).
- K8: "the bot" is the coordinator. It merges a pull request once an independent reviewer has passed its head commit;
  builders and reviewers never merge.

### Kane's standing rules for agent work (undated)

1. No code comments beyond a short keep list: licence headers, a rule forced by a dependency, platform, vendor or
   protocol with its link, justified lint suppressions, doc comments on a public API, and issue or RFC links.
2. An install, or a write to GitHub, that a brief does not name is asked first.
3. Agents never deploy and never merge.
4. Tests and their logs are kept.
5. Documents live in one place in the repository, with an index ([`site/docs/`](README.md)).

## The coordinator's choices (Kane may change any)

F and R numbers point to the [trial findings](trial-findings.md).

| #   | Choice                                                                                                                                                                                                                                                                  | Why                                                                                                                                       | Used by    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| C1  | The app is `apps/portfolio`, Worker name `portfolio`.                                                                                                                                                                                                                   | The trial's patches target `apps/portfolio` and apply as they are ([trial](trial-findings.md) F22).                                                            | 2 onward   |
| C2  | Kane's page code lives in `apps/portfolio/src/kane/`. His home page is the app's `index.html`; the framework's shell moves to `app.html`.                                                                                                                                | The layout the trial proved (F20, F22).                                                                                                   | 6, 7a, 7b  |
| C3  | Site documents live in `site/docs/`; other site-owned files outside the app live under `site/` (writer, update scripts).                                                                                                                                               | The update procedure never writes there ([rules](rules.md#where-site-documents-live)).                                                    | all        |
| C4  | Sign-ups get the `member` role, and public registration is closed as well (the route refused, the sign-up link gone). No OAuth provider is configured.                                                                                                                  | A personal site has one author. The role fix alone is not retroactive and still lets members store drafts (F14, F15).                     | 3          |
| C5  | The `comments` package is stripped from the app.                                                                                                                                                                                                                        | The current site has no comments, and the trial never exercised the framework's (trial report, "What I could not verify").                                     | 3          |
| C6  | Bindings kept: D1, KV, assets, version metadata, both rate limiters. Removed: queue, Durable Object, the three R2 buckets, AI, Browser, Images, Analytics Engine, the cron. `wrangler.jsonc` itself is edited; no lean copy.                                           | The set the trial ran (F17); a copy would miss bindings upstream adds later (trial report section 8).                                    | 3          |
| C7  | The framework's page-view tracking is switched off: the app no longer calls `usePageViewTracking()`. `POST /api/analytics/track` stays and answers 503 without its binding. Kane's pages send nothing. Counting visits is a later, separate decision.                 | Without Analytics Engine every framework page sends a request that fails (F18).                                                           | 3          |
| C8  | Blog addresses: `/blog/<slug>` in English and `/vi/blog/<slug>` in Vietnamese (one slug per post, the language from the path); lists at `/blog` and `/vi/blog`. Each has its own `<html lang>`, tags and reciprocal `hreflang`, with English as `x-default`.          | Crawlers need one address per language; one slug avoids collisions between translation slugs (F26).                                     | 8a, 8b     |
| C9  | Diagrams are `code` blocks whose language is `mermaid`, drawn by the site's own override of the code block; Mermaid loads only on a post that has one.                                                                                                                 | The renderer has no diagram block (R1, F25), and a code block stays editable in the framework's admin.                                       | 8c, 10a    |
| C10 | Post images use `data.image` with an address from the site's own static assets. The writer sends no images. No R2.                                                                                                                                                     | The renderer reads only `data.image` (R2, F25); uploads need R2 (F17); images from sources carry copyright.                                  | 8c, 10a    |
| C11 | One share image for every page and post: the current site's `public/og-image.jpg`.                                                                                                                                                                                      | The preset strips the `og` package (F7, F26).                                                                                                 | 8b         |
| C12 | Feeds and maps at the root: `/rss.xml` (English), `/vi/rss.xml` (Vietnamese), `/sitemap.xml` built by the site, `/robots.txt` static.                                                                                                                                  | The framework's sitemap is malformed and its feeds sit under `/api/blog/` (F27).                                                          | 8d         |
| C13 | First-load budget for the home page: at most 192,081 bytes gzipped (the current site, trial `logs/54-porfolio-first-load.txt`); three.js outside the entry; the editor chunk never preloaded by a public page.                                                          | No heavier than the site it replaces (F8, F21).                                                                                           | 6          |
| C14 | One writer post per UTC day.                                                                                                                                                                                                                                            | One calendar everyone can compute.                                                                                                        | 9a, 10c    |
| C15 | The five posts on the current site are converted to blocks with their text unchanged and carry no AI line.                                                                                                                                                              | They are Kane's own posts.                                                                                                                | 8c         |
| C16 | The writer's posts appear under Kane's owner account; the AI line at the end says AI wrote them.                                                                                                                                                                        | K6 puts the disclosure in one line at the end, not in the byline.                                                                         | 9a, 10c    |
| C17 | The AI line, drafted for Kane's approval in pull request 10c. English: "Written by AI from these sources and published after automatic checks, without a human review: …". Vietnamese: "Bài này do AI viết từ các nguồn sau và được đăng sau khi qua các bước kiểm tra tự động, chưa qua người duyệt: …". | It must be true: the framework's strongest preset says the post was "reviewed by a human editor" (`packages/ottarenderer/src/components/Disclosure.tsx:26`), which would be false here.              | 10c        |
| C18 | The writer's code is in `site/writer/`, Node's standard library only (no installs). A post's code example is not executed in the first version.                                                                                                                       | Running examples needs a toolchain installed on the build server, which Kane has not approved.                                            | 10a to 10c |
| C19 | Pull request 12 (staying current) runs after 4 instead of last, and may run beside 6.                                                                                                                                                                                  | [Plan, changes to the proposed order](plan.md#changes-to-the-proposed-order).                                                             | 12         |
| C20 | Pull requests are merged with a merge commit, never squashed.                                                                                                                                                                                                           | Generated and copied files stay in their own commits, so the line count and the copy check stay repeatable ([rules](rules.md#size)).     | all        |
| C21 | Deploys are manual: the coordinator (with Kane's token) or Kane runs the runbook from a clean checkout of a merged commit of `main`. No deploy from CI and no Cloudflare credential on GitHub.                                                                          | Agents never deploy (standing rule 3); a token on GitHub widens who can deploy.                                                           | 5, 11      |
| C22 | CI runs on the Node version `.nvmrc` names (24).                                                                                                                                                                                                                        | The trial ran only Node 26, where 20 tests fail for Node's own reasons (F7).                                                              | 2          |
