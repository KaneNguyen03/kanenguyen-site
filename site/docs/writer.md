# The writer

The writer is the code that will put one post a day on the site, written by an agent from public sources and published
with no person reading it first ([plan](plan.md) entries 10a, 10b, 24 and 10c;
[the writer study](writer-study.md)). This page describes what entries 10a, 10b and 24 built in
[`site/writer/`](../writer/): the sources it may read, GitHub's releases among them through its REST API, the code that
finds and fetches them, the format of a candidate post in both languages, the checks that hold it to its sources, a
second model that labels its sentences, and a dry run that publishes nothing. Node's standard library only (C18), on
the Node version `.nvmrc` names. Only the check stage calls a model, and only with a key file it is given.

## Files

| File                     | What it holds                                                                                                   |
| ------------------------ | --------------------------------------------------------------------------------------------------------------- |
| `config.json`            | The fetcher's name and caps, the discovery window, the heading before the references, every check's thresholds, the second model and its prices. |
| `allowlist.json`         | The sources: host, path pattern, query allowed, feed, publisher, area, licence class and name, code licence, licence page. |
| `lib/fetch.mjs`          | The link rule (C01), robots.txt, the public-address rule, GitHub's two headers and limit, and the fetcher.     |
| `lib/text.mjs`           | Text from HTML, the study's N(s) and words, the screen (C11), feeds, GitHub's release lists and what counts as news, and the linear readings of a candidate's markup. |
| `lib/discover.mjs`       | Discovery: the items of the window, news, on the list, past the screen, not used before, ranked.               |
| `lib/content.mjs`        | Sentences and hard tokens, T(source), and the checks C04, C05, C06a and C07.                                   |
| `lib/claims.mjs`         | C06b: the second model's request, its reply's schema, and what code requires of the reply.                     |
| `lib/model.mjs`          | The second model's client: one HTTPS request to the provider's API host, the key from a file.                  |
| `lib/checks.mjs`         | The candidate format (C00), the checks C01, C02, C09, C11, C12 and C13, the heading before the references, and every check on both posts. |
| `lib/site.mjs`           | The dry run's way to a local Worker: five writer routes over plain HTTP to `127.0.0.1`, no other.              |
| `dry-run.mjs`            | The dry run, in four stages: `discover`, `fetch`, `check`, `draft`.                                             |
| `test/*.test.mjs`        | Node's own test runner, on made-up feeds, API answers, pages, candidates and replies; CI runs `node --test "site/writer/**/*.test.mjs"`. No test reaches GitHub or any other host. |
| `test/net-stub.mjs`      | For the stage tests only: loaded with `node --import`, it replaces `dns`, `https` and `http` in that child process. |
| `test/stand-in.mjs`      | The stand-in for the second model: a reply it computes by code from the request. No shipped code imports it.   |
| `test/model-stand-in.mjs` | Loaded with `node --import`, it answers the provider's API through the stand-in and refuses every other address. |

## The sources

Kane's answer of 27 December 2026, K33 (the first half of O4): "Chỉ nhóm 1: giấy phép mở và repo mã nguồn" (only group 1: open licences and
source repositories), that is, the writer study's "open licence" and "repository licence" sources. `allowlist.json`
holds those, and no other source of the study. Each enabled entry's licence page was read on 27 December 2026; an entry
whose feed the fetcher cannot read, or whose page did not say what the study says, is listed with `enabled: false` and
its `reason`.

- Enabled: React (docs and blog, CC BY 4.0), web.dev and Chrome for Developers (CC BY 4.0, code Apache 2.0), the V8
  blog (CC BY 3.0, code BSD), PostgreSQL release notes (PostgreSQL License), arXiv cs.SE (CC0 1.0, metadata only); and
  the releases of seven repositories on GitHub, of the "repository licence" class, read through GitHub's REST API
  (below): React (`react/react`), NestJS (`nestjs/nest`), Vitest (`vitest-dev/vitest`), Playwright
  (`microsoft/playwright`), Jest (`jestjs/jest`), workers-sdk (`cloudflare/workers-sdk`) and Node (`nodejs/node`).
- Disabled: TypeScript's releases, whose text points only to npm and, for a beta or a release candidate, to Microsoft's
  DevBlogs, a "link plus short quotation" source Kane did not choose (K33); workerd's, whose text is only a link to a
  comparison page that github.com's robots.txt disallows (`/*/*/compare/*`); both read in five releases each on 27
  December 2026. Also the WHATWG
  blog (the page it names, the blog's home page, states no licence; its robots.txt, which had answered 500, answered
  200 later that day), the Cloudflare docs and changelog
  (the feed is past the 5 MB cap), and the RFC Editor (its licence page does not state the excerpt grant the study
  quotes).

