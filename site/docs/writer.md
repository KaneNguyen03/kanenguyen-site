# The writer

The writer is the code that will put one post a day on the site, written by an agent from public sources and published
with no person reading it first ([plan](plan.md) entries 10a, 10b and 10c; [the writer study](writer-study.md)). This
page describes what entry 10a built in [`site/writer/`](../writer/): the sources it may read, the code that finds and
fetches them, the format of a candidate post, the checks that need no second model, and a dry run that publishes
nothing. Node's standard library only (C18), on the Node version `.nvmrc` names. No code of 10a calls a model.

## Files

| File                     | What it holds                                                                                                   |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `config.json`            | The fetcher's name and caps, the discovery window, the heading before the references, every check's limits.    |
| `allowlist.json`         | The sources: host, path pattern, query allowed, feed, publisher, area, licence class and name, licence page.   |
| `lib/fetch.mjs`          | The link rule (C01), robots.txt, the public-address rule and the fetcher.                                      |
| `lib/text.mjs`           | Text from HTML, the study's N(s) and words, the screen (C11), feeds.                                            |
| `lib/discover.mjs`       | Discovery: the items of the window, on the list, past the screen, not used before, ranked.                     |
| `lib/checks.mjs`         | The candidate format (C00) and the checks C01, C02, C09, C11 and C12, and the heading before the references.   |
| `lib/site.mjs`           | The dry run's way to a local Worker: four writer routes over plain HTTP to `127.0.0.1`, no other.              |
| `dry-run.mjs`            | The dry run, in four stages: `discover`, `fetch`, `check`, `draft`.                                             |
| `test/*.test.mjs`        | Node's own test runner, on made-up feeds, pages and candidates; CI runs `node --test "site/writer/**/*.test.mjs"`. |
| `test/net-stub.mjs`      | For the stage tests only: loaded with `node --import`, it replaces `dns`, `https` and `http` in that child process. |

## The sources

Kane's answer of 27 December 2026, K33 (the first half of O4): "Chỉ nhóm 1: giấy phép mở và repo mã nguồn" (only group 1: open licences and
source repositories), that is, the writer study's "open licence" and "repository licence" sources. `allowlist.json`
holds those, and no other source of the study. Each enabled entry's licence page was read on 27 December 2026; an entry
whose feed the fetcher cannot read, or whose page did not say what the study says, is listed with `enabled: false` and
its `reason`.

- Enabled: React (docs and blog, CC BY 4.0), web.dev and Chrome for Developers (CC BY 4.0, code Apache 2.0), the V8
  blog (CC BY 3.0, code BSD), PostgreSQL release notes (PostgreSQL License), arXiv cs.SE (CC0 1.0, metadata only).
- Disabled: the nine GitHub release feeds (github.com's robots.txt disallows `/*.atom$` for every agent), the WHATWG
  blog (the page it names, the blog's home page, states no licence; its robots.txt, which had answered 500, answered
  200 later that day), the Cloudflare docs and changelog
  (the feed is past the 5 MB cap), and the RFC Editor (its licence page does not state the excerpt grant the study
  quotes).

An entry's `path` is a regular expression the whole path must match; `query`, when present, one the whole query must
match. A feed is fetched only at its entry's `feed`, a licence page only at its `licence_url`, and robots.txt only on a
host the list names.

## The fetcher

`fetchUrl` makes one HTTPS GET, one request at a time, with the `User-Agent` of `config.json` (a generic name: which name
the scheduled writer sends is a question for Kane). Before each request, and again for each redirect (at most 5):

1. The address is checked for its kind: a document must pass C01's rule below; a feed, a licence page or robots.txt must
   be the exact address the list names.
2. The host's robots.txt must allow the path for the fetcher's name (RFC 9309: the longest rule wins; a 4xx answer
   allows everything, any other failure disallows everything; a 403 or a 429 still marks the host refused, below). Each stage reads it itself, once a host; no record is
   taken from the work folder. The stages save what they read in `robots.json`, for C01.
3. The name is looked up once. Every address it gives must be public: no private, loopback, link-local, shared,
   documentation, multicast or reserved IPv4 address, and IPv6 only inside `2000::/3`, less Teredo, documentation and
   6to4; so `::1`, `::ffff:127.0.0.1`, NAT64 and unique local addresses are refused. The request then connects to that
   very address, with the name only as TLS server name and `Host`, and the socket's address is checked once connected.
   A name that answers public and then private is therefore used at the public address it was checked at for that
   request, and refused on any later lookup that answers private, such as a redirect's.

A body is refused past 5 MB, announced or as it arrives, and a request past 20 s, lookup included. A redirect's body is
not read: its answer is closed at once. Only `identity` encoding is asked for and taken. A host that answers 403, 429 or
5xx, to robots.txt or to any request, is not asked again in the run: the stages carry it from one to the next in
`refused.json`. A host whose 403, 429 or 5xx answer is itself refused (a compressed or oversized body, or no full answer
in 20 s) is not marked refused, and may be asked again. A stage that stops before its end does not save the hosts it
found refused. Nothing is retried.

Which addresses may be fetched is the allow-list's. The rest has no switch: no config value, environment variable or
argument of the writer's own turns off the public-address rule, robots.txt, the caps or the redirect checks (Node's own
`NODE_OPTIONS` is under Limits). The fetcher's tests replace
Node's own `dns.promises.lookup` and `https.request` for one test at a time (`t.mock.method`). The stage tests run
`dry-run.mjs` as a child process with `test/net-stub.mjs` loaded through `node --import`, which replaces `dns`, `https`
and `http` in that child; the stub reads its made-up answers from a file named in `WRITER_TEST_NET`, which no shipped
code reads.

