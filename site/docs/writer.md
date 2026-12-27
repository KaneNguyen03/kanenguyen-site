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

## The sources

Kane's answer of 27 December 2026 to O4: "Chỉ nhóm 1: giấy phép mở và repo mã nguồn" (only group 1: open licences and
source repositories), that is, the writer study's "open licence" and "repository licence" sources. `allowlist.json`
holds those, and no other source of the study. Each enabled entry's licence page was read on 27 December 2026; an entry
whose feed the fetcher cannot read, or whose page did not say what the study says, is listed with `enabled: false` and
its `reason`.

- Enabled: React (docs and blog, CC BY 4.0), web.dev and Chrome for Developers (CC BY 4.0, code Apache 2.0), V8 (CC BY
  3.0, code BSD), PostgreSQL release notes (PostgreSQL License), arXiv cs.SE (CC0 1.0, metadata only).
- Disabled: the nine GitHub release feeds (github.com's robots.txt disallows `/*.atom$` for every agent), the WHATWG
  blog (its robots.txt answered 500, which RFC 9309 reads as everything disallowed), the Cloudflare docs and changelog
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
2. The host's robots.txt, read once a run, must allow the path for the fetcher's name (RFC 9309: the longest rule wins;
   a 4xx answer allows everything, any other failure disallows everything).
3. The name is looked up once. Every address it gives must be public: no private, loopback, link-local, shared,
   documentation, multicast or reserved IPv4 address, and IPv6 only inside `2000::/3`, less Teredo, documentation and
   6to4; so `::1`, `::ffff:127.0.0.1`, NAT64 and unique local addresses are refused. The request then connects to that
   very address, with the name only as TLS server name and `Host`, and the socket's address is checked once connected.
   A name that answers public and then private is therefore used at the public address it was checked at for that
   request, and refused on any later lookup that answers private, such as a redirect's.

A body is refused past 5 MB, announced or as it arrives, and a request past 20 s, lookup included. Only `identity`
encoding is asked for and taken. A host that answers 403, 429 or 5xx is not asked again in the run, and nothing is
retried.

The tests replace Node's own `dns.promises.lookup` and `https.request` for one test at a time (`t.mock.method`); no config
value, environment variable or argument of the fetcher turns a refusal off.

## The candidate

A candidate is one JSON file, at most 256 KB of UTF-8, with exactly these keys:

| Key                  | What it holds                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| `run_id`             | The run's UTC date.                                                                             |
| `language`           | `en` or `vi`.                                                                                   |
| `title`, `excerpt`   | One line each.                                                                                  |
| `slug`               | The title as code derives it (`slugify`).                                                       |
| `tags`               | Tag slugs the site already has.                                                                 |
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

Each check writes its id, its status (`pass`, `fail`, or `not run` when C00 failed), what it measured and its limits,
and its failures in the study's form, `<id> <name>: <what>: <measured> (allowed <limit>)`.

| Check | Reads                                         | Refuses                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----- | --------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C00   | The candidate's bytes                         | More than 256 KB, bytes that are not UTF-8, text that is not JSON, an unknown key at any depth, a missing key, a value of another type, a block of another type, a header level other than 2 or 3, another `run_id`.                                                                                                                                                                                                                                                         |
| C01   | Every link: the primary, every `<a href>`, every references item | A link not in canonical form, not https, with a user part, a port or a fragment, with a query its entry does not allow, matching no enabled entry or more than one; a licence class off the list; a path the host's robots.txt, read in this run, disallows.                                                                                                                                                                                         |
| C02   | The run's manifest and stored copies          | A link not fetched in this run, answered other than 200, redirected (cite the final address), of another content type, under 200 bytes or over 5 MB, or whose stored copy no longer matches its hash; fewer than 2 or more than 8 cited documents.                                                                                                                                                                                                                      |
| C09   | The composed content                          | 10 to 80 blocks, 600 to 1,400 words of prose, a title of 30 characters or more and other than the primary source's, the slug derived from the title, an excerpt of 80 or more, 1 to 5 tags, unique block ids, a first paragraph of 30 to 90 words, 3 to 8 level-2 headers, the outline's sections in order with 80 words each and a code block in the example's, one references block last with the heading before it and 2 to 8 items, each accessed on the UTC date its document was fetched in this run, code at most 40% of the characters in at most 6 blocks of 80 lines, tables of at most 12 rows of 6 cells, lists at most 3 deep, no field over the site's 10,000 characters, inline markup only `<a href>`, `<b>`, `<i>` and `<code>` and none in plain fields, no bare URL, no email address, nothing of the hygiene list. |
| C11   | Each cited source's stored copy, the candidate | A bidi-control or tag character in the text as extracted, read before N removes them; a strong phrase aimed at an agent in N(text). The candidate's title, excerpt, tags and authors are C12's.                                                                                                                                                                                                                                                                        |
| C12   | Title, excerpt, each tag, each author's name  | Past its limit (90, 200, 40, 100 characters) or holding a C0 control or U+007F, U+2028 or U+2029, or a direction control (U+202A to U+202E, U+2066 to U+2069); a tag that is not a slug.                                                                                                                                                                                                                                                                                  |

Where the study's checks overlap, one check owns each rule, so a broken candidate fails exactly one: the schema's
shapes are C00's, not C09's; the upper bounds of the title and the excerpt are C12's, the lower bounds C09's.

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
- `fetch` fetches the top 3, or the addresses given, at most 15 documents a run. Each copy is stored as `sources/<n>.raw`;
  only a copy the screen passed gets its extracted text, `sources/<n>.txt`, which is what the writing agent reads.
- `check` runs the checks and writes `report.json`. `passed` is always `false` in 10a: C03 to C08 and C10 are not built.
- `draft` sends nothing unless C00 passed, and then calls, on `127.0.0.1` only, `POST /api/blog-writer/posts` (a
  draft), `PUT /api/blog-writer/posts/:id/tags`, `PUT /api/blog-writer/posts/:id/report` (`passed: false`) and
  `GET /api/blog-writer/posts/:id/report`. The writer's code holds no publish route.

The key is read from the file given, and written nowhere. The folder keeps the feeds, the copies, the manifest, the
candidate, the report and the site's answers; none of it belongs in this repository.