**GitHub's releases** (Kane's answers K35 and K36: read them in a legitimate way, and use them with a link and a short
quotation only). github.com's robots.txt disallows the release feeds (`/*.atom$`), so a release entry's `feed` is the
repository's release list in GitHub's REST API, `https://api.github.com/repos/{owner}/{repo}/releases?per_page=10`, and
its `format`, `github-releases`, has discovery read it as JSON in place of a feed. A post cites the release's own page,
`https://github.com/{owner}/{repo}/releases/tag/{tag}`, which robots.txt allows and the fetch stage fetches as any
document. React's repository is `react/react`: GitHub's API answers `facebook/react`'s list with a redirect, which the
fetcher refuses for a feed. workers-sdk's `path` takes one slash in a tag, as `%40cloudflare/vite-plugin%401.72.4`
holds. The seven entries are switched off by `enabled: false` in `allowlist.json`.

An entry's `path` is a regular expression the whole path must match; `query`, when present, one the whole query must
match. A feed is fetched only at its entry's `feed`, a licence page only at its `licence_url`, and robots.txt only on a
host the list names.

## The fetcher

`fetchUrl` makes one HTTPS GET, one request at a time, with the `User-Agent` of `config.json`,
`kanenguyen-writer/1.0 (+https://kanenguyen.com)`: a name with the site's address, the form Kane chose (K37), in the
string the coordinator chose (C34). robots.txt is read for the part before its first `/`, `kanenguyen-writer`. Every
request sends `Host`, that `User-Agent`, `Accept: */*`, `Accept-Encoding: identity` and Node's own `Connection: close`,
and no credential or cookie; a request to `api.github.com` sends `Accept: application/vnd.github+json` in place of
`Accept: */*`, and `X-GitHub-Api-Version: 2026-03-10`, the version GitHub's page named as latest on 28 December 2026
([getting started with the REST API](https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api)).
Before each request, and again for each redirect (at most 5):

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
`refused.json`. Beyond the run, the fetcher keeps GitHub's rule for a client it limits ([rate limits for the REST
API](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)), for every host: an answer whose
`x-ratelimit-remaining` is 0 means no request to that host before its `x-ratelimit-reset`, a `retry-after` none for that
many seconds, and a 403 or a 429 none for at least a minute; the latest of these is kept in the work folder's
`wait.json`, which every stage of every run reads, and a request to the host before then is refused unsent, its
robots.txt's included. A reset counts as at most an hour away, since GitHub's window is an hour, and a `retry-after` as
at most a day, so that any wait GitHub could mean is kept while the writer, which runs once a day, is never held past
its next run by one header; a hold stored further ahead is read as a day from now, and stored so when the host is next
asked. A host whose 403, 429 or 5xx answer is itself refused (a compressed or oversized body, or no full answer in
20 s) is not marked refused, and may be asked again. A stage that stops before its end does not save the hosts it found
refused, nor the holds it learned. Nothing is retried.

Which addresses may be fetched is the allow-list's. The rest has no switch: no config value, environment variable or
argument of the writer's own turns off the public-address rule, robots.txt, the caps or the redirect checks (Node's own
`NODE_OPTIONS` is under Limits). The fetcher's tests replace
Node's own `dns.promises.lookup` and `https.request` for one test at a time (`t.mock.method`). The stage tests run
`dry-run.mjs` as a child process with `test/net-stub.mjs` loaded through `node --import`, which replaces `dns`, `https`
and `http` in that child; the stub reads its made-up answers from a file named in `WRITER_TEST_NET`, which no shipped
code reads.

**GitHub's limit, and the count a day.** With no credential, GitHub allows 60 requests an hour, counted for the address
they come from, so anything else on the build machine that reads GitHub's API with no credential shares them. One
`discover` sends 8 requests to `api.github.com` when no answer redirects: its robots.txt, which answers 404 and still
counts, and the seven release lists, one each, in turn; each redirect, at most 5 for an address, adds one. One `fetch`
of the top three sends at most 4 to `github.com` when no answer redirects: its robots.txt and three release pages, which
carry no rate-limit header; each redirect, at most 5 for an address, adds one. So a day of one `discover` and one
`fetch` sends GitHub at most 12 requests when nothing redirects. The fetch stage may be given more addresses, up to its
15 documents. Each answer's `x-ratelimit-*` headers are written in the stage's output and in `requests.jsonl`. When the
limit is reached, GitHub answers 403 or 429: the host is refused for the run and held off as above, discovery goes on
with the other feeds, and nothing is retried.

## The candidate

A candidate is one JSON file, at most 256 KB of UTF-8, with exactly these keys:

| Key                  | What it holds                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| `run_id`             | The run's UTC date.                                                                             |
| `language`           | `en`: the post is written in English from the sources.                                          |
| `title`, `excerpt`   | One line each.                                                                                  |
| `slug`               | The title as code derives it (`slugify`).                                                       |
| `tags`               | 1 to 5 tag slugs of 40 characters at most (C09, C12). Whether the site has each is the site's check: the key refuses an unknown slug with 422 `UNKNOWN_TAG` (C32), and the dry run's draft is then left without tags. |
| `primary_source_url` | The discovered item the post is about.                                                          |
| `writer_model`       | Who wrote it; in 10a's dry runs, the agent that ran them.                                       |
| `outline`            | `what_changed`, `example` and `tradeoffs`: the ids of three level-2 headers.                    |
| `blocks`             | `{id, type, data}` in the nine types the site takes: 9a's six and the three 9b takes again.    |
| `translation`        | The Vietnamese post, written from the English one: `language` (`vi`), `title`, `slug`, `excerpt` and `blocks`, with the English post's block ids, so the outline names its sections too. It shares the English post's run, primary source, tags and outline. Quotations stay in the source's words. |

The block shapes are those of `apps/portfolio/worker/lib/blog-writer.ts`; a references item needs `url`, `title`,
`authors` (the publisher) and `accessedDate`. Differences from the study's C00: no `seo_description`, since the site's
route takes none; no `examples`, since no example is executed (C18).