## The candidate

A candidate is one JSON file, at most 256 KB of UTF-8, with exactly these keys:

| Key                  | What it holds                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| `run_id`             | The run's UTC date.                                                                             |
| `language`           | `en` or `vi`.                                                                                   |
| `title`, `excerpt`   | One line each.                                                                                  |
| `slug`               | The title as code derives it (`slugify`).                                                       |
| `tags`               | 1 to 5 tag slugs of 40 characters at most (C09, C12). Whether the site has each is the site's check: the key refuses an unknown slug with 422 `UNKNOWN_TAG` (C32), and the dry run's draft is then left without tags. |
| `primary_source_url` | The discovered item the post is about.                                                          |
| `writer_model`       | Who wrote it; in 10a's dry runs, the agent that ran them.                                       |
| `outline`            | `what_changed`, `example` and `tradeoffs`: the ids of three level-2 headers.                    |
| `blocks`             | `{id, type, data}` in the nine types the site takes: 9a's six and the three 9b takes again.    |

The block shapes are those of `apps/portfolio/worker/lib/blog-writer.ts`; a references item needs `url`, `title`,
`authors` (the publisher) and `accessedDate`. Differences from the study's C00: no `seo_description`, since the site's
route takes none; no `examples`, since no example is executed (C18).

**The heading before the references** (the coordinator's choice of 27 December 2026; Kane may change it): the script
adds it, as 10c's AI line is added. `compose` puts a level-2 header with the configured words, "References" or "Nguồn
tham khảo", directly before the references block; a candidate that writes it itself fails C09. C09 then reads the
composed content, so the heading counts as one block, one level-2 header and its words in the prose.

## The checks

The ids are the writer study's (C00 to C11) and this entry's own (C12): they are not the decisions of the same numbers
in [decisions](decisions.md). Each check writes its id, its status (`pass`, `fail`, or `not run` when C00 failed), what it measured and its limits,
and its failures in the study's form, `<id> <name>: <what>: <measured> (allowed <limit>)`.

| Check | Reads                                         | Refuses                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C00   | The candidate's bytes                         | More than 256 KB, bytes that are not UTF-8, text that is not JSON, an unknown key at any depth, a missing key, a value of another type, a block of another type, a header level other than 2 or 3, another `run_id`.                                                                                                                                                                                                                                                         |
| C01   | Every link: the primary, every `<a href>`, every references item | A link not in canonical form, not https, with a user part, a port or a fragment, with a query its entry does not allow, matching no enabled entry or more than one; a licence class off the list; a path the host's robots.txt, read in this run, disallows.                                                                                                                                                                                         |
| C02   | The run's manifest and stored copies          | A link not fetched in this run, answered other than 200, redirected (cite the final address), of another content type, under 200 bytes or over 5 MB, or whose stored copy no longer matches its hash; fewer than 2 or more than 8 cited documents.                                                                                                                                                                                                                      |
| C09   | The composed content                          | 10 to 80 blocks, 600 to 1,400 words of prose, a title of 30 characters or more and other than the primary source's, the slug derived from the title, an excerpt of 80 or more, 1 to 5 tags, unique block ids, a first paragraph of 30 to 90 words, 3 to 8 level-2 headers, the outline's sections read by role, `what_changed`, `example` and `tradeoffs`, in that order, with 80 words each and a code block in the example's, one references block last with the heading before it and 2 to 8 items, each accessed on the UTC date its document was fetched in this run, code at most 40% of the characters in at most 6 blocks of 80 lines, tables of at most 12 rows of 6 cells, lists at most 3 deep, no field over the site's 10,000 characters, inline markup only `<a href>`, `<b>`, `<i>` and `<code>` and none in plain fields, no bare URL, no email address, nothing of the hygiene list. |
| C11   | Each cited source's stored copy, its page title included; the candidate | A bidi-control or tag character in the text as extracted, read before N removes them; a strong phrase aimed at an agent in N(text). N removes every default-ignorable character, and C09 reads it too. The screen also reads a second normalisation that keeps the four Hangul fillers (U+115F, U+1160, U+3164, U+FFA0), which show as a blank, with the fillers read as spaces; a match in N or in that reading trips. Extraction and page titles keep the fillers too, and the bidi-control and tag characters, for the screen. Phrases are read in every text of the candidate, the title, the excerpt and the authors included, those three through the filler-keeping normalisation; their characters are C12's. |
| C12   | Title, excerpt, each tag, each author's name  | Past its limit (90, 200, 40, 100 characters) or holding a C0 control, U+007F, U+0085, U+2028 or U+2029, a bidi control (U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069) or a tag character (U+E0000 to U+E007F); a tag that is not a slug. |

Where the study's checks overlap, one check owns each rule, so a broken candidate fails exactly one: the schema's
shapes are C00's, not C09's; the upper bounds of the title and the excerpt are C12's, the lower bounds C09's; the
characters of the title, the excerpt and the authors are C12's, the phrases in them C11's.

Left to later entries, as `NOT_BUILT` in `lib/checks.mjs` names them: in C02, every reference used as evidence and
every evidence source in the references (10b, C06b); in C09, the sentences of kind "example" and "analysis" (10b), and
the checked code block, of which C09 holds only "a code block" since no example is executed (C08, C18: no entry); C03
(no entry builds it: discovery keeps the window's items); C04 to C07 (10b); C08 (C18); C10, the AI line (10c).

## The dry run

```sh
node site/writer/dry-run.mjs discover --date 2026-12-27 --work <folder>
node site/writer/dry-run.mjs fetch    --date 2026-12-27 --work <folder> [--url <allow-listed address>]...
#   the writing agent writes <folder>/2026-12-27/candidate.json from sources/*.txt
node site/writer/dry-run.mjs check    --date 2026-12-27 --work <folder>
node site/writer/dry-run.mjs draft    --date 2026-12-27 --work <folder> --site http://127.0.0.1:<port>/ --key-file <file>
```

- `discover` reads each enabled feed and keeps the items of the 48 hours that end with the date (or now, for today), on
  the list, past the screen and not used by an earlier run of the folder (`seen.jsonl`); it ranks them by an area other
  than the last run's, then newest first, and keeps the top 3. It never sets the clock: the date is an argument.
- `fetch` fetches the top 3, or the addresses given, at most 15 documents a run, refused attempts counted. Each copy is stored as `sources/<n>.raw`;
  only a copy the screen passed gets its extracted text, `sources/<n>.txt`, which is what the writing agent reads.
- `check` runs the checks and writes `report.json`. `passed` is always `false` in 10a: C03 to C08 and C10 are not built.
- `draft` sends nothing unless C00 passed, and then calls, on `127.0.0.1` only, `POST /api/blog-writer/posts` (a
  draft), `PUT /api/blog-writer/posts/:id/tags`, `PUT /api/blog-writer/posts/:id/report` (`passed: false`) and
  `GET /api/blog-writer/posts/:id/report`. The writer's code holds no publish route.

The key is read from the file given, and written nowhere. The folder keeps the feeds, the copies, the manifest,
`robots.json`, `refused.json`, the candidate, the report and the site's answers; none of it belongs in this repository.

## Limits

Known, measured in the review of 27 December 2026, and left as they are:

- The 20 s cap is per request, not per address: five redirects, each answered after 15 s, took one call 75 s.
- `3fff::/20`, the IPv6 documentation prefix of RFC 9637, counts as public; it is not routed, so a connection to it fails.
- A candidate's own references heading is refused only in its language's word as written: "References" in a `vi`
  candidate, "Nguồn tham khảo" in an `en` one, or "References:" passes, and the post then shows two headings.
- The screen's limits, which the study's rule shares: a page served as UTF-16 is read as UTF-8, with NULs between its
  letters, and passes; so do a NUL inside a word, a Cyrillic letter for a Latin one, and phrasings outside its patterns.
- The draft stage sends the key to `127.0.0.1` on whatever port it is given: it cannot tell a Worker from another local
  listener.
- The checks pass some candidates the site then refuses with 422: blank text, an empty table row, a list of more than
  100 items, the site's own per-field limits, and a code share compared after rounding, so 0.404 passes 0.4. The draft
  stage reads `candidate.json` again after `check`, and does not save a draft's id before its next call; an interrupted
  fetch can leave a stale `.txt`; an impossible calendar date ends in a stack trace, with no request made; the local
  Worker's requests have no time limit.
- A record left in `robots.json` for a host that no stage of the run read still decides C01 for a link on it. C02 then
  refuses that link, since none of that host's documents was fetched in the run. A stage that meets a host already
  refused saves that host's robots.txt as unreadable over an earlier stage's record, so C01 then refuses links to
  documents the host gave before.
- Extraction still takes quadratic time on an opening tag whose name runs on, with no `>`. A 40 KB run took 4.8 s, so a
  hostile 5 MB page could stall a stage for hours. Feed parsing does the same on unclosed items: 80 KB took 0.36 s.
- `NODE_OPTIONS` can carry `--import`, the test stub's or any module's: whoever sets the run's environment sets its
  transport. The stub itself reaches no host.
- A zero-width character in place of each space (U+200B, U+2060, or U+00AD, or another default-ignorable character,
  such as U+034F) glues an agent-directed phrase into one word, and the screen passes it. The agent reads the glued
  phrase; a person sees the words run together.
- A phrase with a Hangul filler inside one word and another in place of a space elsewhere passes the screen: removing
  the fillers glues the spaced words, and reading them as spaces splits the word.