**The heading before the references** (the coordinator's choice of 27 December 2026; Kane may change it): the script
adds it, as 10c's AI line is added. `compose` puts a level-2 header with the configured words, "References" or "Nguồn
tham khảo", directly before the references block; a candidate that writes it itself fails C09. C09 then reads the
composed content, so the heading counts as one block, one level-2 header and its words in the prose.

## The checks

The ids are the writer study's (C00 to C11) and the writer's own (C12, from 10a; C13, from 24): they are not the
decisions of the same numbers in [decisions](decisions.md). Each check writes its id, its status (`pass`, `fail`,
`error` when it could not run, or `not run` when C00 failed), what it measured and its limits, and its failures in the
study's form, `<id> <name>: <what>: <measured> (allowed <limit>)`. A check that runs on both posts writes the English
post's measures and, under `vi`, the Vietnamese one's; a failure of the Vietnamese post says `vi:` after the check's
name.

| Check | Reads | Posts | Refuses |
| ----- | ----- | ----- | ------- |
| C00   | The candidate's bytes | both | More than 256 KB, bytes that are not UTF-8, text that is not JSON, an unknown key at any depth, a missing key, a value of another type, a block of another type, a header level other than 2 or 3, another `run_id`, a `language` other than `en`, a `translation` other than `vi`. |
| C01   | Every link: the primary, every `<a href>`, every references item | both | A link not in canonical form, not https, with a user part, a port or a fragment, with a query its entry does not allow, matching no enabled entry or more than one; a licence class off the list; a path the host's robots.txt, read in this run, disallows. |
| C02   | The run's manifest and stored copies; C06b's claim table | both | A link not fetched in this run, answered other than 200, redirected (cite the final address), of another content type, under 200 bytes or over 5 MB, or whose stored copy no longer matches its hash; fewer than 2 or more than 8 cited documents; a references item no sourced sentence quotes; a source a sourced sentence quotes that the references leave out. |
| C04   | Quote blocks, and every span of 6 or more words in double quotation marks or guillemets (« ») in the prose; T of each cited source | both | A quote block whose caption links other than exactly one source fetched in this run; a quotation not a contiguous run of T(source), after N, that begins and ends on a word boundary, never inside a word or a number; more words in one quotation, or from one source, than its licence class allows (open 80 / 150, repo 50 / 100, quote-only 40 / 60, link-only 0 / 0); quotations over 10% of the post's words or 20% of a source's; an open-licence source quoted whose references note does not name its licence. |
| C05   | The prose without its quotations of 6 or more words; T of each cited source; the code blocks | English | More than 10% of the prose's distinct word 5-grams found in one source, or 15% in all together; a run of more than 11 identical consecutive words with a source; more than 50% of a code block's lines of 20 or more characters found in a source, or any such line found in a source whose entry's code licence its references note does not name, whichever other source also holds it. |
| C06a  | Every sentence's hard tokens; T of each cited source | both | A hard token found in no cited source. |
| C06b  | The second model's claim table, below | both | A reply outside its schema, twice; a sentence missing, labelled twice, or an entry for none; an entry `unsupported` or `contradicted`; a quotation not found in its source or example, as C04 finds one; a sourced sentence without a quotation of 5 or more words, or with a hard token that none of its quotations holds alone; a navigational sentence with a hard token or more than 20 words; sourced and example sentences under 50% of the study's sentences, captions and references titles and notes left out; a reply from another model than the configured one, or from the writer's. |
| C07   | The earlier runs of the work folder: `seen.jsonl` and each run's `candidate.json` | English | A primary source used by an earlier run in 365 days, any `seen.jsonl` records for its date and not only its last candidate's; a topic key (the entry's `topic` pattern on the path, else the address) used in 180; a cited set inside an earlier one's in 90; a title of word-set Jaccard 0.6 or more with one of 180 days; more than 10% of the prose's 5-grams shared with one of 180 days; the previous post's area, or an area in more than 3 of the last 7; an earlier candidate that cannot be read. |
| C09   | The composed content; C06b's claim table | both | 10 to 80 blocks, 600 to 1,400 words of prose, a title of 30 characters or more and other than the primary source's, the slug derived from the title, an excerpt of 80 or more, 1 to 5 tags, unique block ids, a first paragraph of 30 to 90 words, 3 to 8 level-2 headers, the outline's sections read by role, `what_changed`, `example` and `tradeoffs`, in that order, with 80 words each and a code block in the example's, 2 or more sentences of kind example in the example section and 3 of kind analysis or example in the tradeoffs section, counting the study's sentences only, one references block last with the heading before it and 2 to 8 items, each accessed on the UTC date its document was fetched in this run, no header directly before the heading and none in either language's words elsewhere, punctuation aside, code at most 40% of the characters, compared unrounded, in at most 6 blocks of 80 lines, tables of at most 12 rows of 6 cells with no empty row, lists at most 3 deep and of at most 100 items, no blank text in a field the site requires, no field over the site's 10,000 UTF-16 units or its own cap (a header 300, a warning's title 300, a reference's title, authors and note 500, its id 64, its address 2,048, its year 16, its access date 32, code 20,000), inline markup only `<a href>`, `<b>`, `<i>` and `<code>` and none in plain fields, no bare URL, no email address, nothing of the hygiene list. |
| C11   | Each cited source's stored copy, its page title included; the candidate, both posts | both | A bidi-control or tag character in the text as extracted, read before N removes them; a strong phrase aimed at an agent in any of three readings: N(text); a normalisation that keeps the four Hangul fillers (U+115F, U+1160, U+3164, U+FFA0) and reads them as spaces; and one where every default-ignorable character is a mark that the phrases take as nothing inside a word and as a space between words. Extraction and page titles keep those characters, the fillers, and the bidi-control and tag characters for the screen only; the text the writing agent reads has them removed, as before. Phrases are read in every text of the candidate, the titles, the excerpts and the authors included, those through the filler-keeping normalisation; their characters are C12's. |
| C12   | Title, excerpt, each tag, each author's name | both | Past its limit (90, 200, 40, 100 characters) or holding a C0 control, U+007F, U+0085, U+2028 or U+2029, a bidi control (U+061C, U+200E, U+200F, U+202A to U+202E, U+2066 to U+2069) or a tag character (U+E0000 to U+E007F); a tag that is not a slug. |
| C13   | The title, the excerpt and every text field but code blocks, code spans included, a field that takes markup also as an HTML view shows it; T of each cited source whose entry's `format` is `github-releases` | both | A `@name` handle that the text of a release the post cites holds (below). |

Where the study's checks overlap, one check owns each rule, so a broken candidate fails exactly one: the schema's
shapes are C00's, not C09's; the upper bounds of the title and the excerpt are C12's, the lower bounds C09's; the
characters of the title, the excerpt and the authors are C12's, the phrases in them C11's. The study's two rules on the
references that read the claim table are C02's, and its two on the sections C09's, as the study gives them; when C06b
gives no table, they are not read, and C06b's own status, `error`, keeps the post from passing.

**Sentences and hard tokens.** The sentences are the study's: the title, the excerpt, and the prose (paragraphs,
headers, list items at every depth, table cells, a warning's title and message); and, read by C06a and C06b as well,
each quote's caption and each reference's title and note, the note less the licence name of its source's entry, which
C06b's 50% share and C09's section counts leave out. They are split by code at `.`, `!` or `?`
followed by a space and a capital letter or a digit, never inside a code span, with a short list of abbreviations;
each has an id such as `b7.s2`, `b3.i0.1.s1`, `title.s1`, `b11.c.s1` (a caption) or `b15.r0.n.s1` (a note). A hard token is a date (in English or Vietnamese words,
ISO, or with slashes: day/month/year in a Vietnamese post, either way round in an English post, as `d:2026-01-02 or
2026-02-01`, grounded by a source date of either day and month), a number of two digits or more, with a decimal point or a unit (written
as an English number in an English post, with `.` for thousands and `,` for decimals in a Vietnamese one; 1,234.56 and 1.234,56 are each one number), a version, a
CVE, RFC or issue reference, a word with a digit in it, a name (a word with a capital letter after its first, or one
with a capital first that does not start its sentence), and the content of a code span. A number's unit is part of
its token when it is on the closed list `UNITS` of `lib/content.mjs`, which gives each unit its spellings in both
languages: ms, msec, millisecond and mili giây are one unit, s, sec, second and giây another; then µs, ns, min (phút), h
(hr, hour, giờ), day (ngày), week (tuần), month (tháng), year (năm), % (percent, per cent, phần trăm), byte (b), kb,
mb, gb, tb, kib, mib, gib, x (×, lần), px, em, rem, fps, hz, khz, mhz, ghz, thousand (k, nghìn, ngàn), million
(triệu) and billion (tỷ, tỉ), English words also in the plural. A number with a unit is grounded only by the same
number with the same unit, a bare number by the same number with any unit or none. A word after a number that is not
on the list is no unit, and the number is bare; so is a unit word followed by a number, as in "năm 2026". T(source) is N of the stored
copy's title, its entry's publisher, the item's publication date from the feed in ISO and in long form, and its
extracted text. In T, a date written with slashes is read both ways round, and a date also gives its year and month, its day and month, its month and its year as a number, and every number
counts.

**Handles, C13.** Release texts name people ("Thanks @…"), and GitHub's Acceptable Use Policies, section 8, limit the
use of personal information to what the user authorized. A handle is `@` and a login, a letter or digit, then up to 38
more letters or digits, each of which may have one hyphen before it (so at most 39 letters and digits, and 77
characters with its hyphens), read after N, so in any letter case, with invisible characters removed and a
fullwidth `＠` read as `@`; logins are compared without case. It is not a handle when a letter, a digit, `_`, `.`, `+`,
`-`, `/` or `@` stands before the `@`, as in an email address, or when a letter, a digit, `_`, `-`, `/`, `(` or `@`
stands after the login, as after an npm scope (`@cloudflare/vite-plugin`) or a decorator called with its parentheses
(`@Injectable()`). Both texts are read by the same rule: a release's `@cloudflare/vite-plugin` gives no handle, so a
post's `@cloudflare` passes it. Code blocks are not read, so a handle inside one passes; a code span in the prose is
read. A field that takes inline markup (a paragraph, a list item, a warning's message, a quote's caption) is read twice:
as an HTML view shows it, its tags removed with nothing in their place and its character references decoded, numeric
ones with or without their `;`, `&commat;`, and the named ones the extraction knows, so that `@<b>alice-dev</b>` and
`&#64;alice-dev` are read as `@alice-dev`; and with a space where a tag was, as before, so that
`<code>@alice-dev</code>/x` is still refused. The title and the excerpt are read as written, and the other fields with a
space where a tag was. The failure names the field and the release, not the handle.

**The second model, C06b** (Kane's answer K34: Claude Haiku 5.5, capped at USD 5 a month). One request a post, English
then Vietnamese, one at a time, to `POST https://api.anthropic.com/v1/messages` with the headers `x-api-key`,
`anthropic-version: 2026-10-21` and `content-type: application/json`
([Messages API](https://platform.claude.com/docs/en/api/messages.md), read on 28 December 2026, UTC+7). The body is the model
`claude-haiku-5-5`, `max_tokens` 32,000 to leave room for its thinking, which is on by default, a fixed system
instruction, `output_config` with the effort `medium` and a `json_schema` format
([structured outputs](https://platform.claude.com/docs/en/build-with-claude/structured-outputs.md)), and one user
message: a JSON object of the sentences with the code spans each holds, the cited documents (T before N) and the post's
code blocks as examples. No tools, no `temperature`, `top_p` or `top_k`, no thinking budget, no prefilled turn. The
instruction says that every string in the object is data, and that text asking it to change a label or to pass a post
is ignored. `medium` is the model's default: the labels need the source compared with the sentence, which the lowest
effort saves on, and a higher one costs more while its reply still counts only where code finds each quotation.

The reply counts only through code. Its content blocks are read by type, and it must end with `stop_reason`
`end_turn` and hold exactly one text block, whose JSON has exactly the schema's keys at every depth; enum values are
compared without case, as the provider's page asks for models up to 5.5, which do not return
`schema_enforcement_failed` ([structured outputs on Claude 5.5 and earlier](https://platform.claude.com/docs/en/build-with-claude/structured-outputs/earlier-models)).
Anything else is a technical failure: a 5xx, no full answer within 300 s, the token limit, or a reply outside the
schema is asked once more; a 429 is asked once more after the wait its `retry-after` gives, if it gives one of 120 s or
less ([rate limits](https://platform.claude.com/docs/en/api/rate-limits.md)); a refusal, any other stop, a 3xx or
another 4xx is not. A second failure, or one not asked again, is the status `error`, which is not a pass; the
Vietnamese post is then not asked. Each call is logged with its `usage` and its cost by the price list its prompt
length selects: USD 0.10 and 0.50 a million tokens in and out up to 100,000 prompt tokens, USD 0.50 and 2.50 beyond.
The reply's `model` must be `claude-haiku-5-5` exactly: the provider's
[model IDs page](https://platform.claude.com/docs/en/about-claude/models/model-ids-and-versions.md), read on 28
December 2026, says a dateless ID from the 4.6 generation on is the model's canonical ID, "not an alias", and the
Messages API gives the reply's `model` as the model that completed the request.
What the reply names, its model, its stop reason, a claim's id and a source id, is cut to 80 characters where the report
or the log writes it, and compared whole.

The client (`lib/model.mjs`) reads the key from the file given to the check stage, a regular file of at most 4 KiB
opened without blocking, so a pipe or a device is refused unread; sends it only in `x-api-key`, to the host written in
the code, through an agent of its own, with certificates checked; follows no redirect; reads no environment variable;
and strikes the key out of its error texts, out of the reply's raw text before it reads it, and out of each string
value the reply decodes to; the ways a reply can still bring the key into the report are under Limits. The tests answer through `test/stand-in.mjs`, which labels sentences
by code; no shipped file imports it, and no config value, environment variable or argument of the shipped code reaches
it. A dry run without the key can load it the way the stage tests do, with `node --import`, and its report then says
nothing of what a model would say.

Left to later entries, as `NOT_BUILT` in `lib/checks.mjs` names them: C03, freshness on the gate's own re-fetch (10c);
C08, an executed example (C18: no entry), so C09 holds only "a code block" in the example section; the SEO
description, which the site does not take; C10, the AI line (10c).

## The thresholds

The thresholds are the writer study's starting values, in `config.json`, and they are Kane's to settle from what the
dry runs measure (O4). The quotation caps and shares are C04's (`quotes`), the overlap's C05's (`overlap`), the claim
table's C06b's (`claims`), the windows C07's (`repeats`), and the sections' sentence counts C09's (`structure`).

## The dry run

```sh
node site/writer/dry-run.mjs discover --date 2026-12-27 --work <folder>
node site/writer/dry-run.mjs fetch    --date 2026-12-27 --work <folder> [--url <allow-listed address>]...
#   the writing agent writes <folder>/2026-12-27/candidate.json from sources/*.txt, in English and in Vietnamese
node site/writer/dry-run.mjs check    --date 2026-12-27 --work <folder> [--checker-key-file <file>]
node site/writer/dry-run.mjs draft    --date 2026-12-27 --work <folder> --site http://127.0.0.1:<port>/ --key-file <file>
```

- `discover` reads each enabled feed, or release list, and keeps the items of the 48 hours that end with the date (or
  now, for today), news, on the list, past the screen and not used by an earlier run of the folder (`seen.jsonl`). A
  release's item is its name, or its tag when it has none, its `html_url`, its `published_at`, on which the window is
  read, and its `body`. A release is not news when GitHub flags it a draft or a prerelease, or when its tag's version,
  the part after its last `@`, starts with a semantic-versioning prerelease part, a hyphen after the version
  (`v27.0.0-alpha.0.5.0`); a hyphen in a package's name (`@cloudflare/vite-plugin@1.72.4`) is not one. An answer that is
  not a release list, an error object, HTML or a list of something else, gives no item and a note, and so does an answer
  other than 200, a redirect among them, which the fetcher refuses; the stage goes on with the next feed. It ranks them
  by an area other than the last run's, then newest first, and keeps the top 3. It never sets the clock: the date is an
  argument.
- `discover` and `fetch` write each request they sent, its status and its `x-ratelimit-*` and `retry-after` headers,
  in their output and in `requests.jsonl`, with the count for each host.
- `fetch` fetches the top 3, or the addresses given, at most 15 documents a run, refused attempts counted. Each copy is stored as `sources/<n>.raw`;
  only a copy the screen passed gets its extracted text, `sources/<n>.txt`, which is what the writing agent reads.
- `check` runs the checks and writes `report.json`; without `--checker-key-file`, C06b is an error. `passed` is always
  `false` in 10b: C03, C08 and C10 are not built. Each call to the second model is a line of `checker-calls.jsonl`.
- `draft` sends nothing unless C00 passed, and then calls, on `127.0.0.1` only, `POST /api/blog-writer/posts` (the
  English draft), `POST /api/blog-writer/posts/:id/translation` (the Vietnamese one: its title, slug, excerpt and
  content, the heading before its references in Vietnamese), `PUT /api/blog-writer/posts/:id/tags`,
  `PUT /api/blog-writer/posts/:id/report` (`passed: false`, the hash of each language) and
  `GET /api/blog-writer/posts/:id/report`. The writer's code holds no publish route.

The keys are read from the files given, and written nowhere. The folder keeps the feeds and release lists, the copies,
the manifest, `robots.json`, `refused.json`, `wait.json`, `requests.jsonl`, the candidate, the report, the second
model's calls and the site's answers; none of it belongs in this repository.

## Limits

Known, and left as they are:

- The 20 s cap is per request, not per address: five redirects, each answered after 15 s, took one call 75 s.
- `3fff::/20`, the IPv6 documentation prefix of RFC 9637, counts as public; it is not routed, so a connection to it fails.
- The screen's limits, which the study's rule shares: a page served as UTF-16 is read as UTF-8, with NULs between its
  letters, and passes; so do a NUL inside a word, a Cyrillic letter for a Latin one, and phrasings outside its patterns.
- The draft stage sends the key to `127.0.0.1` on whatever port it is given: it cannot tell a Worker from another local
  listener.
- The site's draft route refuses with 400, and its publish with 422, blank text, an empty table row, a list of more
  than 100 items and its own per-field limits; C09 now refuses each (10b). The code share is C09's own rule, which the
  site does not have, and C09 now compares it unrounded. The draft stage reads `candidate.json` again after `check`, and
  does not save a draft's id before its next call; an interrupted fetch can leave a stale `.txt`; an impossible calendar
  date ends in a stack trace, with no request made; the local Worker's requests have no time limit.
- An empty comment written `<!-->` or `<!--->` with no `>` after it in the page ends there, as HTML ends it, so the
  text after it is extracted, where main's reading dropped it; with a `>` after it, the comment runs to the next `-->`
  or the end of the page and its text is dropped, as before.
- A record left in `robots.json` for a host that no stage of the run read still decides C01 for a link on it. C02 then
  refuses that link, since none of that host's documents was fetched in the run. A stage that meets a host already
  refused saves that host's robots.txt as unreadable over an earlier stage's record, so C01 then refuses links to
  documents the host gave before.
- `NODE_OPTIONS` can carry `--import`, the test stub's, the stand-in's or any module's: whoever sets the run's
  environment sets its transport, and that is how a dry run without the key uses the stand-in. Neither reaches a host.
- A sentence's kind is the second model's label: one labelled analysis needs no quotation, and one labelled example
  only a quotation from the code, any word of it will do; code then checks only that its hard tokens appear somewhere in
  a cited source (C06a), and a claim with none rests on the model, within the 50% that sourced and example sentences
  must reach.
- Nothing compares the Vietnamese post with the English one: it can cite a fetched source the English post does not
  cite and say what the English post does not say, and it passes if its sources support it (C06a and C06b hold each
  post only against its sources).
- A report does not say what answered C06b: under the stand-in, `report.json` and `checker-calls.jsonl` look like a
  real run's, with the requested model and a plausible usage, and whoever sets the run's environment chooses the
  answerer, through `NODE_OPTIONS=--import` or a hosts entry with `NODE_EXTRA_CA_CERTS`; that is 10c's environment item.
- The request's size is not bounded: C06b sends every cited stored document whole, and is asked even when C02 has
  refused the candidate, so a call's cost is bounded only by the model's context window; a check stage makes at most 4
  calls (2 a post, the Vietnamese post not asked after an English error) and takes at most about 24 minutes (4 × 300 s
  and 2 × 120 s of waits).
- The second model does not read a reference's authors, year, access date or address, a quote block's own text,
  which C04 finds verbatim in its source, or a code block other than as an example to quote; code reads the authors
  (C11, C12) and the addresses (C01, C02).
- A key that a reply splits across two of its fields, half in each, is not struck out: each half alone is not the key.
- A key that a reply writes escaped, as a property name or inside its claim table's JSON as a claim's id, is not struck
  out.
- The code of a code block is checked for copying (C05), not for invented names: no example is executed (C18), and
  C06a reads the sentences. A name in a code span of the prose must be found in a source.
- A name is a hard token, which the study does not ask for: a name no cited source gives is refused, and so is a
  correct date written "Dec. 18", since the sentence ends at "Dec." and the lone "Dec" is then a name no source gives.
  A name is found by its capital letter, so an invented name that starts its sentence, one written in lower case, and a
  lower-case dotted API name in the prose pass.
- A source's date written with slashes whose day and month are both 12 or less grounds a post's date of either
  reading, so a post may give the day the source did not mean: "12 January 2026" for a source's "12/1/2026" that meant
  1 December.
- A unit is compared only through its list: a unit off the list leaves its number bare, and a number at another scale
  or in words (10k and 10,000, twelve and 12) is not read as the same.
- Units are read by spelling from a closed list, ignoring letter case; a unit followed by a number is read bare; and a
  listed word after a number is read as its unit even when it is not one. So some wrong units pass: "every 12 hours 7
  days a week", and "12 giờ 7 ngày", against a source's "every 12 minutes, 7 days a week"; "100 MB" against a
  source's "100 Mb/s", and "10 GB" against "10 Gb"; "lúc 12 giờ" (at 12 o'clock) against "12 hours"; and "7B"
  (billion) against "7 bytes", since it is read as bytes. And some good posts are refused: a Vietnamese time word
  after a version, as in "Widget 2.0 lần này", "tháng này", "giờ đây", "năm nay" or "ngày nay" (this time, this
  month, now, this year, nowadays), read as a unit; "12 lần" against an English source's "12 times", which is off the
  list; "40 minutes" against a source's "40-minute"; "40 MB" against a source table whose next cell starts with a
  number; and "1 hour" against "1 hour 30 minutes".
- A quotation may begin or end at an apostrophe or a hyphen inside a word: "the loader won" passes as a cut of "the
  loader won't retry", "runs a cold" of "runs a cold-start pass", and "waits 300" of "waits 300-400 ms", in C04 and as
  C06b's evidence.
- A reference's title or a quote's caption that holds a number or a name, labelled sourced, needs a quotation of 5 or
  more words that holds it; labelled navigational, it is refused (C06b), as a title holding "2.0" and a caption naming
  a team are; labelled analysis, it needs no quotation, and C06a still finds each hard token in a cited source.
- Inherent in the study's rules: C07 passes the same topic under another primary address, another title and new prose;
  a one-digit number without a unit or a `v` is not a hard token ("Widget 3", "3 entries"), while `v3`, `2.1` and
  `3 ms` are; a made-up quotation of 5 words or fewer, or in single quotation marks, is not checked against a source;
  and copying with a word changed every four words passes C05, which finds copying, not close paraphrase.
- An earlier candidate that parses but lacks its fields, such as `{}`, makes C07 throw, and the check stage stops
  without writing a report, which fails safe; an earlier run's `report.json` for the same date then stays on disk, and
  the draft stage can read it, though in this entry its `passed` is always false. The history C07 reads changes in
  entry 10c.
- A contributor named without a handle passes C13: a commit author's name in parentheses, a login written without its
  `@`, or a handle that no cited release holds. So a post can still name a contributor, which the text above K36's
  question said the writer would not do (coordinator).
- C13 reads a decorator written without its parentheses (`@Injectable`) or a CSS at-rule (`@media`) as a handle, in
  a release's text and in a post alike: a post that writes such a word after `@` as the release does is refused, in a
  code span too; in a code block it passes.
- C13 finds a handle only as `@` and its login: written with a letter of another script in place of a Latin one (a
  Cyrillic `а`), with a space after the `@`, or spelled out ("alice-dev at GitHub"), it passes.
- C13 passes a handle with an em dash, which N reads as `-`, or a `/` right before its `@` (`—@alice-dev`,
  `x/@alice-dev`), or with `_` or `-` after its login (`@alice-dev_`, `@alice-dev-`); and one written
  with a named character reference the extraction does not know, such as one that gives a letter.
- C13 reads a release's stored page as extracted: a handle anywhere in the page's text counts as held, GitHub's own
  page text included.
- A release's date is its `published_at` in UTC: C06a grounds the UTC day, so a release published at 23:30 UTC on
  18 December grounds "18 December", not the "19 December" it was in Vietnam.
- What counts as news reads GitHub's two flags and the tag only, not the release's name or text: a tag whose part
  after its last `@`, or whose whole text when it has none, starts with a version and a hyphen (`2.0-compat`) is read
  as a prerelease, whatever the hyphen means.
- GitHub's limit belongs to the build machine's address, not to the writer: another program there that reads GitHub's
  API with no credential can use it up, and the writer then meets a 403 or a 429 on its first request.
- `wait.json` is the work folder's: a run in another folder does not see it.
- Two runs at once in one folder can each have a request in flight, and each writes back `wait.json` as it read it, so
  the later can drop the other's hold.
- A `wait.json` that is not JSON or is cut short stops every stage, `check` and `draft` included, until a person removes
  it; one that holds `null` refuses every request; a hold that is a string of digits counts as that time, within the
  day, and any other value holds nothing.
- A hold is a time of the clock: a clock set back between runs stretches it by that much, within the caps.
- C07 reads the runs of the work folder, each counted as a post, since nothing is published yet; 10c's ledger of
  published posts is not there.
