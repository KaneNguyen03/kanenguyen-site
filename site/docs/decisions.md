# Decisions

Three kinds of decision hold this repository's plan in place:

- **Kane's.** His picks from options the coordinator showed him. The quoted Vietnamese is exactly what he chose, the
  English after it is a gloss, and anything beyond his words is marked **(coordinator)**.
- **Open for Kane.** Questions only he can answer, each with the entry that waits for it. Nothing in them is in force
  until he answers.
- **The coordinator's.** Choices Kane may change. A change is recorded here, dated, before the pull request it affects
  is built.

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

His answers of 10 December 2026, to questions the coordinator asked after the plan's first review. The question is the
coordinator's wording; the choice is Kane's.

| #   | Question (the coordinator's)                          | Kane's choice                                                                  | English gloss                                                                       | Shown with the option                         |
| --- | ----------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | --------------------------------------------- |
| K10 | Can visitors register an account on the site?         | "Không, chỉ bạn có tài khoản"                                                  | No, only Kane has an account.                                                       |                                               |
| K11 | Does the blog take comments from visitors?            | "Không có bình luận"                                                           | No comments.                                                                        |                                               |
| K12 | How are blog posts addressed?                         | "Bài tiếng Anh giữ /blog/ten-bai, bản tiếng Việt ở /vi/blog/ten-bai"           | The English post keeps `/blog/<slug>`; the Vietnamese version is at `/vi/blog/<slug>`. | The five existing posts' links keep working. |
| K13 | Who wrote the five existing blog posts?               | "Có AI viết"                                                                   | AI wrote them.                                                                      | They get the AI line, like the new posts.     |
| K14 | Which author do the agent's posts show?               | "Một tên riêng cho agent, kèm dòng AI cuối bài"                                | A name of its own for the agent, with the AI line at the end of the post.           |                                               |

What the coordinator adds to these (coordinator):

- K1: "automatic check" means the checks [plan](plan.md) entries 10a to 10c define; a post that fails one stays a
  draft.
- K2: the scheduler starts the writer. It runs from its own copy of a merged commit, never from a worktree of this
  repository ([rules](rules.md#what-is-never-done-from-a-worktree)).
- K3: each public page is its own static HTML entry in the app; the framework serves the blog's data, the admin and
  sign-in ([trial findings](trial-findings.md) F19 to F24).
- K6 and K13: the line goes on the writer's posts and on the five posts already on the current site.
- K8: "the bot" is the coordinator. It merges a pull request once an independent reviewer has passed its head commit;
  builders and reviewers never merge.
- K10: no public registration, and no sign-in through an outside provider (Google, GitHub and the like).
- K11: the framework's `comments` package is stripped from the app.
- K14: he did not choose the name then; that, and what the author is, were O1, which K29, K31 and K32 answer.
- K12: one slug per post, the language taken from the path; the lists are at `/blog` and `/vi/blog`. Each language
  version has its own `<html lang>`, its own tags and reciprocal `hreflang`, with English as `x-default` (F26). The five
  existing posts keep their current slugs.

His answer of 17 December 2026 to O6, asked after he had read [the Free-plan test's
records](#the-free-plan-tests-records-17-dec-2026). The question is the coordinator's wording, as it was put to him;
the choice is Kane's.

| #   | Date        | Question (the coordinator's)              | Kane's choice | English gloss          |
| --- | ----------- | ----------------------------------------- | ------------- | ---------------------- |
| K15 | 17 Dec 2026 | "Portfolio sẽ chạy trên gói Workers nào?" | "Ở lại Free"  | Stay on the Free plan. |

The question in English: which Workers plan will the portfolio run on? What the coordinator recommended, and when
(coordinator):

- Before the test, O6 held the coordinator's recommendation: "(a) if the records show sign-ins over the CPU limit or
  the limiter or KV not working; the records themselves decide nothing", (a) being Workers Paid. The records show
  sign-ins over the CPU limit: every one of the twenty counted took more than Free's 10 ms.
- After reading the records, the coordinator recommended Free to Kane instead, for these reasons, as it gave them to
  him: no request was terminated; Cloudflare documents a tolerance for a Worker that infrequently runs over its limit;
  only Kane signs in, so a sign-in is rare; a move to Paid takes minutes and no code change.
- It did not tell him then that this went against its recommendation in O6. He was told of that row on the same day,
  after he had answered.
- When the question comes back to him: C25.

His answers of 17 December 2026 to the two questions asked before entry 6 was briefed. The question is the
coordinator's wording, as it was put to him; the choice is Kane's.

| #   | Date        | Question (the coordinator's)                                                             | Kane's choice              | English gloss                                                     |
| --- | ----------- | ---------------------------------------------------------------------------------------- | -------------------------- | ----------------------------------------------------------------- |
| K16 | 17 Dec 2026 | "Trang portfolio mới lấy font từ đâu?"                                                   | "Đặt font ngay trong site" | The fonts are served from the site itself, not from Google Fonts. |
| K17 | 17 Dec 2026 | "Phần references có email của hai người tham chiếu: đưa lên repo công khai mới thế nào?" | "Bỏ hẳn phần references"   | The references part is left out altogether.                       |

The questions in English: where does the new portfolio get its fonts from? The references part holds two referees'
email addresses: how does it go into the new public repository? Both were asked on the project's tracking item on 17
December 2026, with these options; the recommendation was the coordinator's:

| #   | Options shown                                                                                                                                                | Recommended |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| K16 | (a) from the site itself; (b) keep Google Fonts                                                                                                              | (a)         |
| K17 | (a) leave the part out altogether; (b) keep the names and titles and leave out the addresses; (c) keep it as it is, because the referees agreed to be public | (a)         |

What the coordinator adds (coordinator):

- K16 answers O10, which asked it of the framework's pages and recommended (a), the site itself. The question as put
  to him names the portfolio, so it covers every page the site serves, Kane's and the framework's. How: plan entry
  6a. The one exception, the admin's Appearance pages: C26.
- K17: no referee's name, position or address enters this repository, its history, a pull request or a built page.
  How: plan entries 6a and 7b. The question had been recorded as a condition of entry 6, not as a row of Open for
  Kane, so rule 1 of [questions for Kane](rules.md#questions-for-kane) was skipped for it; its options are above.

His answer of 18 December 2026 to the question asked after the independent review of entry 6a found, in its Note N4,
other people's details in seven of the project pictures 6a copied
([the review](https://github.com/KaneNguyen03/kanenguyen-site/pull/7#pullrequestreview-6402636971)). The question is
the coordinator's wording, as it was put to him; the choice is Kane's.

| #   | Date        | Question (the coordinator's)                                                        | Kane's choice      | English gloss    |
| --- | ----------- | ----------------------------------------------------------------------------------- | ------------------ | ---------------- |
| K18 | 18 Dec 2026 | "Bảy ảnh dự án có chi tiết của người khác: xử lý thế nào trước khi trang mới lên?"  | "Làm mờ hoặc thay" | Blur or replace. |

The question in English: seven project pictures hold other people's details: what happens to them before the new
site goes live? It was asked on the project's tracking item on 18 December 2026, with these options; the
recommendation was the coordinator's:

| #   | Options shown                                                                                                                                                                                                                                                                                                                      | Recommended |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| K18 | (a) "Làm mờ hoặc thay": an agent covers the places with names, addresses and client lists in the pages entry, and he sees the pictures before the merge; (b) "Giữ nguyên": as his current site shows them, nothing changed; (c) "Bỏ các ảnh đó": the project cards use another picture or none, and he supplies replacements later | (a)         |

What the coordinator adds (coordinator):

- K18: the seven are `ipa.webp`, `fams.jpg`, `azuno.webp`, `everytalk.png`, `Claritas.webp`, `bmcms.webp` and
  `tropical-phim.webp`, in `apps/portfolio/src/kane/assets/`. How: plan entry 13. The option put the work in the pages
  entry (7a); the coordinator then made it an entry of its own, 13, so that the pages do not wait for his look. A light
  blur can be undone, so "blur" is done so that nothing can be read back: text under a solid block, a face under a
  coarse mosaic. Entry 13 cannot merge before Kane has seen each picture before and after and said yes, the option's "he
  sees the pictures before the merge": that is O11, asked once the pictures exist, and answered by K40 and K41. The
  option did not name a face; O11 asks about `tropical-phim.webp`'s too.
- "Replace": no replacement picture exists, and one would be new content of Kane's, such as a new screenshot of his
  own project. If he gives one, a `docs(plan)` pull request names it in entry 13 before that entry is built.
- The question had not been written as a row of Open for Kane first, so rule 1 of
  [questions for Kane](rules.md#questions-for-kane) was skipped for it, as for K17.
- What K18 does not reach: the pictures as they were copied stay public in this repository's history (6a's copy
  commit, `fdbaf9ad`), on his current site until 11 retires its hosting, and in that site's public repository, which
  no entry of this plan changes.

His answer of 18 December 2026 to O12, the question entry 7a waited on. The question is the coordinator's wording, as
it was put to him; the choice is Kane's.

| #   | Date        | Question (the coordinator's)                                         | Kane's choice            | English gloss                        |
| --- | ----------- | -------------------------------------------------------------------- | ------------------------ | ------------------------------------ |
| K19 | 18 Dec 2026 | "Video demo nhúng trên thẻ dự án Claritas: trang mới có giữ không?"  | "Giữ như trang hiện tại" | Keep it, as the current site has it. |

The question in English: the video demo embedded on the Claritas project card: does the new site keep it? It was asked
on the project's tracking item on 18 December 2026, with these options. The coordinator recommended none, because
nobody had watched the video:

| #   | Options shown                                                                                                                                                                                                                                                                      | Recommended |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| K19 | (a) "Giữ như trang hiện tại": the video stays embedded, and its poster is the covered picture; (b) "Bỏ video": the card shows the covered picture alone; (c) "Giữ, sau khi tôi xem lại": keep it once he, or someone he names, has watched it and found no one else's detail in it | none        |

What the coordinator adds (coordinator):

- K19 answers O12. Nobody has watched the video, before his answer or since. It may show what entry 13 covers in its
  poster, `Claritas.webp`: a company table with four companies' logos, names and street addresses.
- How: plan entry 7a embeds it as the current site does, and 13 still covers the poster. The video is not in this
  repository: the card loads it from the site that hosts it, so neither 13 nor any check here reads it.

His answers of 18 and 19 December 2026 on more three.js for the portfolio, which he had asked for on 18 December 2026:
"y nhưng mà gắn threejs vào portfolio thêm dc k? Tôi cần nó đẹp lung linh hơn ý" (yes, but can more three.js go into
the portfolio? I need it to look more dazzling). The questions are the coordinator's wording, as they were put to him;
the choices are Kane's.

| #   | Date        | Question (the coordinator's)                           | Kane's choice                      | English gloss                             |
| --- | ----------- | ------------------------------------------------------ | ---------------------------------- | ----------------------------------------- |
| K20 | 18 Dec 2026 | "Bạn muốn thêm three.js cho portfolio theo hướng nào?" | "Làm ba mẫu cho tôi chọn"          | Make three samples for me to choose from. |
| K21 | 19 Dec 2026 | "Bạn chọn hướng three.js nào cho portfolio?"           | "Gộp Lumen Stack và Depth Gallery" | Combine Lumen Stack and Depth Gallery.    |

The questions in English: which way should three.js be added to the portfolio? Which three.js direction do you choose
for the portfolio? Both were asked on the project's tracking item, K20 on 18 December 2026 and K21 on 19 December 2026,
K21 once he had been shown the three samples' stills and clips, with these options. The coordinator recommended (a)
for both:

| #   | Options shown                                                                                                                                     | Recommended |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| K20 | (a) "Làm ba mẫu cho tôi chọn": three samples to choose from; (b) a richer hero; (c) an animated background on every page; (d) 3D project cards | (a)         |
| K21 | (a) "Gộp Lumen Stack và Depth Gallery": combine Lumen Stack and Depth Gallery; (b) Lumen Stack only; (c) Signal Field; (d) all three            | (a)         |

What the coordinator adds (coordinator):

- Only the options he picked are quoted in Vietnamese; the others are given in English, as the coordinator reported
  them.
- K20: an agent built the three samples on 18 December 2026, each as Kane's home page as `main` built it at `343f25e`
  with one direction added, outside this repository: nothing was committed, pushed or deployed. Their report,
  patches, measurements, stills and clips are in the coordinator's evidence folder on the build server, not in this
  repository; the plan names them `samples:`. The three: Lumen Stack, the hero's stack scene lit; Signal Field, a
  field of points behind the whole page; Depth Gallery, the project pictures in depth in Selected Work, on a desktop.
- K21: how: plan entries 14 (Lumen Stack) and 15a and 15b (Depth Gallery). Signal Field is not built. He was shown
  each direction alone. Nobody has built the two together, so 15b measures the pair.
- What he saw: the samples ran in a headless browser that drew WebGL in software, under three frames a second, so each
  clip is re-timed to the scene's own clock and has fewer frames than a graphics card draws; the clips were recorded
  before the samples' last contrast fixes, which the stills show (`samples:report.md`). Nobody has seen either
  direction on a real graphics card or a phone: Kane checks it on his own devices once the site is live (11).
- Neither question had been written as a row of Open for Kane first, so rule 1 of
  [questions for Kane](rules.md#questions-for-kane) was skipped for them, as for K17 and K18.

His answers of 24 December 2026 to O2, O3, O13, O14 and O16, the questions entries 8c and 8d waited on. The questions
are the coordinator's wording, as they were put to him; the choices are Kane's.

| #   | Date        | Question (the coordinator's)                                                                            | Kane's choice                | English gloss                                   |
| --- | ----------- | ------------------------------------------------------------------------------------------------------- | ---------------------------- | ----------------------------------------------- |
| K22 | 24 Dec 2026 | "Dòng ghi chú AI trên mỗi bài blog: dùng câu nháp của tôi, hay bạn tự viết câu khác?"                   | "Dùng câu nháp"              | Use the draft.                                  |
| K23 | 24 Dec 2026 | "Năm bài blog cũ sẽ ghi tác giả là ai?"                                                                 | "Kane"                       | Kane.                                           |
| K24 | 24 Dec 2026 | "Liên kết trong bài do AI viết có gắn nhãn báo máy tìm kiếm rằng site không bảo chứng cho chúng không?" | "Có, gắn nhãn"               | Yes, label them.                                |
| K25 | 24 Dec 2026 | "Các trang tag, tác giả, lưu trữ của framework dưới địa chỉ blog có cho khách xem không?"               | "Không, trả 404"             | No, answer 404.                                 |
| K26 | 24 Dec 2026 | "Năm bài blog cũ ghi dòng AI nào?"                                                                      | "Câu ngắn, không nhắc nguồn" | The short line, which does not mention sources. |

The questions in English: the AI note on each blog post: use my draft, or do you write another sentence yourself? Whom
do the five old blog posts name as their author? Do links in posts AI wrote get a label telling search engines that the
site does not vouch for them? Do visitors see the framework's tag, author and archive pages under the blog's address?
Which AI line do the five old blog posts carry? He answered on the project's tracking item, which records K22 to K25 at
01:12 and K26 at 02:28 on 24 December 2026, UTC+7. Beside the first four questions, the item gave the Vietnamese draft
of the AI line in full, said that an English sentence of the same meaning goes with it, and said "Câu phải đúng sự thật"
(the sentence must be true). For K25 it named five kinds of page: "các trang tag, tác giả, lưu trữ, chuyên mục và loạt
bài" (the tag, author, archive, category and series pages). It showed no `rel` value. What it said beside K26's question
is in K26's note below. The options, each label and its detail quoted as the item showed them, with an English gloss
after each; the recommendation was the coordinator's:

| #   | Options shown                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Recommended |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| K22 | (a) "Dùng câu nháp" ("Câu tiếng Việt và tiếng Anh như trong phần giải thích ở trên."): use the draft, the Vietnamese and English sentences as in the explanation above; (b) "Tôi tự viết" ("Bạn gõ câu của bạn vào ô trả lời, cả tiếng Việt và tiếng Anh."): I write it myself, typed into the answer box, in Vietnamese and English                                                                                                                                                                                                                                                                                              | (a)         |
| K23 | (a) "Kane" ("Ghi tên bạn, kèm dòng ghi chú AI."): his name, with the AI note line; (b) "Tên của agent" ("Cùng tên với các bài agent sẽ viết sau này; tên đó bạn chưa chọn."): the agent's name, the same as on the posts the agent will write, a name he has not chosen yet; (c) "Không ghi tác giả" ("Bài chỉ có dòng ghi chú AI."): no author, the post has the AI note line only                                                                                                                                                                                                                                               | none        |
| K24 | (a) "Có, gắn nhãn" ("Áp cho mọi liên kết trong thân bài."): yes, label them, on every link in the post's body; (b) "Không, để như hiện tại" ("Liên kết bình thường, như site đang hiển thị."): no, leave them as they are, ordinary links as the site shows them now                                                                                                                                                                                                                                                                                                                                                              | (a)         |
| K25 | (a) "Không, trả 404" ("Cho tới khi chúng có giao diện của bạn."): no, answer 404, until they have his look; (b) "Có, để như hiện tại" ("Khách thấy khung của framework và liên kết đăng nhập."): yes, leave them as they are, where visitors see the framework's shell and a link to sign in                                                                                                                                                                                                                                                                                                                                      | (a)         |
| K26 | (a) "Câu ngắn, không nhắc nguồn" ("Bài này do AI viết." và "Written by AI." Không nói gì về nguồn hay kiểm tra.): a short line that does not mention sources, "Bài này do AI viết." and "Written by AI.", saying nothing of sources or checks; (b) "Tôi tự viết" ("Bạn gõ câu của bạn vào ô trả lời, cả tiếng Việt và tiếng Anh."): I write it myself, typed into the answer box, in Vietnamese and English; (c) "Giữ câu nháp" ("Năm bài sẽ ghi có nguồn và đã qua kiểm tra tự động, dù thực tế không có."): keep the draft, so the five posts would say they have sources and went through automatic checks, though they do not | (a)         |

What the coordinator adds (coordinator):

- K22 answers O2: the draft, which the coordinator had recommended, with the condition O2 held: "It must be true".
  The framework's strongest preset would not be: it says "reviewed by a human editor"
  (`packages/ottarenderer/src/components/Disclosure.tsx:26`). In English: "Written by AI from these sources and
  published after automatic checks, without a human review: …"; in Vietnamese: "Bài này do AI viết từ các nguồn sau
  và được đăng sau khi qua các bước kiểm tra tự động, chưa qua người duyệt: …". The sources the post cites follow the
  colon. The draft's words are for the writer's posts: plan entry 10c, and 9a checks them again at publish. The five
  existing posts carry K26's line instead: they cite no source and went through no automatic check, so there the
  draft would not be true ([the re-review of #23](https://github.com/KaneNguyen03/kanenguyen-site/pull/23#pullrequestreview-6485467088), S1).
- K23 answers O3 with its option (a): the five existing posts show Kane as their author. Their AI line (K13) is
  K26's. The coordinator had recommended none. How: plan entry 8c.
- K24 answers O13 with its option (a), which the coordinator had recommended. His answer names no value, and the item
  showed none; the values are O13's option (a)'s, as the row held it: every link in a post's body carries
  `rel="ugc nofollow noopener"`, the renderer's own switch for content the site does not vouch for
  (`packages/ottarenderer/src/OttaRenderer.tsx:21-25`). How: plan entry 8c.
- K25 answers O14 with its option (a), which the coordinator had recommended: the framework's own blog pages answer
  Kane's 404. The question as put to him names the tag, author and archive pages; the text beside it named all five
  kinds, the category and series pages too, as O14 did, at the six addresses entry 8d lists. How: plan entry 8d.
- K26 answers O16, open only in [#23](https://github.com/KaneNguyen03/kanenguyen-site/pull/23)'s commit `c3130c5b`,
  with its option (a), which the coordinator had recommended. The five existing posts end with
  "Written by AI." in English and "Bài này do AI viết." in Vietnamese: his words to the letter, from the option he
  picked. Nothing follows them: no colon, no sources. How the question arose: the draft K22 took was the
  coordinator's, written for the writer's posts, and did not fit these five. It says a post was written from the
  sources it names and published after automatic checks; these five cite no source and went through no automatic
  check ([the re-review of #23](https://github.com/KaneNguyen03/kanenguyen-site/pull/23#pullrequestreview-6485467088), S1). The text beside the question told him so: the draft would be untrue on
  them, under his name; it was the coordinator's mistake, found by the independent reviewer of #23; the writer's
  posts keep the draft he picked; and only 8c waits for this answer. How: plan entry 8c.

His answer of 24 December 2026 to the question of which Mermaid version entry 8c takes. The question is the
coordinator's wording, as it was put to him; the answer is Kane's, in his own words, and it is neither option.

| #   | Date        | Question (the coordinator's)                           | Kane's choice                                       | English gloss                                                 |
| --- | ----------- | ------------------------------------------------------ | --------------------------------------------------- | ------------------------------------------------------------- |
| K27 | 24 Dec 2026 | "Site mới dùng Mermaid bản nào để vẽ sơ đồ trong bài?" | "Bỏ mermaid đổi qua dùng skills design diagram nhé" | Drop mermaid, switch over to using the design diagram skills. |

The question in English: which Mermaid version does the new site use to draw the diagrams in its posts? It was asked on
the project's tracking item because 11.16.0, the version 8c named, has five security advisories that 11.16.1 patches.
He answered there at 09:48 on 24 December 2026, UTC+7. The options, each label and its detail quoted as the item showed
them, with an English gloss after each; the recommendation was the coordinator's:

| #   | Options shown                                                                                                                                                                                                                                                                                                                                                                                                            | Recommended |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| K27 | (a) "11.16.1, bản đã vá" ("Bản vá của đúng dòng 11.16, cùng cách dùng. Vá cả năm cảnh báo."): 11.16.1, the patched version, the patch of the same 11.16 line, used the same way, which patches all five advisories; (b) "Giữ 11.16.0 như kế hoạch" ("Giống site hiện tại. Chỉ dựa vào lớp chặn riêng của site."): keep 11.16.0, as the plan has it, like the current site, relying only on the site's own blocking layer | (a)         |

What the coordinator adds (coordinator):

- K27 chose neither option shown: he typed his own words in place of a pick. They replace C9, the coordinator's choice
  that Mermaid draws a post's diagrams in the reader's browser, which is retired; and they close the Mermaid version
  question without a version, since the site takes no Mermaid. The question had not been written as a row of Open for
  Kane first, so rule 1 of [questions for Kane](rules.md#questions-for-kane) was skipped for it, as for K17, K18, K20
  and K21.
- "skills design diagram" is, as the coordinator's notes record, the agent skill installed on Kane's machines on 8
  December 2026: the plugin `diagram-design` of
  [`cathrynlavery/diagram-design`](https://github.com/cathrynlavery/diagram-design), MIT. By its own description it
  draws a diagram as one self-contained HTML file with inline SVG, in a brand's palette and fonts, with no script, and
  exports SVG or PNG. It is a tool an agent runs while it writes; nothing of it runs on the site.
- How the coordinator reads his words. It told him this reading on the tracking item and asked him to correct it;
  until he does, the plan follows it:
  - A diagram is a static picture, drawn ahead with the diagram-design skill and placed in the site; the page runs no
    diagram library (coordinator).
  - Three of the five old posts have a diagram, and those three are redrawn, each in light and dark, in English and in
    Vietnamese (coordinator).
  - The agent that writes posts later draws its diagrams with the same skill (coordinator).
  - A diagram does not call Google Fonts, because he decided the fonts are served from the site (K16) (coordinator).
  - A plan change comes first, then 8c again, and the coordinator shows him the three new diagrams before the merge
    (coordinator).
- Not put to him, and the coordinator's own: the site gains no package for diagrams; a diagram is shown as a picture,
  never as markup put into the page, so nothing inside its file runs on the post; and a diagram fetches nothing from
  any other host. Plan entry 8c holds each and says whose it is. How a picture the writer draws would reach the site
  was O18, which K30 answers: the writer's posts carry no diagram (coordinator).
- How: plan entry 8c, which could not merge before O17, Kane's look at its diagrams (answered: K28); and for the
  writer, O18 (answered: K30).

His answer of 24 December 2026 to O17, the question entry 8c waited on, given in two looks at its diagrams. The
questions are the coordinator's wording, as they were put to him; the choices are Kane's.

| #   | Date        | Question (the coordinator's)                                                                                                                | Kane's choice                                                                                       | English gloss                                                                     |
| --- | ----------- | ------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| K28 | 24 Dec 2026 | At 13:25: "Mười hai sơ đồ vẽ lại này có được lên trang của bạn không?" At 14:29: "Sơ đồ trong bài viết hiện trên máy tính theo cách nào?" | At 13:25: "Được, nhưng sửa cách hiện trên máy tính". At 14:29: "Cách 2 bây giờ, bản ngang làm sau" | Yes, but fix how they show on a computer. Then: way 2 now, the wide version later. |

The questions in English: may these twelve redrawn diagrams go on your site? Which way do the diagrams in a post show
on a computer? He answered both on the project's tracking item, at 13:25 and at 14:29 on 24 December 2026, UTC+7. The
options, each label and its detail quoted as the item showed them, with an English gloss after each; the
recommendation was the coordinator's:

| #          | Options shown | Recommended |
| ---------- | ------------- | ----------- |
| K28, 13:25 | (a) "Được, nhưng sửa cách hiện trên máy tính" ("Trên màn hình lớn hình to hơn hoặc căn giữa, nội dung giữ nguyên; tôi đưa bạn xem lại trước khi review"): yes, but fix how they show on a computer, the picture larger or centred on a large screen, the content kept, and the coordinator shows it to him again before the review; (b) "Được, cả mười hai như ảnh" ("PR vào review độc lập ngay, không đổi gì"): yes, all twelve as in the pictures, the pull request going to the independent review at once, nothing changed; (c) "Cần đổi chỗ khác" ("Bạn ghi sơ đồ nào, sáng hay tối, tiếng nào, và đổi gì"): something else needs changing, and he writes which diagram, light or dark, which language, and what changes; (d) "Không dùng hình nào" ("Ba bài chỉ hiện danh sách các phần, như hai bài không có sơ đồ"): use none of the pictures, the three posts showing only their list of parts, like the two posts without a diagram | (a) |
| K28, 14:29 | (a) "Cách 2 bây giờ, bản ngang làm sau" ("To hơn 1,25 lần ngay trong PR này; bản vẽ ngang cho máy tính thành một mục riêng của kế hoạch, không chặn việc khác"): way 2 now, the wide version later, 1.25 times larger in this very pull request, and the wide drawing for a computer an entry of its own in the plan, holding up no other work; (b) "Cách 1, giữ như đang có" ("Căn giữa, giữ kích thước; vào review ngay; không làm bản ngang"): way 1, keep it as it is, centred at its size, to the review at once, no wide version; (c) "Cách 2, không làm bản ngang" ("To hơn 1,25 lần; thêm một commit nhỏ rồi review"): way 2, no wide version, 1.25 times larger, one more small commit and then the review; (d) "Cách 3 ngay trong PR này" ("Bản vẽ ngang cho cả ba bài trước khi merge; phải sửa kế hoạch, vẽ thêm 12 hình và bạn xem lại; các bước sau của blog chờ theo"): way 3 in this very pull request, the wide drawing for all three posts before the merge, which needs a plan change, twelve more pictures and his look again, while the blog's later steps wait | (a) |

What the coordinator adds (coordinator):

- K28 answers O17 in two looks: the second came before the review, as the option he picked at the first said ("tôi
  đưa bạn xem lại trước khi review"). He gave no reason for either choice. The recommendations and the words beside
  each option were the coordinator's.
- What he was shown at the first look: nine pictures, which held the 24 captures of
  [#28](https://github.com/KaneNguyen03/kanenguyen-site/pull/28)'s head `ac21fcd1` (the three posts, in English and in
  Vietnamese, light and dark, at 1440 and at 390 px), each beside the old Mermaid diagram of the same post, theme,
  language and width. The old ones came from the first build of 8c, with Mermaid and the current site's theme values,
  not from the running site, and he was told so.
- What he was shown at the second look: six pictures of three ways a diagram could show on a desktop. Way 1, the
  picture centred at its drawn size, as #28's head `acf1778c` had it: all twelve at 1440 px, and the NestJS post at 768
  and 1024 px. Way 2, the picture centred and 1.25 times larger from 768 px up: the three posts in English, light and
  dark, at 1440 px, from a stylesheet not yet committed. Way 3, a separate wide drawing for the desktop column: a mock
  of the NestJS post alone, in English, light and dark, at 1440 px, never committed and not in this repository.
- What he was not shown before he answered: way 2 in Vietnamese, and at 768 and 1024 px; way 3 for the other two
  posts, in Vietnamese, or at any other width.
- What followed is the coordinator's, not his (coordinator). Way 2 was committed as #28's head `a17be069`: one rule in
  the post page's stylesheet, 437 px wide from 768 px up, centred. The six captures he saw were taken again from that
  head and compared, hash for hash, with the ones he saw: equal. Way 2 in Vietnamese and at 768 and 1024 px the
  coordinator looked at from that head and posted on the item for him to see, without a question. At 390 px nothing
  changed from the first look, and the twelve drawn files are byte for byte those of the first look.
- His answer covers the head `a17be069`. A merge of `main` into that branch made by GitHub's update that changes
  nothing under `apps/portfolio/` or `packages/` leaves the twelve files and the page as he saw them. After any other
  merge, the six captures he chose from are taken again from the merged head and compared with the ones he saw, hash
  for hash, before the review counts them as seen; if one differs, 8c's "Waits for Kane" applies.
- O17, as the row held it, had three options, not the item's four: (a) yes, all twelve as shown; (b) a change, named
  by diagram, theme and language (a box, a word, a colour, the layout), made on the same branch and shown to him again;
  (c) none of them: the three posts show their list of parts alone, as the two posts without a diagram do. Its
  recommendation was none beyond showing them.
- In the same answer as the first look he was asked "Đóng pull request cũ dựng bằng Mermaid, nay đã có bản thay thế?"
  (close the old pull request built with Mermaid, now that it has a replacement?), with the options "Đóng" ("Tôi đóng
  trên GitHub, không viết bình luận": close, on GitHub, with no comment), recommended, and "Để mở" ("Giữ tới khi bản mới
  merge": leave it open until the new one merges), and he chose "Đóng", so the coordinator closed
  [#26](https://github.com/KaneNguyen03/kanenguyen-site/pull/26) the same hour.
- How: plan entry 8c, which shows each diagram as way 2 has it; and plan entry 19, the wide drawings, which cannot
  merge before O19, his look at them (answered: K42).

His answers of 26 December 2026 to O1 and O18, the questions entries 9a, 10a and 10c waited on. The name he gave at
00:03 does not hold: K31 and K32, below, replace it. The questions are the coordinator's wording, as they were put to
him; the choices are Kane's.

| #   | Date        | Question (the coordinator's)                                                                                                                                                       | Kane's choice                                                                | English gloss                                                              |
| --- | ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| K29 | 26 Dec 2026 | Question 1: "Tác giả của bài viết tự động là một tài khoản riêng không đăng nhập được, hay chỉ là một dòng tên trên bài?" Question 2: "Tên hiển thị của tác giả tự động trên blog là gì?" | Question 1: "Tài khoản riêng, không đăng nhập được". Question 2: "Kane Nguyen" | An account of its own, which cannot sign in. Then the name: Kane Nguyen. |
| K30 | 26 Dec 2026 | "Hình sơ đồ trong bài viết tự động được đưa lên site bằng cách nào?"                                                                                                               | "Chưa có hình, tính sau"                                                     | No pictures yet; to be worked out later.                                   |

The questions in English: is the author of the automatic posts an account of its own that cannot sign in, or only a
line with a name on the post? What is the automatic author's display name on the blog? How do the diagram pictures in
the automatic posts reach the site? All three were asked on the project's tracking item, below one text, and he
answered them there at 00:03 on 26 December 2026, UTC+7. The text said that 9a needed questions 1 and 2 before it
could start and question 3 before it could merge ("Câu 1 và 2 cần có mới bắt đầu được; câu 3 cần có trước khi
merge"). On questions 1 and 2 it said "Bạn đã chốt là bài tự động không đăng dưới tài khoản của bạn" (you have settled
that the automatic posts are not published under your account), which is how entry 9a reads K14 (coordinator), and
"Cách nào thì cái tên cũng là một cài đặt, đổi được sau. Tôi chưa gợi ý tên nào: nó hiện công khai trên blog của
bạn, nên bạn tự đặt." (either way
the name is a setting, which can be changed later; I have not suggested a name: it shows publicly on your blog, so you
set it yourself). On question 3, after its three ways, it said "Hai cách sau còn kéo theo một việc: bộ kiểm hình hiện
từ chối vài thứ vô hại trong hình vẽ (ví dụ nhãn kiểu `HTTPS:443`), nên phải chốt thêm là hình bị từ chối thì vẽ lại
hay đăng bài không hình." (the last two ways bring one more thing: the picture check now refuses some harmless things
in a drawing, a label such as `HTTPS:443` for example, so it must also be settled whether a refused picture is drawn
again or the post is published without it). The options, each label and its detail quoted as the item showed them,
with an English gloss after each; the recommendation was the coordinator's:

| #               | Options shown | Recommended |
| --------------- | ------------- | ----------- |
| K29, question 1 | (a) "Tài khoản riêng, không đăng nhập được" ("một người dùng mang tên tác giả tự động, không có mật khẩu và không có cách nào đăng nhập, nên bạn vẫn là người duy nhất vào được trang quản trị. Trang quản trị và chỗ hiện tác giả của framework sẽ hiện đúng tên đó. Đây là cách kế hoạch đề xuất."): an account of its own that cannot sign in, a user bearing the automatic author's name, with no password and no way at all to sign in, so he stays the only one who can get into the admin; the admin and the framework's author display show exactly that name; the way the plan proposes; (b) "Chỉ một dòng tên" ("không tạo gì cả; bài không có tác giả trong hệ thống, chỉ mang tên ở cuối bài như năm bài của bạn đang mang tên "Kane"."): only a line with the name, nothing created, the post having no author in the system and carrying the name only at its end, as his five posts carry the name "Kane" | (a) |
| K29, question 2 | None: no option was shown, and the coordinator offered no name. | none |
| K30 | (a) "Chưa có hình, tính sau" ("bài tự động chỉ có chữ. Không đổi gì ở tài khoản Cloudflare, bộ viết bài chạy được sớm nhất. Thêm hình sau này là một mục mới."): no pictures yet, worked out later, the automatic posts having text only; nothing changes on the Cloudflare account, and the writer can run soonest; adding pictures later is a new entry; (b) "Qua pull request và deploy từng bài" ("hình nằm trong repo như hình của năm bài hiện có. Mỗi bài có hình phải chờ một pull request, một lượt review, merge và một lần deploy mới đăng được, tức là không còn tự đăng hằng ngày. Mở pull request cho từng hình là ghi lên GitHub, cần lời bạn cho phép."): through a pull request and a deploy for each post, the pictures living in the repository like those of the five existing posts; each post with a picture waits for a pull request, a review, a merge and a deploy before it can be published, so it is no longer published by itself each day; opening a pull request for each picture is a write to GitHub, which needs his permission; (c) "Lưu trên R2 của Cloudflare" ("bật lại kho R2 trên tài khoản của bạn và tạo một bucket. Kế hoạch hiện đã bỏ R2 để ở lại gói miễn phí. Đây là thay đổi tài khoản; điều kiện và chi phí bật R2 hôm nay tôi chưa kiểm lại."): stored on Cloudflare's R2, the R2 storage turned back on on his account and a bucket created; the plan has dropped R2 to stay on the free plan; this is a change to his account, and the coordinator had not checked again what turning R2 on takes and costs today | (a), on the item only |

What the coordinator adds (coordinator):

- K29 answers O1 with its option (a), which O1's row recommended, and the item too: "câu 1 chọn tài khoản riêng, theo
  kế hoạch" (question 1: the account of its own, as the plan has it). How: plan entry 9a, which writes the record as
  `apps/portfolio/db/agent-author.sql` with the name as a setting, and 27's part of the runbook, which creates it in
  production.
- `Kane Nguyen` was Kane's answer at 00:03 to the question of the name (K29). At 00:26, with K14's words in front of
  him, he chose a name of its own for the agent (K31), and at 00:29 he gave it: `Kane's AI Writer` (K32). So the
  agent's author is its own user record, named `Kane's AI Writer`, a second record with no password and no other way to
  sign in: K14 stands as he worded it, and K10 holds as the coordinator reads it, since nobody but Kane can sign in;
  the second account is his own choice (K29). `Kane Nguyen` is not the agent's name. The coordinator did not
  remind him of K14 when it first asked, and offered `Kane's AI Writer` as one of three suggestions, none checked
  against names in use (coordinator).
- A writer post is shown under the agent's name, and each still ends with the AI line the decisions already require of
  writer posts: K6, in K22's words (coordinator).
- K30 answers O18 with its option (a). O18's row recommended none: "None. Until he answers, C10 holds: the writer sends
  no images." On the item the coordinator recommended (a), as its own: "Câu 3 chọn "chưa có hình, tính sau": đó là cách
  duy nhất không đụng tài khoản của bạn và không chặn việc tự đăng, và đổi sau được." (question 3: no pictures yet,
  worked out later: the only way that does not touch his account and does not hold up the publishing by itself, and it
  can be changed later) (coordinator).
- "tính sau": a way for the writer's diagrams to reach the site is not planned by any entry now. If Kane asks for one
  later, it is a new entry, and first a new question for him, about his account or his GitHub, as O18's (b) and (c)
  were. Until then C10 stays as it is, the writer sends no images, and K27's reading that the writer draws its
  diagrams with the same skill has nothing to apply to (coordinator).

His answers of 26 December 2026 to two more questions on the agent's name, asked after K29 because the first question
on the name had not reminded him of K14. The questions are the coordinator's wording, as they were put to him; the
choices are Kane's.

| #   | Date        | Question (the coordinator's)                                                                        | Kane's choice                 | English gloss                     |
| --- | ----------- | --------------------------------------------------------------------------------------------------- | ----------------------------- | --------------------------------- |
| K31 | 26 Dec 2026 | "Bài do AI viết hiện tác giả là "Kane Nguyen", tức tên của chính bạn, hay một tên riêng cho agent?" | "Đặt một tên riêng cho agent" | Give the agent a name of its own. |
| K32 | 26 Dec 2026 | "Tên riêng của agent, hiện làm tác giả các bài do AI viết trên blog, là gì?"                        | "Kane's AI Writer"            | Kane's AI Writer.                 |

The questions in English: do the posts AI writes show "Kane Nguyen" as their author, that is, your own name, or a name
of its own for the agent? What is the agent's own name, shown as the author of the posts AI writes on the blog? Both
were asked on the project's tracking item, K31 at 00:22 and K32 at 00:28 on 26 December 2026, UTC+7, and he answered
there at 00:26 and at 00:29. Above K31's question the text said "Một câu cần bạn xác nhận lại, vì lúc hỏi tôi đã quên
nhắc một lựa chọn cũ của bạn." (one question needs you to confirm it again, because when I asked I forgot to remind you
of an old choice of yours), recalled K14's words, "Một tên riêng cho agent, kèm dòng AI cuối bài", said that
"Kane Nguyen" is his own name, and said "Hai lựa chọn này không khớp nhau, và lỗi là ở cách tôi hỏi: tôi không nhắc lại
lựa chọn cũ." (these two choices do not match, and the fault is in how I asked: I did not repeat the old choice). It
also said "Tên là một cài đặt, đổi bằng một dòng. Và chưa có gì công khai cho tới khi site deploy và bộ viết bài
chạy." (the name is a setting, changed with one line; and nothing is public until the site deploys and the writer
runs). Above K32's question it said "Tôi đã nhận: agent có một tên riêng, không dùng tên "Kane Nguyen"." (received: the
agent has a name of its own, not "Kane Nguyen"), that his old choice stands, and "Nó hiện công khai làm tác giả của mọi
bài do AI viết trên blog, cả trang tiếng Anh lẫn tiếng Việt, nên tên bằng tiếng Anh sẽ đọc được ở cả hai." (it shows
publicly as the author of every post AI writes on the blog, on the English and the Vietnamese pages alike, so a name in
English reads in both); "Ba nút bên dưới chỉ là gợi ý của tôi để bạn bấm cho nhanh; bạn gõ tên khác vào ô trả lời cũng
được. Tôi chưa tra xem các tên này có trùng với tên hay thương hiệu nào đang dùng không." (the three buttons below are
only my suggestions, for a quick click; you may type another name into the answer box; I have not checked whether these
names match a name or brand in use); and "Trong lúc chờ: mục 9a vẫn bắt đầu được, vì tên chỉ là một cài đặt. Nó chỉ
không merge được khi chưa có tên." (meanwhile entry 9a can still start, because the name is only a setting; it only
cannot merge without the name). The options, each label and its detail quoted as the item showed them, with an English
gloss after each; neither question carried a recommendation:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K31 | (a) "Giữ "Kane Nguyen"" ("bài AI viết hiện dưới tên bạn. Cuối mỗi bài vẫn có dòng ghi rõ là AI viết. Tài khoản vẫn là một tài khoản thứ hai, không đăng nhập được, tách khỏi tài khoản của bạn."): keep "Kane Nguyen", the posts AI writes showing under his name, each still ending with a line that says plainly AI wrote it, and the account still a second account that cannot sign in, apart from his; (b) "Đặt một tên riêng cho agent" (the text's line for it, under the label "Một tên riêng cho agent": "đúng như lựa chọn cũ. Bài AI viết hiện dưới tên đó, không phải tên bạn. Bạn gõ thẳng tên vào ô trả lời."): give the agent a name of its own, just as the old choice, the posts AI writes showing under that name, not his; he types the name straight into the answer box | none |
| K32 | (a) "Kane's AI Writer"; (b) "AI Writer"; (c) "Trợ lý viết AI": an AI writing assistant; each the coordinator's suggestion, not checked against names in use; and, as the text said, another name typed into the answer box | none |

What the coordinator adds (coordinator):

- What holds now is the note on `Kane Nguyen` under K29 and K30: the agent's author is its own user record, named
  `Kane's AI Writer`. How: plan entry 9a, where the name is a setting read from one place, and 10c.
- Neither question had been written as a row of Open for Kane first, so rule 1 of
  [questions for Kane](rules.md#questions-for-kane) was skipped for them, as for K17, K18, K20, K21 and K27.

His answer of 27 December 2026 to the first half of O4, the question entry 10a waited on. The question is the
coordinator's wording, as it was put to him; the choice is Kane's.

| #   | Date        | Question (the coordinator's)                               | Kane's choice                               | English gloss                                        |
| --- | ----------- | ---------------------------------------------------------- | ------------------------------------------- | ---------------------------------------------------- |
| K33 | 27 Dec 2026 | "Writer được lấy tin từ những nhóm nguồn nào để viết bài?" | "Chỉ nhóm 1: giấy phép mở và repo mã nguồn" | Only group 1: open licences and source repositories. |

The question in English: from which groups of sources may the writer take its news, to write its posts? It was asked
on the project's tracking item at 17:12 on 27 December 2026, UTC+7, and he answered there at 17:13. The text above it
said that 10a builds its list of sources from the answer and cannot merge without it, that the choice is his because
the posts go out under his site's name and each source has its own terms for reusing its content, and that the second
half of O4 was not asked: "Nửa sau của câu O4 (các ngưỡng kiểm tra) tôi chưa hỏi: nó cần số đo từ các lần chạy thử
của mục 10b, lúc đó tôi mới hỏi." (the second half of O4, the check thresholds, I have not asked: it needs the
measurements of 10b's trial runs, and I ask it then). It named each group's sources. The options, each a label with no
detail of its own, quoted as the item showed them, with an English gloss after each; the recommendation was the
coordinator's:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K33 | (a) "Chỉ nhóm 1: giấy phép mở và repo mã nguồn": only group 1, open licences and source repositories; (b) "Nhóm 1 và nhóm 2 (thêm nguồn chỉ dẫn link, trích ngắn)": groups 1 and 2, adding the sources that are only linked to and quoted briefly; (c) "Cả ba nhóm": all three groups | (a) |

What the coordinator adds (coordinator):

- K33 answers the first half of O4 with its option (a), which O4's row recommended ("(a) to start"), and the item too:
  "Đề xuất của tôi (chỉ là đề xuất): bắt đầu với chỉ nhóm 1. Danh sách nằm trong một file cấu hình, nên sau vài tuần
  chạy thử anh mở thêm nhóm 2 bằng một PR nhỏ là được." (my recommendation, only a recommendation: start with group 1
  only; the list is in a configuration file, so after a few weeks of trial runs he can open group 2 too with a small
  pull request).
- Group 1 is the [writer study](writer-study.md)'s "open licence" and "repository licence" sources, as its paragraph
  "Carried from the survey: sources and licence classes" lists them: under an open licence, React docs and blog,
  Cloudflare docs and changelog, web.dev and the Chrome blog, the V8 blog, the WHATWG blog, PostgreSQL release notes,
  RFC text and arXiv metadata; under a repository licence, the GitHub release feeds of TypeScript, React, NestJS,
  Vitest, Playwright, Jest, workerd, workers-sdk and Node core. No other source is in it.
- The item's groups 2 and 3 split the study's "link plus short quotation" sources in two: its group 3, the sources
  whose terms restrict automated use, held the Cloudflare blog, OpenAI and Anthropic, and its group 2 the rest of them,
  with MDN and the TC39 proposals as links only. That split is the coordinator's reading of the study's sources 9, 18
  and 29, not the study's own grouping. He chose neither of those two groups.
- How: plan entry 10a, whose allow-list holds the sources of those two classes only; every other source of the study
  stays out of it. O4 stays open for its second half, the check thresholds, which wait for the values that entry 25's
  dry runs with the real second model measure (K39).

His answer of 27 December 2026 to O8, the question entry 10b waited on before it could start. The question is the
coordinator's wording, as it was put to him; the choice is Kane's.

| #   | Date        | Question (the coordinator's)                                                          | Kane's choice                            | English gloss                              |
| --- | ----------- | ------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------ |
| K34 | 27 Dec 2026 | "Mô hình thứ hai để kiểm bài của writer là gì, với trần chi phí bao nhiêu mỗi tháng?" | "Claude Haiku 5.5, trần 5 USD mỗi tháng" | Claude Haiku 5.5, capped at USD 5 a month. |

The question in English: what is the second model that checks the writer's posts, and with what cap on its cost each
month? It was asked on the project's tracking item at 19:29 on 27 December 2026, UTC+7, and he answered there at
22:52. The text above it, given here in English as the coordinator's account of it, not as a quotation
(coordinator): the second model reads each sentence of a post and points to the part of a source the sentence rests
on, and code then checks each quotation it gives; the blog-job study prices the whole daily job at about USD 0.26 a
month on that model; and this needs an API key of Kane's with a spending cap, which he places himself and never sends
through a chat. The options, each a label with no detail of its own, quoted as the item showed them, with an English
gloss after each; the recommendation was the coordinator's, as O8's row gave it before this answer took the row out of
Open for Kane:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K34 | (a) "Claude Haiku 5.5, trần 5 USD mỗi tháng": Claude Haiku 5.5, capped at USD 5 a month; (b) "Mô hình của hãng khác, tôi sẽ nói tên": a model of another vendor, which he would name; (c) "Không dùng mô hình thứ hai": no second model | (a) |

What the coordinator adds (coordinator):

- The key is Kane's: he creates it himself, with the cap set at the provider. No agent creates one. Where it lives for
  10b's dry runs is settled with him when 10b is briefed.

His answer of 27 December 2026 to a question on the nine GitHub sources, which entry 10a's allow-list holds switched off
([plan](plan.md) entry 10a, "As merged"). The question is the coordinator's wording, as it was put to him; the choice is
Kane's.

| #   | Date        | Question (the coordinator's)                                                                      | Kane's choice                                     | English gloss                                                       |
| --- | ----------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------- |
| K35 | 27 Dec 2026 | "GitHub chặn feed release nên chỉ còn 6 nguồn, có ngày sẽ không có bài. Anh muốn xử lý thế nào?" | "Tìm cách lấy release GitHub hợp lệ, rồi báo tôi" | Find a legitimate way to read GitHub's releases, then report to me. |

The question in English: GitHub blocks the release feeds, so only 6 sources are left, and some days will have no post;
how do you want to handle it? It was asked on the project's tracking item at 19:29 on 27 December 2026, UTC+7, when K34
was asked, and he answered there at 22:52, when he answered K34. The options, each a label with no detail of its own,
quoted as the item showed them, with an English gloss after each; the recommendation was the coordinator's:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K35 | (a) "Tìm cách lấy release GitHub hợp lệ, rồi báo tôi": find a legitimate way to read GitHub's releases, then report to me; (b) "Giữ 6 nguồn, chấp nhận ngày không có bài": keep the 6 sources and accept days with no post; (c) "Mở thêm nhóm 2 (dẫn link, trích ngắn)": open group 2 as well (a link, a short quotation) | (a) |

What the coordinator adds (coordinator):

- The six sources of the question are the six entries 10a's allow-list enables ([plan](plan.md) entry 10a, "As
  merged").
- The investigation he asked for read GitHub's terms, policies and REST documentation on 27 December 2026, and its
  findings were put to him in the text above K36's question, below.
- No row of Open for Kane held the question before it was asked, so rule 1 of
  [questions for Kane](rules.md#questions-for-kane) was skipped for it, as for K31 and K32.

His answers of 28 December 2026 to three questions: whether the writer uses GitHub's releases, which follows K35; O20,
the fetcher's name, which entry 10c waited on; and where the second model's key lives for entry 10b's dry runs. The
questions are the coordinator's wording, as they were put to him; the choices are Kane's.

| #   | Date        | Question (the coordinator's)                                                                             | Kane's choice                           | English gloss                                     |
| --- | ----------- | -------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------- |
| K36 | 28 Dec 2026 | "Có dùng tin release GitHub qua API cho writer không, dù điều khoản của GitHub đọc được theo hai cách?" | "Dùng, chỉ dẫn link và trích ngắn"      | Use them, with a link and a short quotation only. |
| K37 | 28 Dec 2026 | "Bộ tải nguồn của writer tự xưng tên gì với các trang nó đọc?"                                           | "Tên có kèm địa chỉ site"               | A name with the site's address.                   |
| K38 | 28 Dec 2026 | "Key của mô hình thứ hai tới các lần chạy thử của mục 10b bằng cách nào?"                                | "Tôi đặt key vào một file trên codebox" | I put the key into a file on the build machine.   |

The questions in English: does the writer use GitHub's release news through the API, though GitHub's terms can be read
two ways? What name does the writer's fetcher give itself to the pages it reads? How does the second model's key reach
entry 10b's trial runs? All three were asked on the project's tracking item. K36 and K37 were asked at 23:15 on 27
December 2026, UTC+7, and again at 01:17 on 28 December, when K38's question was asked beside them; he answered the
three there at 03:31.

The text above K36's question, given here in English as the coordinator's account of it, not as a quotation
(coordinator): the investigation found a way GitHub documents for programs, its REST API, read without an account, at
most 60 requests an hour from one address, where the writer needs about 12 a day, with each post citing the release's
own page, which `github.com/robots.txt` allows; seven of the nine repositories carry the news in their release text,
and TypeScript and workerd do not; GitHub's Acceptable Use Policies, section 7, list research and archiving as uses of
information from the service, without the word "only", while its Terms of Service, D.8, say the terms do not restrict
lawful use of public repositories' contents unless they say so; the words fit a strict reading, under which a blog
writer may not use them, and a narrow one, under which a link and a short quotation are allowed; and only GitHub can
settle it. Under option (a) the writer writes in its own words, links to the release's page, quotes at most 50 words at
a time and 100 from one source, and names no contributor; the risk that remains is Kane's, and the seven sources can be
switched off in the configuration.

The text above K38's question, given here in English as the coordinator's account of it, not as a quotation
(coordinator): Kane makes a workspace of its own at the provider, with a spending limit of USD 5 a month and a key in
it; he writes the key into the file himself and never sends it through a chat; every agent of his on that machine runs
as one user and could read the file, and the cap is what bounds that.

The options, each a label with no detail of its own, quoted as the item showed them, with an English gloss after each;
each recommendation was the coordinator's:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K36 | (a) "Dùng, chỉ dẫn link và trích ngắn": use them, with a link and a short quotation only; (b) "Hỏi GitHub trước, tạm chạy với 6 nguồn": ask GitHub first, running with the 6 sources meanwhile; (c) "Không dùng, giữ 6 nguồn": do not use them, keep the 6 sources | (a) |
| K37 | (a) "Tên có kèm địa chỉ site": a name with the site's address; (b) "Tên chung, không địa chỉ, không cách liên lạc": a generic name, with no address and no way to make contact | (a), as O20's row gave it before this answer took the row out of Open for Kane |
| K38 | (a) "Tôi đặt key vào một file trên codebox": I put the key into a file on the build machine; (b) "Tôi tự chạy các lần chạy thử": I run the trial runs myself | (a) |

What the coordinator adds (coordinator):

- K36 chose the item's recommendation. How: [plan](plan.md) entry 24, which reads the releases of seven of the nine
  repositories, React, NestJS, Vitest, Playwright, Jest, workers-sdk and Node, through GitHub's REST API with no
  credential, cites each release's own page, and leaves TypeScript and workerd off. The caps in option (a)'s text, 50
  words a quotation and 100 from one source, are check C04's for the "repository licence" class
  ([the writer study](writer-study.md), "CHECK C04"), which entry 10b builds.
- The account was loose on one point: section 7 of the Acceptable Use Policies holds the word "only" once, inside the
  researchers' item ("only if any publications resulting from that research are open access"). What the section does
  not say is that its two reasons, research and archiving, are the only uses of information from the Service
  ([plan](plan.md) entry 24, "Section 7, and why this entry exists"); and "about 12 a day" is the investigation's count
  for one discover and one fetch of the top three; entry 24 gives what adds to it.
- The text above K36's question said that only GitHub can settle which reading holds. The investigation's report names
  a second way, a lawyer advising Kane, and says it is his call which to rely on: "GitHub could settle it (its support,
  or its legal team). So could a lawyer advising Kane. It is Kane's call which to rely on." (the investigation's report
  of 27 December 2026, "What I could not settle, and who could", item 1).
- K37 answers O20 with its option (a), which O20's row recommended, and the row leaves Open for Kane. The string the
  fetcher sends is the coordinator's (C34): entry 24 sets it, and 10c no longer waits for O20.
- K38: the key is Kane's, as K34 records, and for 10b's dry runs it lives in a file on the build machine that he writes
  himself. How: entry 10b's "Waits for Kane" names K38.
- Neither K36's nor K38's question had been written as a row of Open for Kane first, so rule 1 of
  [questions for Kane](rules.md#questions-for-kane) was skipped for them too.

His answer of 28 December 2026 to a question on how entry 10b goes on, whose pull request,
[#48](https://github.com/KaneNguyen03/kanenguyen-site/pull/48), waited for the second model's key. The question is the
coordinator's wording, as it was put to him; the choice is Kane's.

| #   | Date        | Question (the coordinator's)                                                                                    | Kane's choice                                   | English gloss                                               |
| --- | ----------- | --------------------------------------------------------------------------------------------------------------- | ----------------------------------------------- | ----------------------------------------------------------- |
| K39 | 28 Dec 2026 | "Phần kiểm tra nội dung của writer đã qua review nhưng chờ key của anh để chạy thật. Anh muốn đi tiếp thế nào?" | "Merge code ngay, chạy thật và chốt ngưỡng sau" | Merge the code now; the real runs and the thresholds later. |

The question in English: the writer's content checks have passed review but wait for your key to run for real; how do
you want to go on? It was asked on the project's tracking item at 18:42 on 28 December 2026, UTC+7, and he answered
there at 20:30.

The text above the question, given here in English as the coordinator's account of it, not as a quotation
(coordinator): pull request 48 had passed its independent review at its fourth reading, with no model called by
anyone; the plan said entry 10b could not merge before Kane set the thresholds; the thresholds need the measures of
three dry runs with the second model, and those need the key file Kane writes on the build machine himself (K38), which
was not there; the entry for GitHub's releases waited behind 10b. Under option (a): a pull request changes the plan,
with an independent review, so that the three real runs and the thresholds are a step of their own before the step
that publishes; pull request 48 then merges with the writer study's default thresholds; the entry for GitHub's
releases starts; the real runs are made when the key file exists, and Kane is asked about the thresholds then; nothing
is published either way, since the publishing step still waits for the thresholds and for his other answers.

The options, each a label with no detail of its own, quoted as the item showed them, with an English gloss after each;
the recommendation was the coordinator's:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K39 | (a) "Merge code ngay, chạy thật và chốt ngưỡng sau": merge the code now, make the real runs and settle the thresholds later; (b) "Giữ PR mở tới khi chạy thật xong": keep the pull request open until the real runs are done; (c) "Tôi đã đặt key rồi, kiểm tra đi": I have set the key already, check it | (a) |

What the coordinator adds (coordinator):

- K39 chose the item's recommendation. How: [plan](plan.md) entry 10b no longer waits for O4; entry 25 makes the three
  real dry runs with the second model, and its thresholds wait for O4; entry 10c depends on 25.
- K39's question had not been written as a row of Open for Kane first, so rule 1 of
  [questions for Kane](rules.md#questions-for-kane) was skipped for it too.

His answers of 29 December 2026 to O11, the question entry 13 waited on, about the seven pictures of its pull request,
[#52](https://github.com/KaneNguyen03/kanenguyen-site/pull/52), at its head `465f0172`; it merged that day, as
`9deb34e4`. The questions are the coordinator's wording, as they were put to him; the choices are Kane's.

| #   | Date        | Question (the coordinator's)                                                        | Kane's choice             | English gloss                  |
| --- | ----------- | ----------------------------------------------------------------------------------- | ------------------------- | ------------------------------ |
| K40 | 29 Dec 2026 | "Bảy ảnh dự án đã che như các ảnh kèm theo: anh duyệt như vậy không?"               | "Duyệt cả bảy như đã che" | Approve all seven as covered.  |
| K41 | 29 Dec 2026 | "Ảnh TropicalPhim có mặt một diễn viên trong ảnh bìa phim: anh muốn xử lý thế nào?" | "Giữ lớp mosaic che mặt"  | Keep the mosaic over the face. |

The questions in English: the seven project pictures, covered as in the attached pictures: do you approve them so? The
TropicalPhim picture has an actor's face in a film's cover picture: how do you want to handle it? Both were asked on
the project's tracking item at 08:16 on 29 December 2026, UTC+7, and he answered both there at 09:23.

The text above the questions, given here in English as the coordinator's account of it, not as a quotation
(coordinator): he was shown each of the seven pictures as it is at the head `465f0172` of pull request 52, beside its
source, at full size, on the tracking item and not on the pull request. The text listed, picture by picture, the
regions that are covered, in the words of [plan](plan.md) entry 13, and what is left uncovered on purpose, in the words
of O11's row. It said that the option he picked on 18 December (K18) named names, addresses and client lists and no
face, which is why the face was asked on its own; and that the mosaic hides the face, not who is pictured: the series'
title beside it says so, and the hair, neck and shoulders stay. It said what the coordinator had checked: the pull
request changes the seven files and nothing else; the pictures shown are the pull request's files and the sources are
`main`'s; every listed region is covered, by the coordinator's own look; the entry's measures pass. It said that the
built-site check and the live check of entry 13 had not been run yet, for want of memory on the build machine, and are
run before the review. It said what follows his answer: a pull request records it, then the independent review, then
the merge; and that a box he wants added, moved or dropped goes into the plan first.

The options, each a label with no detail of its own, quoted as the item showed them, with an English gloss after each;
each recommendation was the coordinator's:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K40 | (a) "Duyệt cả bảy như đã che": approve all seven as covered; (b) "Cần thêm, dời hoặc bỏ vùng che, tôi ghi rõ ảnh nào": a covered region needs adding, moving or dropping; I write which picture | (a) |
| K41 | (a) "Giữ lớp mosaic che mặt": keep the mosaic over the face; (b) "Tôi gửi ảnh chụp màn hình mới để thay": I send a new screenshot to replace it; (c) "Không che mặt, để như ảnh gốc": do not cover the face, leave it as the original picture | (a) |

What the coordinator adds (coordinator):

- K40 and K41 chose the item's recommendations. Together they answer O11 with its option (a), which O11's row
  recommended, and the row leaves Open for Kane. One event asked both questions, and they are a row each, as K36 to
  K38 are. How: [plan](plan.md) entry 13's "Waits for Kane" names K40 and K41.
- O11, as the row held it, had four options in one question: (a) yes, all seven as covered, the face under the mosaic;
  (b) a box added, moved or dropped, named by picture; (c) for `tropical-phim.webp`, a new screenshot of his app that
  he supplies instead; (d) for `tropical-phim.webp`, nothing covered there. Its recommendation was (a). How the two
  questions stand for them: O11's (a) is the first option of each; its (b) is K40's (b); its (c) and (d) are K41's (b)
  and (c).

His answer of 29 December 2026 to O19, the question entry 19 waited on, about the twelve wide drawings of its pull
request, [#55](https://github.com/KaneNguyen03/kanenguyen-site/pull/55), at its head `8acc7e53`; it merged that day,
as `e16d5d45`. The question is the coordinator's wording, as it was put to him; the choice is Kane's.

| #   | Date        | Question (the coordinator's)                                                           | Kane's choice               | English gloss                       |
| --- | ----------- | -------------------------------------------------------------------------------------- | --------------------------- | ----------------------------------- |
| K42 | 29 Dec 2026 | "Mười hai bản vẽ ngang của sơ đồ, như trong ảnh kèm, có được lên trang của anh không?" | "Được, cả mười hai như ảnh" | Yes, all twelve as in the pictures. |

The question in English: may the twelve wide drawings of the diagrams, as in the attached pictures, go on your site? It
was asked on the project's tracking item at 13:53 on 29 December 2026, UTC+7, and he answered there at 14:01.

The text above the question, given here in English as the coordinator's account of it, not as a quotation
(coordinator): he was shown 24 pairs of pictures on the tracking item, twelve at 1024 px and twelve at 1440 px: for
each of the three posts, in both languages and both themes, the post's diagram section as `main` shows it, with the
narrow drawing, on the left, and as pull request 55 shows it at its head `8acc7e53`, with the wide drawing, on the
right. The text said what the coordinator saw: the wide drawing takes the whole width of the post's column, 768 px,
where the narrow one sits in the middle of it, and is much lower; it has the same boxes, arrows and words, in both
languages and both themes; its text is smaller than what a desktop shows today, because the narrow drawing is shown
1.25 times larger on a wide screen and the wide one is not, its smallest label being about 12 px, the size it has on a
phone; the NestJS drawing is the mock he saw on 24 December, whose captures the builder found byte for byte the same
(true of the English drawing; the Vietnamese one has the mock's layout with Vietnamese labels:
[the review of #55](https://github.com/KaneNguyen03/kanenguyen-site/pull/55#pullrequestreview-6543768254), N3);
in the other two drawings three boxes run left to right and the fourth sits under the third, which the builder
reported as what fits 768 px at that text size; and at 1024 and at 1440 px the pictures look the same, the column
being as wide at both. It said what was checked, by the builder's report and by the coordinator's own read on GitHub:
the pull request adds the twelve wide files and changes four files of the post page; the twelve drawings he approved
before are unchanged; CI is green; the page uses the narrow drawing under 1024 px and the wide one from 1024 px; the
theme switches with no reload; there is no sideways scroll at the six widths tried; the diagram check covers all 24
files, and 80 hostile drawings from three earlier reviews are test cases that CI runs. It said what was not checked:
Firefox and Safari, screens of a high pixel density, and fonts the build machine does not have. It said what follows
his answer: a pull request records it, then the independent review, then the merge; and that a change he asks for is
made on the same branch and shown to him again.

The options, each a label with no detail of its own, quoted as the item showed them, with an English gloss after each;
the item marked none of them as recommended:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K42 | (a) "Được, cả mười hai như ảnh": yes, all twelve as in the pictures; (b) "Cần sửa, tôi ghi rõ sơ đồ, giao diện và ngôn ngữ": a change is needed, and I write which diagram, theme and language; (c) "Không dùng bản ngang, giữ bản hẹp ở mọi cỡ màn hình": do not use the wide version, keep the narrow one at every screen size | none |

What the coordinator adds (coordinator):

- The item's three options stand for O19's (a), (b) and (c), in that order, so K42 answers O19 with its option (a),
  and the row leaves Open for Kane. How: [plan](plan.md) entry 19's "Waits for Kane" names K42.
- O19, as the row held it, had three options: (a) yes, all twelve as shown; (b) a change, named by diagram, theme and
  language (a box, a word, a colour, the layout, the width at which the page switches drawings included), made on the
  same branch and shown to him again; (c) none of them: the three posts keep the narrow drawing at every width, as 8c
  shows it, and 19's pull request is closed without a merge. Its recommendation was none beyond showing them.

His answers of 29 December 2026 to two questions on the home page's new look and on when the new site goes live. The
questions are the coordinator's wording, as they were put to him; the choices are Kane's.

| #   | Date        | Question (the coordinator's)                          | Kane's choice                                    | English gloss                                                                      |
| --- | ----------- | ----------------------------------------------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------- |
| K43 | 29 Dec 2026 | "Trang chủ mới đi theo bản nào?"                      | "C, pha hai mẫu"                                 | C, a blend of two samples.                                                         |
| K44 | 29 Dec 2026 | "Đưa giao diện mới lên kanenguyen.com theo cách nào?" | "Trang mới lên trước, phần tự viết blog làm sau" | The new site goes up first; the part that writes the blog by itself is done after. |

The questions in English: which draft does the new home page follow? In which way is the new look put on
kanenguyen.com? Both were asked on his tracking item, with three throwaway drafts shown as pictures, and he answered
both there at 19:10 on 29 December 2026, UTC+7. The text above the questions said, in the coordinator's account of it,
not as a quotation, that under the plan as it then stood the new site waited for the blog writer before it replaced the
old one (coordinator).

The options, each label and its detail quoted as the item showed them, with an English gloss after each; each
recommendation was the coordinator's:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K43 | (a) "C, pha hai mẫu" ("Đủ nội dung hiện tại, tên lớn, khối kính, dự án là các thế giới màu"): C, a blend of two samples: all of today's content, a large name, a block of glass, the projects as worlds of colour; (b) "A, bốn thế giới" ("Nền tối, mỗi dự án một màn, ấn tượng nhất"): A, four worlds: a dark background, a screen for each project, the most striking; (c) "B, kể chuyện" ("Nền sáng, chữ khổng lồ, khối gạch 3D"): B, telling a story: a light background, giant letters, a block of 3D bricks | (a) |
| K44 | (a) "Trang mới lên trước, phần tự viết blog làm sau" ("Dựng một lần, lên sớm hơn kế hoạch cũ"): the new site goes up first, the part that writes the blog by itself is done after: built once, up sooner than under the old plan; (b) "Giữ thứ tự cũ" ("Chờ phần tự viết blog xong rồi thay trang"): keep the old order: wait until the part that writes the blog is done, then replace the site; (c) "Làm luôn trên trang đang chạy" ("Khách thấy sớm nhất, nhưng phải làm hai lần"): do it right on the site that is running: visitors see it soonest, but it has to be done twice | (a) |

What the coordinator adds (coordinator):

- K43 and K44 chose the item's recommendations. One event asked both questions, and they are a row each, as K36 to K38
  are.
- K43 is a new decision beside K21. K21's two ideas stay, the four-layer stack in the hero and the four projects in
  three.js; their look and their staging change. [Plan](plan.md) entries 14, 15a and 15b stay as the record of what
  merged. The entries that build the new look are 28, 29 and 30. O23, his yes to the finished draft, is answered (K49),
  and 28 started on 29 December 2026.
  The limits that hold for them are on this page: C13, K16 with C26, K40 and K41.
- K44: how: [plan](plan.md) entry 11, the cutover, no longer depends on 10c and keeps what a site with no writer needs;
  a new entry, 27, which depends on 10c and on 11, takes what needs the writer, and O21 with it. The coordinator read
  "the new site" as the site with its whole new look, so the first production deploy was to wait for 28, 29 and 30,
  which build that look. Since K61 it waits for 28 and 29 and no longer for 30. 11's pull request waited for none.
- Neither question had been written as a row of Open for Kane first, so rule 1 of
  [questions for Kane](rules.md#questions-for-kane) was skipped for them too.

His answers of 29 December 2026 to four more questions: on a font for the new look, and on O5, O7 and O15, which entry
11 waited on. The questions are the coordinator's wording, as they were put to him; the choices are Kane's.

| #   | Date        | Question (the coordinator's)                                                        | Kane's choice                       | English gloss                                    |
| --- | ----------- | ----------------------------------------------------------------------------------- | ----------------------------------- | ------------------------------------------------ |
| K45 | 29 Dec 2026 | "Thêm phông chữ Archivo (miễn phí, giấy phép mở, có dấu tiếng Việt) vào trang mới?" | "Được, thêm"                        | Yes, add it.                                     |
| K46 | 29 Dec 2026 | "Ai bấm triển khai trang mới lên Cloudflare?"                                       | "Tôi bấm, theo hướng dẫn từng bước" | I press it, following step-by-step instructions. |
| K47 | 29 Dec 2026 | "Trang cũ trên Vercel giữ bao lâu sau khi chuyển?"                                  | "Giữ 14 ngày rồi tắt"               | Keep it 14 days, then turn it off.               |
| K48 | 29 Dec 2026 | "Trang chủ có cần thẻ chống bot cho form không?"                                    | "Không"                             | No.                                              |

The questions in English: add the font Archivo (free, an open licence, with Vietnamese marks) to the new site? Who
presses the button that deploys the new site to Cloudflare? How long is the old site on Vercel kept after the switch?
Does the home page need the anti-bot tag for forms? All four were asked on his tracking item, and he answered them there
at 20:22 on 29 December 2026, UTC+7.

The options, each label and its detail quoted as the item showed them, with an English gloss after each; each
recommendation was the coordinator's:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K45 | (a) "Được, thêm" ("Đây là phông của bản C, phục vụ từ chính trang của anh"): yes, add it: this is draft C's font, served from your own site; (b) "Giữ phông hiện tại" ("Chữ lớn sẽ khác bản nháp"): keep the present fonts: the large letters will differ from the draft | (a) |
| K46 | (a) "Tôi bấm, theo hướng dẫn từng bước" ("Không phải đưa token cho ai"): I press it, following step-by-step instructions: no token has to be given to anyone; (b) "Bot bấm, tôi tạo token riêng" ("Anh duyệt từng lần chạy"): the bot presses it, I create a token of its own: you approve each run | (a) |
| K47 | (a) "Giữ 14 ngày rồi tắt" ("Có đường quay lại nếu trang mới lỗi"): keep it 14 days, then turn it off: there is a way back if the new site fails; (b) "Tắt ngay" ("Không có đường quay lại nhanh"): turn it off at once: there is no quick way back; (c) "Giữ luôn làm dự phòng" ("Phải nhớ hai nơi"): keep it for good as a fallback: two places to remember | (a) |
| K48 | (a) "Không" ("Trang chủ không có form, và trang không cho đăng ký"): no: the home page has no form, and the site does not let anyone sign up; (b) "Có" ("Mỗi lượt xem trang chủ tốn thêm một lượt xử lý ở Cloudflare"): yes: each view of the home page costs one more run at Cloudflare | (a) |

What the coordinator adds (coordinator):

- K45 to K48 chose the item's recommendations. One event asked all four, and they are a row each, as K36 to K38 are.
- K45 allows one new package, Archivo from Fontsource, served from the site as K16 and C26 have the others; nothing else
  is installed with it. The entries that use it are the new look's (K43): 28 adds it, for the home page only. The answer
  rests on the question's own words for the font: free, an open licence, Vietnamese marks. The entry that adds the
  package names its version, and checks its licence text and its Vietnamese subset in the package itself. The question
  had not been written as a row of Open for Kane first, so rule 1 of
  [questions for Kane](rules.md#questions-for-kane) was skipped for it.
- That K46, K47 and K48 answer O5, O7 and O15, whose rows word the questions otherwise, is the coordinator's reading.
  Each takes its row's option (a), which the row recommended, and the three rows leave Open for Kane. How:
  [plan](plan.md) entry 11, which waits for no answer of Kane's now.
- K46: Kane runs the production deploy and the cutover himself, from 11's runbook. O5's row had two options: (a) Kane,
  following 11's runbook; (b) the coordinator, with a token Kane creates for it and his go-ahead for each run.
  The question put to him was who deploys the new site. That his answer also covers the run of 27's part of the runbook
  and the rotation of the writer's key in production, which the plan gave to whoever O5 names, is the coordinator's
  reading (coordinator).
- K47: the old hosting is kept for 14 days after the new site serves, then turned off; after a rollback, the 14 days count
  again from when the new site serves again, which is the coordinator's reading (coordinator). O7's row had three options: (a) a
  set number of days after the new site has served without a rollback, with 14 recommended; (b) at once after the
  cutover; (c) kept as a fallback.
- K48: the site leaves out upstream's `e3ffde69`, which sends the home page through the Worker so that forms reached
  from it get the bot-check tag. O15's row had two options: (a) no, as the first update did
  ([#22](https://github.com/KaneNguyen03/kanenguyen-site/pull/22), `Tradeoffs`); (b) yes, done in 11, at one Worker
  request for every visit of the home page.

His answers of 29 December 2026 to four questions on the finished draft of the home page's new look. The questions are
the coordinator's wording, as they were put to him; the choices are Kane's.

| #   | Date        | Question (the coordinator's)                                | Kane's choice             | English gloss                          |
| --- | ----------- | ----------------------------------------------------------- | ------------------------- | -------------------------------------- |
| K49 | 29 Dec 2026 | "Dựng trang chủ mới theo bản hoàn thiện này được chưa?"     | "Được, dựng theo bản này" | Yes, build it after this draft.        |
| K50 | 29 Dec 2026 | "Có lấy lại chỗ nào bản mẫu đã bỏ không? (chọn được nhiều)" | "Không, bỏ như bản mẫu"   | No, leave them out, as the draft does. |
| K51 | 29 Dec 2026 | "Dòng thời gian công việc vẽ thế nào?"                      | "Chia đều bốn công việc"  | The four jobs in equal parts.          |
| K52 | 29 Dec 2026 | "Tên anh trên trang tiếng Việt viết thế nào?"               | "Giữ Kha (Kane) Nguyen"   | Keep Kha (Kane) Nguyen.                |

The questions in English: may the new home page be built after this finished draft? Is anything the draft left out to
come back (he could choose several)? How is the line of jobs drawn? How is his name written on the Vietnamese page?
K49's, K51's and K52's were first asked on his tracking item, with pictures of the finished draft, at 21:54 on 29
December 2026, UTC+7. At 22:51 the same three were put to him again together with K50's, under a list of what today's
home page has and the draft does not. He answered all four there at 23:48.

The options, quoted as the item showed them, with an English gloss after each, for K50 and K51 the labels only; each
recommendation was the coordinator's:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K49 | (a) "Được, dựng theo bản này" ("Anh vẫn xem hình từng phần trước khi gộp"): yes, build it after this draft: you still see pictures of each part before it is merged; (b) "Cần sửa, tôi ghi ý" ("Mình sửa bản mẫu rồi gửi lại"): it needs changes, and I write them: I change the draft and send it again | (a) |
| K50 | Several could be chosen: (a) "Không, bỏ như bản mẫu": no, leave them out, as the draft does; (b) "Thanh trên cùng dẫn tới các trang riêng": the bar at the top leads to the separate pages; (c) "Bấm từng tầng ở màn đầu để đọc": press each layer on the first screen to read it; (d) "Link kiểm chứng AWS ở màn đầu": the link that verifies the AWS certificate, on the first screen | (a) |
| K51 | (a) "Chia đều bốn công việc": the four jobs in equal parts; (b) "Đúng tỉ lệ thời gian như trong hình": to the scale of time, as in the picture | (a) |
| K52 | (a) "Giữ Kha (Kane) Nguyen" ("Giống CV và trang hiện tại"): keep Kha (Kane) Nguyen: the same as the CV and the present site; (b) "Viết có dấu, tôi ghi tên ở ô ý kiến" ("Chữ lớn ở màn đầu sẽ thêm dấu"): with its Vietnamese marks, and I write the name in the comment box: the large letters on the first screen get the marks | (a) |

What the coordinator adds (coordinator):

- K49 to K52 chose the item's recommendations. One event asked all four, and they are a row each, as K36 to K38 are.
- K49, K51 and K52 answer O23, O24 and O25, each with its row's option (a), and the three rows leave Open for Kane.
  The three were asked on his tracking item before they were rows there, so rule 1 of
  [questions for Kane](rules.md#questions-for-kane) was skipped for them, as it was for K43 to K45.
- K49: [plan](plan.md) entry 28 started on 29 December 2026.
- K50's question was asked without a row of Open for Kane first, as those of K43 to K45 were. His answer covers the
  list on his tracking item, which the question stood under, and nothing else (coordinator). That list was shorter than
  [plan](plan.md) entry 30's "Leaves", which then held eleven things beyond it. Each is put to him with the pictures of the
  entry it is listed with here, before that entry merges (coordinator):
  - with 28's (O26), of the first screen, three: of the stack's card, its heading on screen; its hint; and, on a window
    of 1,100 px or less or while no scene runs, the names of the four layers there. They were put to him with 28's
    pictures, and he chose to leave them out (K54, numbers 10 to 12);
  - with 29's (O27), of Selected Work, three: the second link to all projects; the second link to the experience page;
    and, on a window of 1,100 px or less, the line under the title. They were put to Kane with 29's pictures, and Kane
    chose to leave them out (K55);
  - with 30's (O28), of the parts it builds, five: the first sentence of Cloud's `proof`; how many technologies each
    layer has; of the first certificate, its type, and the short name "AWS"; and, in the footer, the large "Kane
    Nguyen".

  The three of 28 went from `main` with its merge. So did the only place that showed the first sentence of Cloud's
  `proof`, the panel of the stack's card; its string is still there, and the sentence is still put to him with 30's
  pictures (coordinator). A comparison of 30 with its parent will not show that sentence missing, so it is named to him
  in words (coordinator). Until Kane has answered for the five of 30, the builders build as the finished draft has it,
  and the other four of them are still on the page on `main`; the three of 29 left it when 29 merged.
  The same holds for whatever a builder finds beyond "Leaves" that today's home page has and its build would drop: it is
  put to him with that entry's pictures, before the entry merges (coordinator). 30's builder found such things,
  the drawn details that "Leaves" now lists by part and O28 names. The coordinator showed Kane early pictures of 30's
  parts on 2 January 2027 and named these details with them; Kane's answer is still O28's (coordinator).
- K51: how: [plan](plan.md) entry 30 draws the line of jobs in equal parts and not to the scale of time.
- K52: how: [plan](plan.md) entry 28's first screen shows `personalInfo.name` in both languages, and `home.heroName` is
  not added. Nothing changes in the footer, the pages' titles or the about page.

His answers of 30 December 2026 to two questions on the bar and the first screen that entry 28 builds, in its pull
request, [#64](https://github.com/KaneNguyen03/kanenguyen-site/pull/64); it merged that day, as `252fc2ac`. The
questions are the coordinator's wording, as they were put to him; the choices are Kane's.

| #   | Date        | Question (the coordinator's)                                                  | Kane's choice                | English gloss                              |
| --- | ----------- | ----------------------------------------------------------------------------- | ---------------------------- | ------------------------------------------ |
| K53 | 30 Dec 2026 | "Thanh trên cùng và màn hình đầu mới như trong hình: đưa lên site được chưa?" | "Được, như hình"             | Yes, as in the pictures.                   |
| K54 | 30 Dec 2026 | "Mười ba chi tiết của trang hiện nay mà phần mới không có: xử lý thế nào?"    | "Bỏ cả mười ba, như bản mẫu" | Leave out all thirteen, as the draft does. |

The questions in English: the new bar at the top and the new first screen, as in the pictures: may they go on the site
now? Thirteen details of today's page that the new part does not have: what is done with them? Both were first asked on
his tracking item at 08:05 on 30 December 2026, UTC+7, the second with twelve details ("Mười hai", and the option "Bỏ cả
mười hai, như bản mẫu"). At 11:00 both were put to him again, the second now with a thirteenth. He answered there at
15:43, the second as it was put at 11:00.

The text above the questions, given here in English as the coordinator's account of it, not as a quotation
(coordinator): at 08:05 he was sent five pictures and two short films of the bar and the first screen, made from the
build of pull request 64 at its author's head `0ac8b08c`, with the list of twelve. At 11:00, after
[the first independent review of #64](https://github.com/KaneNguyen03/kanenguyen-site/pull/64#pullrequestreview-6555134293),
the text added the thirteenth and named two things the reviewer wanted him to look at: a dark rim around the last N of
the large name in the dark scheme, where the glass is shaded around the letters (N2), and the thirteenth itself (N5).

The options, each a label with no detail of its own, quoted as the item showed them, with an English gloss after each;
the recommendation was the coordinator's:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K53 | (a) "Được, như hình": yes, as in the pictures; (b) "Cần sửa, tôi ghi chỗ cần sửa": it needs changes, and I write where; (c) "Không dùng bản này, giữ trang chủ hiện nay": do not use this version, keep the present home page | none |
| K54 | (a) "Bỏ cả mười ba, như bản mẫu": leave out all thirteen, as the draft does; (b) "Giữ lại vài cái, tôi ghi số": keep a few, and I write their numbers | (a) |

The thirteen of K54, in the order and with the numbers of the list he saw, given in English:

1. The small icons in the three buttons "View Projects", "Download CV" and "Email me".
2. The ring that pulses around the green status dot; the dot itself stays.
3. The first screen's text drifting up and fading as the page scrolls.
4. The short rise of each line as the page opens.
5. The dotted grid behind the first screen.
6. The green of "AI-driven" in the title.
7. The mark on the current page's link, in the bar at the top.
8. On a phone: the numbers 00 to 06 beside the links, the menu panel that slides out, and its own "Close" button.
9. The phone menu button's name for a screen reader, "Open navigation menu"; it is now "Menu".
10. The heading of the stack of four layers on screen; it is now only a label for a screen reader.
11. The hint line of the stack of four layers.
12. The names of the four layers on a window of 1,100 px or less, or while no 3D scene runs.
13. The dark pill that slides between "EN" and "VI" at a change of language; the mark is now drawn in place.

What the coordinator adds (coordinator):

- One event asked both questions, and they are a row each, as K36 to K38 are. K54 chose the item's recommendation.
- K53 answers O26 with its option (a), and the row leaves Open for Kane. The item's three options stand for O26's (a),
  (b) and (c), in that order. O26, as the row held it, asked whether the bar and the first screen as entry 28 builds
  them may go on his site: (a) yes, as shown; (b) a change, named by part, theme, language and width, made on the same
  branch and shown to him again; (c) not this: the home page keeps what `main` shows there, and the pull request is
  closed without a merge. Its recommendation was none beyond showing them.
- K53: his yes was given on pictures of the build at `0ac8b08c`. The head that merged, `c4581251`, has one more commit
  of the author's and two merges of `main`. [The second independent review of
  #64](https://github.com/KaneNguyen03/kanenguyen-site/pull/64#pullrequestreview-6557556285) compared its first screen
  and its phone menu with those of `d5979990`, the head reviewed before it, and found the same look: the views differ by
  at most 1 of 255, as `d5979990` differs from itself. `d5979990` is `0ac8b08c` with `main` merged in, and none of the
  13 files that merge brought is the pull request's (the first review). So the coordinator reads his yes as covering
  the head that merged; a later head that shows another look goes to him again (coordinator).
- K54: numbers 1 to 9 are the nine things the author of #64 listed in [the first verification
  comment](https://github.com/KaneNguyen03/kanenguyen-site/pull/64#issuecomment-8204533078), numbers 10 to 12
  the three that the text under K50 gives to 28's pictures, and number 13 is N5 of the first review. How:
  [plan](plan.md) entry 28 merged without the thirteen.
- K54's question had not been written as a row of Open for Kane first, so rule 1 of
  [questions for Kane](rules.md#questions-for-kane) was skipped for it.

Kane's answers of 31 December 2026 and 1 January 2027 to three questions on the four projects as worlds that entry 29
builds, in its pull request, [#68](https://github.com/KaneNguyen03/kanenguyen-site/pull/68); it merged on 1 January
2027, as `f7414249`. The questions are the coordinator's wording, as they were put to Kane; the choices are Kane's.

| #   | Date        | Question (the coordinator's) | Kane's choice | English gloss |
| --- | ----------- | ---------------------------- | ------------- | ------------- |
| K55 | 31 Dec 2026 | "Ba chi tiết của khối dự án hiện nay mà bản mới không có: xử lý thế nào?" | "Bỏ cả ba, như bản mẫu" | Leave out all three, as the draft does. |
| K56 | 31 Dec 2026 | "Khối bốn dự án như trong hình và như anh vừa thử trên điện thoại: đưa lên site được chưa?" | "Được, như hình và như đã thử" | Yes, as in the pictures and as tried. |
| K57 | 1 Jan 2027  | "Khối bốn dự án sau khi sửa, như sáu cặp ảnh và như anh vừa thử trên điện thoại: đưa lên site được chưa?" | "Được, như ảnh và như đã thử" | Yes, as in the pictures and as tried. |

The questions in English: three details of today's projects part that the new one does not have: what is done with them?
The part with the four projects, as in the pictures and as just tried on the phone: may it go on the site now? The same
part after the fix, as in the six pairs of pictures and as just tried on the phone: may it go on the site now? All
three were asked on Kane's tracking item, times in UTC+7: K55's at 13:39 on 31 December 2026, answered at 14:24; K56's
at 14:25 that day, answered at 14:32; K57's at 16:48 on 1 January 2027, answered at 20:28.

What Kane had seen, in the coordinator's account (coordinator): before K56's answer, nine pictures, seven of the new
part and two of the page on `main`, and a short film, with the build tried on a phone; what showed the new part was all
of the head `49df6453`. Before K57's, six pairs of pictures, before and after the fix, with the new build tried on a
phone, all of the head `d5d5dba0`.

The options, each a label with no detail of its own, quoted as the item showed them, with an English gloss after each;
the recommendation was the coordinator's:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K55 | (a) "Bỏ cả ba, như bản mẫu": leave out all three, as the draft does; (b) "Giữ lại vài cái, tôi ghi số": keep a few, and I write their numbers | (a) |
| K56 | (a) "Được, như hình và như đã thử": yes, as in the pictures and as tried; (b) "Cần sửa, tôi ghi chỗ cần sửa": it needs changes, and I write where; (c) "Không dùng bản này, giữ khối hiện nay": do not use this version, keep the present part; (d) "Chưa thử được, tôi ghi lý do": I could not try it, and I write why | none |
| K57 | (a) "Được, như ảnh và như đã thử": yes, as in the pictures and as tried; (b) "Chưa được, tôi ghi chú chỗ cần sửa": not yet, I note where it needs changes; (c) "Cần thêm thời gian, bật lại Mac 30 phút": more time is needed, turn the Mac on again for 30 minutes | none |

What the coordinator adds (coordinator):

- K55: the three, as the list Kane saw had them: the second link to all projects, at the end of the part; the link to
  the experience page there; and, on a window of 1,100 px or less, the line under the title. They are the three that the
  text under K50 gives to 29's pictures. K55 chose the item's recommendation. Its question had not been written as a row
  of Open for Kane first, so rule 1 of [questions for Kane](rules.md#questions-for-kane) was skipped for it.
- K56 and K57 answer O27, each with its option (a), and the row leaves Open for Kane. O27, as the row held it, asked
  whether the four projects as worlds, as entry 29 builds them, shown the same way and tried on Kane's own phone, may go
  on the site: (a) yes, as shown and as tried; (b) a change, named by part, theme, language and width, made on the same
  branch and shown to Kane again; (c) not this: the home page keeps what `main` shows there, and the pull request is
  closed without a merge. Its recommendation was none beyond showing them and the try.
- K57 was asked because the look had changed after K56. [The first independent review of
  #68](https://github.com/KaneNguyen03/kanenguyen-site/pull/68#pullrequestreview-6574990251) failed the next head,
  `99f5cd48`, and in the fix each text stands on a soft ground in a dark colour of its world ([the author's comment on
  `d5d5dba0`](https://github.com/KaneNguyen03/kanenguyen-site/pull/68#issuecomment-8277879468), "B1").
- K56 and K57: a later head that shows another look goes to Kane again (coordinator).

Two decisions of Kane's of 1 January 2027 on the list of projects, said to the coordinator in chat that evening. No
question and no options stood in front of them, so the table gives them in English as the coordinator's account, not as
a quotation (coordinator).

| #   | Date       | Kane's decision, in the coordinator's account (coordinator) | The coordinator's reading (coordinator) |
| --- | ---------- | ----------------------------------------------------------- | --------------------------------------- |
| K58 | 1 Jan 2027 | The Moon Rabbit Tea Garden project is not to be in the portfolio. | The project leaves the site, on every page, in both languages. |
| K59 | 1 Jan 2027 | Kane asked whether Contact Sheet, [KaneNguyen03/contact-sheet](https://github.com/KaneNguyen03/contact-sheet), goes into the portfolio. The coordinator proposed a card on the projects page now and a world on the home page later, and Kane's answer asked the coordinator to do it. | Kane accepted the proposal as it stood: now a card on the projects page, marked as in progress, with its repository's link, as Poke Life v2 has; on the home page, a world of its own, once it has a public demo of its hybrid search. |

What the coordinator adds (coordinator):

- K58 and K59: how: [plan](plan.md) entry 31, whose pictures and words O29 showed Kane (K60). The world for
  Contact Sheet is not planned by any entry now; it is an entry of its own once the demo is public.
- K58: the home page's stage then shows three projects, and nothing takes the fourth place now. In entry 30, Poke Life
  v2 takes the place the project had in part 5.
- K58 and K59: 11's first production deploy waits for entry 31.

Kane's answers of 2 January 2027 to three questions: on what entry 31 builds, in its pull request,
[#70](https://github.com/KaneNguyen03/kanenguyen-site/pull/70); on when the site goes live; and on the CV. The questions
are the coordinator's wording, as they were put to Kane; the choices are Kane's.

| #   | Date       | Question (the coordinator's) | Kane's choice | English gloss |
| --- | ---------- | ---------------------------- | ------------- | ------------- |
| K60 | 2 Jan 2027 | "Khối ba dự án, thẻ Contact Sheet và các câu đổi, như ảnh và chữ ở trên: đưa lên site được chưa?" | "Được, như ảnh và như chữ" | Yes, as in the pictures and as in the words. |
| K61 | 2 Jan 2027 | "Cho site lên sớm với nửa dưới trang chủ còn giao diện cũ (hai ảnh ở tin trước), hay chờ đủ trang chủ mới?" | "Lên sớm, khoảng 3/1; phần còn lại thay sau" | Go live early, about 3 January; the rest is replaced later. |
| K62 | 2 Jan 2027 | "CV: thay Moon Rabbit bằng Poke Life v2, và cho tôi cài rendercv vào môi trường tạm để dựng lại PDF?" | "Được, gửi tôi xem trước khi gộp" | Yes, send it to me to look at before it is merged. |

The questions in English: the part with the three projects, the Contact Sheet card and the changed sentences, as in the
pictures and the words above: may they go on the site now? Let the site go live early with the lower half of the home
page still in the old look (two pictures in the message before), or wait for the whole new home page? The CV: put Poke
Life v2 in Moon Rabbit's place, and may I install rendercv in a temporary environment to build the PDF again? All three
were asked on Kane's tracking item at 04:10 on 2 January 2027, UTC+7, and answered there at 07:36.

What Kane had seen, in the coordinator's account (coordinator): before K60's answer, eight pictures of #70's head
`f773525b`, and in full the card's words in both languages and the changed sentences in Vietnamese, with the note that
the English ones change the same way. That list named two choices as the coordinator's: Poke Life v2 stands where the
project that leaves was the example of work with coding agents, and "issue" becomes "task" in two steps of "How I work".
Before K61's, two pictures of the home page's lower half as it stands, and two of what entry 30 puts there. The
production record between the first screen and the projects, which also stays in the old look until 30 is in, was not
named then; the coordinator named it to Kane afterwards.

The options, each a label with no detail of its own, quoted as the item showed them, with an English gloss after each;
the recommendation was the coordinator's:

| #   | Options shown | Recommended |
| --- | ------------- | ----------- |
| K60 | (a) "Được, như ảnh và như chữ": yes, as in the pictures and as in the words; (b) "Chưa, tôi muốn đổi vài chỗ (ghi bên dưới)": not yet, I want to change a few places (written below) | (a) |
| K61 | (a) "Lên sớm, khoảng 3/1; phần còn lại thay sau": go live early, about 3 January; the rest is replaced later; (b) "Chờ đủ trang chủ mới, khoảng 4 đến 5/1": wait for the whole new home page, about 4 to 5 January | (a) |
| K62 | (a) "Được, gửi tôi xem trước khi gộp": yes, send it to me to look at before it is merged; (b) "Chỉ bỏ Moon Rabbit, không thay gì; được cài": only take Moon Rabbit out, put nothing in its place; the install is allowed; (c) "Để nguyên CV": leave the CV as it is | (a) |

What the coordinator adds (coordinator):

- K60 to K62 chose the item's recommendations. All three were asked together, and they are a row each, as K36 to K38
  are.
- K60 answers O29 with its option (a), and the row leaves Open for Kane. O29, as the row held it, asked whether the home
  page's stage with three worlds and the projects page with Contact Sheet's card, as entry 31 builds them, shown in
  pictures, and the card's words and the changed sentences, in both languages, may go on the site: (a) yes, as shown;
  (b) a change, named by place and language, made on the same branch and shown to Kane again. Its recommendation was
  none beyond showing them.
- K60: a later head of #70 that looks or reads otherwise goes to Kane again (coordinator). None did: #70 merged on 2
  January 2027 as `33054ae5`, from that head with `main` merged in, which brought the CV alone.
- K61: how: [plan](plan.md) entry 11. The first production deploy no longer waits for 30. It waits for 28, 29 and 31,
  for the tower's fault that 28 names to be closed, for the CV's new file in `apps/portfolio/src/kane/assets/`, and for
  what it waited for before (coordinator). Those but the last are done since 2 January 2027. 30 reaches the live site
  by the runbook's [later deploy](runbook.md#a-later-deploy) (coordinator). Nothing else of 30 changes: O28 still
  stands before its merge.
- K62 is about the CV's source in Kane's profile repository. Here it meant that the site gets the new PDF once Kane has
  seen it there ([plan](plan.md) entry 31) (coordinator). Kane has, and the site has the file (K63).
- K61's and K62's questions had not been written as rows of Open for Kane first, so rule 1 of
  [questions for Kane](rules.md#questions-for-kane) was skipped for them.

Kane's answer of 2 January 2027 on the CV's two pages. The question is the coordinator's wording, as it was put to Kane;
the choice is Kane's.

| #   | Date       | Question (the coordinator's) | Kane's choice | English gloss |
| --- | ---------- | ---------------------------- | ------------- | ------------- |
| K63 | 2 Jan 2027 | "CV như hai trang này: gộp, rồi đưa file PDF lên site được chưa?" | "Được, như hai trang này" | Yes, as in these two pages. |

The question in English: the CV as in these two pages: may it be merged, and then the PDF put on the site? Kane had seen
both pages, and answered at 09:21 on 2 January 2027, UTC+7. The options, each a label with no detail of its own, with an
English gloss after each: (a) "Được, như hai trang này": yes, as in these two pages, which the coordinator recommended;
(b) "Chưa, tôi ghi chỗ cần sửa bên dưới": not yet, I write below where it needs changes.

What the coordinator adds (coordinator):

- K63: how: [#72](https://github.com/KaneNguyen03/kanenguyen-site/pull/72) merged on 2 January 2027 as `8278dc72`. It
  put the file of Kane's profile repository at `c15ee3fa` into `apps/portfolio/src/kane/assets/`, byte for byte.
- K63's question had not been written as a row of Open for Kane first, so rule 1 of
  [questions for Kane](rules.md#questions-for-kane) was skipped for it.

### The Free-plan test's records, 17 Dec 2026

Entry 5 ran on 17 December 2026, from 02:34 to 05:13 UTC, with the checkout's Wrangler 4.145.0 and on the
`workers.dev` address only, and was torn down the same day. Each observation is written the way
[the Free-plan test](free-plan-test.md#what-is-recorded-and-how-to-read-it) asks: recorded raw, what it suggests, what
could mislead. The figures come from the logs in `free-plan-test/` in the coordinator's evidence folder, one for each
step and one line for each request the Worker's tail recorded. Times are UTC; CPU times are the tail's, in whole
milliseconds.

**First setup.**

- Recorded: step 4's import ran the 164 statements of `db/init.sql` ("Processed 164 queries"), exit status 0, and left
  34 tables. Before setup, the status call with the setup header answered `BOOTSTRAPPING`, 34 tables, 0 users and 3
  roles, with the bindings `d1`, `kv` and `assets` true and the three R2 buckets and `queue` false. The setup page then
  made three calls, each answered 200: `seed` (56 ms of CPU), `create-owner` (67 ms) and `finalize` (3 ms). It made no
  `init` call. The status call then answered `READY`. Once `BOOTSTRAP_OWNER_SECRET` was deleted, the page and the
  status call answered 401.
- Suggests: the SQL route and the setup page complete on Free.
- Could mislead: setup ran once, on an empty database; a second run, a migration and the five posts' import were not
  tried. The import left 3 roles, fewer than the 5 the page counts as done, so `seed` ran inside the Worker. It and
  `create-owner` took more than 10 ms of CPU, and both completed.

**Sign-in CPU.**

- Recorded: step 8 sent a warm-up and twenty counted sign-ins, 10 seconds apart, each from its own address with no
  account. Each answered 401 `INVALID_CREDENTIALS`, and the tail recorded each with outcome `ok` and no exception. CPU
  time: the warm-up 98 ms; the twenty counted 24 to 158 ms, median 51 (24, 25, 25, 26, 27, 27, 41, 41, 45, 51, 51, 53,
  57, 63, 82, 85, 86, 89, 91, 158). The `GET /api/auth/csrf` before each took 0 to 10 ms. The whole tail holds 129
  requests: every one ended with outcome `ok`, and 40 took more than 10 ms. Those 40 are the 27 credentials calls that
  reached the password check (step 8's 21, five of step 9's and Kane's one), five loads of `/login`, three of
  `/api/ottaorm/organizations`, two of `/api/auth/session`, `seed`, `create-owner` and one `/api/blog/studio/state`.
- Cloudflare's [Workers limits](https://developers.cloudflare.com/workers/platform/limits/#cpu-time), as the page read
  on 17 December 2026: CPU time per HTTP request is "10 ms" on Workers Free. "Each isolate has some built-in
  flexibility to allow for cases where your Worker infrequently runs over the configured limit. If your Worker starts
  hitting the limit consistently, its execution will be terminated according to the limit configured." "When a Worker
  exceeds its CPU time limit, Cloudflare returns Error 1102 to the client with the message `Worker exceeded resource
  limits`. […] In analytics and Logpush, the invocation outcome is `exceededCpu`."
- Suggests: every password check the tail recorded took more than Free's documented 10 ms of CPU: all 27 (step 8's
  21, five of step 9's eleven and Kane's one). Step 9's other six have no CPU figure. None was terminated: no answer
  was Error 1102, and no outcome `exceededCpu`.
- Could mislead: the page puts no number on "infrequently" or "consistently", and the records do not show where
  overruns turn into terminations. They show at least 33 sign-ins that ran the password check (step 8's 21 at 10
  seconds apart, step 9's eleven at one second apart, Kane's one), none of them terminated. The tail does not say which
  isolate served a request: the highest, 158 ms, may be a new isolate's two hashes.

**Kane's own sign-ins.**

- Recorded: he reported three that worked; that report is the coordinator's account, not a log. Between 05:00:47 and
  05:02:19 the tail shows one credentials call, at 05:02:17: status 200, 50 ms of CPU. The KV key list shows a session
  made at 05:02:18. Before that call, `/login` loaded four times in two visits (05:00:47 to 05:00:48, and 05:02:05 to
  05:02:07) with no credentials call, while the session made at setup (03:23:53) was still live: `PATCH /api/users/me`
  answered 200 at 05:01:13 and 05:01:15, and that session's key had its expiry moved to 30 days after 05:01:16. The
  tail's record ends at 05:02:19; no record says when it stopped. That he gave no dashboard figures is also the
  coordinator's account, and none were recorded.
- Suggests: at least one sign-in with his own password worked on Free, at 50 ms of CPU, inside the counted range. The
  records cannot show whether the other two of his three were sign-ins with his password too.
- Could mislead: in the browser a visit with a live session and a sign-in with a password look alike, so "three that
  worked" was read two ways; the credentials call in the tail and a new session key in KV tell them apart. The tail
  misses requests under a burst (the limiter, below), so a call missing from it is not proof by itself. The key list as
  kept is cut off after four keys.

**The sign-in limiter.**

- Recorded: step 9, after a 65-second pause, started twenty sign-ins one second apart, from 04:50:04 to 04:50:22, each
  from its own address. The first eleven answered 401 `INVALID_CREDENTIALS`, the last nine 429 with code
  `RATE_LIMITED`, none with a `Retry-After` header. None answered `TOO_MANY_ATTEMPTS`. The tail recorded 23 of the
  step's 40 requests: 17 of the 20 csrf calls, and 6 of the 20 sign-ins (five 401s, and one 429 at 1 ms of CPU).
- Suggests: the sign-in limiter exists on Free and refuses within twenty quick tries.
- Could mislead: the binding is set to 10 per 60 seconds and the twelfth try was the first refused; how it counts was
  not verified. The tail missed 17 requests in 19 seconds, so this step's record is the client's answers.

**KV.**

- Recorded: the deploy listed `env.OBCF_KV` as a KV namespace binding, and the status call before setup said
  `kv: true`. Step 10 read `_ottabase:platform_state` through the API: `READY`, exit status 0.
- Suggests: the Worker wrote KV through its binding on Free.
- Could mislead: step 10 reads through the API, so it shows the write only.

**The uploads limiter.**

- Recorded: the deploy listed `env.OBCF_RATE_LIMITER_UPLOADS (ratelimit)`.
- Suggests: only that Free accepted the binding; it was never called.

**The teardown.**

- Recorded: `wrangler delete` (the Worker), `wrangler d1 delete` and `wrangler kv namespace delete` each exited 0. Then
  `wrangler d1 list` and `wrangler kv namespace list` showed neither name, Wrangler said the Worker does not exist (code
  10007), the address answered 404 to `GET /`, and the filled config was gone from the checkout. The account had a
  `workers.dev` subdomain before the test, so step 5 registered none. The records do not show the token's revocation,
  which is Kane's.
- Suggests: nothing the test created with the token is left on the account.
- Could mislead: a 404 alone does not show the Worker gone, since the live Worker answered 404 to a `GET /login` not
  sent the way a browser sends it (step 7's record). Wrangler's "does not exist" is what shows it.

### Kane's standing rules for agent work (undated)

1. No code comments beyond a short keep list: licence headers, a rule forced by a dependency, platform, vendor or
   protocol with its link, justified lint suppressions, doc comments on a public API, and issue or RFC links.
2. An install, or a write to GitHub, that a brief does not name is asked first.
3. Agents never deploy and never merge.
4. Tests and their logs are kept.
5. Documents live in one place in the repository, with an index ([`site/docs/`](README.md)).

### What Kane publishes on purpose

His current site, [KaneNguyen03/Porfolio](https://github.com/KaneNguyen03/Porfolio) at `6a54247`, shows these about him,
and his pages here may show them too. They are listed by what they are, not written out, so this repository does not
repeat them:

- his public contact email: the `mailto:` link in the no-JavaScript block of `index.html`, and `personalInfo.email` in
  `src/data/portfolio.en.ts` and `src/data/portfolio.vi.ts`;
- his public profile links, GitHub and LinkedIn: `personalInfo.github` and `personalInfo.linkedin` in the same files, and
  the links in `index.html`;
- his phone number and his city: `personalInfo.phone` and `personalInfo.location` in the same files.

Other people's details on that site are not his to publish and are not on this list: the references, the two referees'
names, positions and email addresses in `references`, in the same data files. Kane chose to leave them out altogether
(K17). The [private-detail scan](rules.md#evidence) allows the first item in hand-written lines of his own pages; the
scan does not look for the others.

Nor are the details of other people and organisations that seven of his project pictures show: client lists, contact
addresses, people's names and a username, a test environment's host, an actor's face. K18 says what happens to them,
and plan entry 13 does it. The scan cannot find them: it does not read text drawn in a picture.

## Open for Kane

Each question is asked the way [the rules](rules.md#questions-for-kane) say, and the entry named under "Waits" cannot
pass the point named there until his answer is recorded above. The recommendation is the coordinator's, and it is only a
recommendation.

| #  | Question                                                                                         | Options                                                                                                                                                                         | Recommendation (the coordinator's)                                                                                                                                                                                           | Asked                       | Waits                                                                 |
| -- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | --------------------------------------------------------------------- |
| O4 | The check thresholds the writer's dry runs settle; the sources are answered (K33)                | The values 25's dry runs measure.                                                                                                                                               | The thresholds 25 measures.                                                                                                                                                                                                  | After 25's dry runs         | 25 cannot merge (thresholds)                                          |
| O9 | Where does the writer's message about each run go?                                               | (a) the scheduler's own notice of the run; (b) email; (c) a chat Kane already uses.                                                                                            | (a): no new account or key.                                                                                                                                                                                                  | When 10c is briefed         | 10c cannot merge                                                      |
| O21 | May 27's run publish one test post on the deployed site for a time, to try on the real D1 the largest post the writer's routes take? [The review of #44](https://github.com/KaneNguyen03/kanenguyen-site/pull/44#pullrequestreview-6519615806) measured, on a local D1 at `ba7b3026` only, a fingerprint of 1,566,486 bytes for a post and a translation each sent at 256 KiB with apostrophes ([plan](plan.md) entry 9b). | (a) yes: published, and taken down at once. 27's run comes after 11's (K44), so `kanenguyen.com` then points at the new site, and while the post is live it is public there and at the Worker's own `workers.dev` address: on its own page; in the English and Vietnamese blog lists, which read the blog API's list (`apps/portfolio/src/kane/pages/BlogPage.tsx:19`), and that list takes every published post of the site, with no organization filter in platform mode (`packages/ottablog/src/router/handlers.ts:748-752`, `:1767-1773`); in `/rss.xml` and `/vi/rss.xml` (`apps/portfolio/worker/lib/kane-feeds.ts:76-111`, `:165-166`); in `/sitemap.xml`, unless it is sent with `noIndex` (`:43-72`, `:64`, `:164`); and in the blog API's own list, feed and sitemap (`packages/ottablog/src/router/router.ts:39-42`; the same review's local run). The feeds and the sitemap name its address under `https://kanenguyen.com` (`kane-feeds.ts:34`; `apps/portfolio/worker/lib/blog-seo-inject.ts:4`), and are sent with `Cache-Control: public, max-age=3600` (`kane-feeds.ts:174`). (b) no: nothing is published for a test, and the fingerprint's size stays a figure measured on a local D1, a named limit of entries 9b and 27. (c) no test post on the site: the same publish is tried against a second database and Worker made for the check and removed after it, which is a change on his Cloudflare account. | (b). If the real D1 refused that value, in the read that takes the fingerprint or in the write that binds it (`apps/portfolio/worker/routes/blog-writer.ts:363-365`, `:404-416`), the publish would answer 500 `BLOG_WRITER_FAILED` (`:432-433`, `:174-180`) and put nothing live: each runs as one D1 batch, and an error in it is thrown on to the route (`packages/ottaorm/src/base/BaseModel.ts:1887-1893`; `packages/db/src/drizzle/drizzle-d1.ts:81-95`); a batch's writes commit or roll back together ([D1's reference](https://developers.cloudflare.com/d1/worker-api/d1-database/#batch)), so the post and its translation stay drafts with their report, as 9b's test shows for a statement refused inside the batch (`apps/portfolio/worker/routes/__tests__/blog-writer.test.ts:517-538`). That is a failed day (plan entry 10c), not a post live that its report does not cover. | When 27 is briefed | 27 cannot merge |
| O22 | A post that cites a GitHub release is checked by the second model (C06b) against that release's text: for each source a post cites, C06b sends the stored copy's title, publisher, publication date and extracted text (`site/writer/lib/claims.mjs:49`, `site/writer/lib/content.mjs:238-242`), and for a release that copy is the release's own page on `github.com` ([plan](plan.md) entry 24). The same happens when a post cites an address on another listed host that redirects to a release page: the fetcher follows a redirect to any address the list allows (`site/writer/lib/fetch.mjs:244-276`), and C06b is sent the copy it reached although C02 refuses the link (`site/writer/lib/checks.mjs:159-161`, `:171`, `:377-392`, `:451-456`); [the confirmation of #54](https://github.com/KaneNguyen03/kanenguyen-site/pull/54#pullrequestreview-6540474346) names this as a limit, and found no such redirect on any listed source (N1). A release's text names its contributors by their handles, and some by a name without a handle, such as a commit author's in parentheses. May that text be sent to the second model's provider as it is? | (a) yes, as it is: it is text GitHub already publishes, and the writer's own check (C13) refuses a post whose title, excerpt or prose outside its code blocks names a handle that a release it cites holds, with the exceptions in `writer.md`, "Limits"; a name without a handle passes C13, so a post can still name a contributor that way, which the text above K36's question said the writer would not do ([the confirmation of #49](https://github.com/KaneNguyen03/kanenguyen-site/pull/49#pullrequestreview-6524037660), N-d; [plan](plan.md) entry 24, "No contributor is named"); (b) yes, with the handles taken out of the text before it is sent, which is a change in entry 25; a name without a handle would still be sent, and would still pass C13, as under (a); (c) no: posts that cite a GitHub release are not checked by the second model, so the writer does not write from releases until this changes. | (a). | When 25 is briefed | 25 cannot send the second model a post that cites a GitHub release, or an address that redirects to one (coordinator); its other real runs can |
| O28 | The other parts of the new home page, and the whole page with them, as entry 30 builds them, shown the same way: may they go on his site? These are named to Kane in words as well: part 5 links to Poke Life v2, which the finished draft leaves out (K50); the first sentence of Cloud's `proof`, which the finished draft leaves out too, and which no page has shown since 28 (the text under K50); and the drawn details of today's home page that the finished draft does not have ([plan](plan.md) entry 30, "Leaves"), by part. Every part's head: the thin line above it. Links that stay on this site: the small arrow after them, and at the end of each post. Production record: the frame and ground of the four number cards; the lines above and between the jobs. How I work: the four icons in circles; the line that fills with green as the page scrolls; the line above the two links. Stack: the coloured square before each layer's name; the line under each name. Certificates: the first one's green frame and its lift when pointed at, in whose place the draft has a ground of warm colour; the line above its date. Writing: the round frame of each tag. Contact: the card's frame, its dotted grid, its green glow, the ring that pulses round its status dot, and the envelope on the email button. Footer: the line above it and the one above its last row. | (a) yes, as shown; (b) a change, named by part, theme, language and width, made on the same branch and shown to him again; (c) not this: the home page keeps what `main` shows there, and the pull request is closed without a merge. | None beyond showing them. | When 30's pictures are made and CI is green | 30 cannot merge |

## The coordinator's choices (Kane may change any)

A choice stays the coordinator's only when it spends nothing of Kane's, publishes nothing under his name, sets nothing
the public can do, removes nothing of his, and can be undone. Anything else is a question in the table above. F and R
numbers point to the [trial findings](trial-findings.md). Numbers C4, C5, C8, C15, C16 and C17 are retired: they were
Kane's, and became K10 to K13 and O1 to O3. C9 is retired too: Kane's answer K27 replaced it.

| #   | Choice                                                                                                                                                                                                                                                                  | Why                                                                                                                                       | Used by    |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| C1  | The app is `apps/portfolio`, Worker name `portfolio`.                                                                                                                                                                                                                   | The trial's patches target `apps/portfolio` and apply as they are ([trial](trial-findings.md) F22).                                      | 2 onward   |
| C2  | Kane's page code lives in `apps/portfolio/src/kane/`. His home page is the app's `index.html`; the framework's shell moves to `app.html`.                                                                                                                                | The layout the trial proved (F20, F22).                                                                                                   | 6, 7a, 7b  |
| C3  | Site documents live in `site/docs/`; other site-owned files outside the app live under `site/` (writer, update scripts, the checks).                                                                                                                                               | The update procedure never writes there ([rules](rules.md#where-site-documents-live)).                                                    | all        |
| C6  | Bindings kept: D1, KV, assets, version metadata, both rate limiters. Removed: queue, Durable Object, the three R2 buckets, AI, Browser, Images, Analytics Engine, the cron. `wrangler.jsonc` itself is edited; no lean copy.                                           | The set the trial ran (F17); a copy would miss bindings upstream adds later (trial report section 8).                                    | 3          |
| C7  | The framework's page-view tracking is switched off: the app no longer calls `usePageViewTracking()`. `POST /api/analytics/track` stays and answers 503 without its binding. Kane's pages send nothing. Counting visits is a later, separate decision.                 | Without Analytics Engine every framework page sends a request that fails (F18).                                                           | 3          |
| C10 | Post images use `data.image` with an address from the site's own static assets. The writer sends no images. No R2.                                                                                                                                                     | The renderer reads only `data.image` (R2, F25); uploads need R2 (F17); images from sources carry copyright.                              | 8c, 10a    |
| C11 | One share image for every page and post: the current site's `public/og-image.jpg`.                                                                                                                                                                                      | The preset strips the `og` package (F7, F26).                                                                                             | 8b         |
| C12 | Feeds and maps at the root: `/rss.xml` (English), `/vi/rss.xml` (Vietnamese), `/sitemap.xml` built by the site, `/robots.txt` static.                                                                                                                                  | The framework's sitemap is malformed and its feeds sit under `/api/blog/` (F27).                                                          | 8d         |
| C13 | First-load budget for the home page: at most 192,081 bytes gzipped (the current site, `trial:logs/54-porfolio-first-load.txt`); three.js outside the entry; the editor chunk never preloaded by a public page.                                                         | No heavier than the site it replaces (F8, F21).                                                                                           | 6          |
| C14 | One writer post per UTC day.                                                                                                                                                                                                                                            | One calendar everyone can compute.                                                                                                        | 9a, 10c    |
| C18 | The writer's code is in `site/writer/`, Node's standard library only (no installs). A post's code example is not executed in the first version.                                                                                                                       | Running examples needs a toolchain installed on the build server, which Kane has not approved.                                            | 10a to 10c |
| C19 | Pull request 12 (staying current) runs after 4 instead of last, and may run beside 6.                                                                                                                                                                                  | [Plan, changes to the proposed order](plan.md#changes-to-the-proposed-order).                                                             | 12         |
| C20 | Pull requests are merged with a merge commit, never squashed.                                                                                                                                                                                                           | Generated and copied files stay in their own commits, so the line count and the copy check stay repeatable ([rules](rules.md#size)).     | all        |
| C21 | No deploy from CI, and no Cloudflare credential on GitHub. Kane deploys (K46).                                                                                                                                                                                           | A token on GitHub widens who can deploy.                                                                                                  | 11         |
| C22 | CI runs on the Node version `.nvmrc` names (24).                                                                                                                                                                                                                        | The trial ran only Node 26, where 20 tests fail for Node's own reasons (F7).                                                              | 2          |
| C23 | Everything the Free-plan test creates is removed when the test ends, including when it stops early at any step, unless Kane says to keep it.                                                                                                                                                                       | It holds test data only, and a live Worker left on his account would be his to watch.                                                     | 5          |
| C24 | `apps/otta-web` stays as it is. Entry 12 records that, under the `apps` map, upstream's template changes reach `apps/portfolio` instead of it. Since the first update ([#22](https://github.com/KaneNguyen03/kanenguyen-site/pull/22)), ten tests of upstream's command-line package fail because they read it as it was at the old base: 5 of 7 in `packages/cli/src/__tests__/template-assets-routing.test.ts` and 5 of 6 in `packages/cli/src/__tests__/strip-package-scripts.test.ts` ([#22's review](https://github.com/KaneNguyen03/kanenguyen-site/pull/22#pullrequestreview-6482628068), N2). CI does not run them; the root `pnpm test` does. Two ways out: (a) delete the folder, or (b) leave it and say so. (a) is more than one commit: the folder and the root `package.json` are upstream's, so an entry of its own says so first and records each change as [the rules](rules.md#upstream-files-and-site-files) ask, and the lockfile drops the folder's importer only in a `Generated-by` commit of its own ([rules](rules.md#size)). Recommended: leave it, and this row says so. Deleting it would not make the ten pass, since they read its files; and more than the folder names it: four more test files of that package, the lockfile's importers (`pnpm-lock.yaml:511`), and the root `package.json`, as `defaultApp` and in three scripts. The coordinator confirmed on 24 December 2026 that `apps/otta-web` stays, and that the ten tests of upstream's command-line package stay failing, outside CI, until an entry removes the folder as (a) describes. | It is upstream's template, not Kane's: keeping it spends nothing, publishes nothing, sets nothing public, and removing it later takes an entry of its own, as (a) describes. | 12         |
| C25 | If a sign-in, the setup or the writer's daily call ever ends with Error 1102 or outcome `exceededCpu`, the coordinator puts the Paid question (K15) to Kane again, with that record. Nobody changes the plan without his answer. Where it shows, in Cloudflare's words: "In the dashboard, this appears as `Exceeded CPU Time Limits` under **Metrics** > **Errors** > **Invocation Statuses**. In analytics and Logpush, the invocation outcome is `exceededCpu`." ([limits](https://developers.cloudflare.com/workers/platform/limits/#cpu-time)) | K15 was made from records in which no request was terminated, and Cloudflare terminates a Worker that hits its CPU limit consistently ([the records](#the-free-plan-tests-records-17-dec-2026)). | 9a onward |
| C26 | The site's fonts (K16) come from Fontsource's npm packages at the versions plan entry 6a names, bundled by Vite into the app's static assets; no font file is committed. Archivo (K45) comes the same way, for the home page only, at the version entry 28 names; the other pages keep the fonts they have, and once 30 has merged the home page loads Archivo alone. The font files are outside C13's budget, and the budget script lists them apart; their `@font-face` rules, in the entry's stylesheet, are inside it. The admin's Appearance pages (`apps/portfolio/src/pages/admin/appearance/`), which list and preview Google's fonts for a brand kit (`packages/brand-engine/src/fonts/google-fonts.ts`), stay as the framework has them, and a font or preset Kane picks there brings Google's link back to the framework's pages. | A versioned package, with its licence and the lockfile's checksum, is a download a brief can name exactly. The current site's 192,081 bytes hold no font, since its fonts came from Google, so counting them now would compare unlike with unlike; a browser fetches only the subsets a page's text needs. Leaving the Appearance pages as the template has them is a choice: they are the site's files (`apps/portfolio/**`, [rules](rules.md#upstream-files-and-site-files)), but the font list and the presets they show are upstream's (`packages/brand-engine/src/fonts/google-fonts.ts`, `packages/brand-engine/src/themes/`), and changing the pages would make this admin differ from the template's, which every update (12) would then have to merge. They are Kane's own tool, behind sign-in. | 6a, 6b, 28, 30 |
| C27 | A password-protected post is not there for a visitor: it answers Kane's 404 and is in no list Kane's pages show. Made while 8a was built ([#19](https://github.com/KaneNguyen03/kanenguyen-site/pull/19)), on 23 Dec 2026, and recorded here after it merged. Its limit, as [#19's second review](https://github.com/KaneNguyen03/kanenguyen-site/pull/19#pullrequestreview-6478512275) names it (N5): the framework's own API still returns such a post's title, excerpt, password hint and tags (`/api/blog/posts/by-slug/<slug>`), and lists it in the posts list (`/api/blog/posts`, which 8a's list reads) and in the feed (`/api/blog/rss`); never its body. Nothing is exposed while no such post exists. What closes it: 11's runbook tells Kane not to create one, until an entry filters it in the site's own routes. | This site has no visitor accounts (K10) and no password posts. | 8a, 8b, 16, 8d, 11 |
| C28 | The writer's boundary refuses a block type Kane's post page does not show: as 9a merged, `warning`, `delimiter` and `references`. Plan entry 9c teaches the page to show the three, then 9b's boundary takes them again; [the writer study](writer-study.md)'s C09, which asks for one references block in every writer post, stays as it is. The coordinator's choice, of 26 December 2026; Kane may change it. | Otherwise a writer post goes live with a block missing for readers, its reference list among them ([the first review of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#pullrequestreview-6511098749), S1). | 9a, 9c, 9b, 10a |
| C29 | At most 10 drafts created by the writer in one UTC day, the day the publish limit uses (`apps/portfolio/worker/routes/blog-writer.ts:117`, `:406`); the next is refused. The coordinator's choice, of 26 December 2026, the number included; Kane may change it. | Nothing caps the writer's drafts today: one address can write about 145 MB an hour, against the Free plan's 500 MB a database ([the first review of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#pullrequestreview-6511098749), N2). | 9b |
| C30 | A writer post's item in the feeds names the agent as its author; Kane's own items stay as they are. The coordinator's choice, of 26 December 2026; Kane may change it. | K14 has the agent's posts show a name of the agent's own, and today a feed item carries no author, so a reader cannot tell a writer post's item from one of his ([the first review of #39](https://github.com/KaneNguyen03/kanenguyen-site/pull/39#pullrequestreview-6511098749), N7). | 9b |
| C31 | A platform admin whose browser holds no choice of scope starts the admin in Platform scope, where the site's posts are: plan entry 23's fix, one line in `resolveEffectiveOrgId` (`apps/portfolio/src/lib/auth.ts:97`) and its test (A1). A choice the browser holds still wins. While he has one organization, a pick of the workspace lasts until the app clears his session in that browser (at sign-out, on a 401 that ends the session, or after a password change); after that, and in a browser that holds no pick, the admin opens in Platform scope. Not taken: Kane with no workspace (A2'), which changes the sign-in hook and create-owner, and the posts carrying his workspace (B1), which leaves their translations out of the Vietnamese list. The coordinator's choice, of 26 December 2026; Kane may change it. | Without it, a browser that does not hold the pick, because it never made it or because the app has cleared his session there since, shows an admin without his posts, and a post he creates there gets his workspace's organization, outside the site's posts in the admin's Platform list. It changes no server code ([plan](plan.md) entry 23, its first step). | 23, 10c, 11 |
| C32 | The writer's key links a post only to tags that already exist and belong to the site, and creates none: it looks up each tag it is sent by its slug among the tags of type `post` with no organization in the site's app, refuses an unknown one with 422 `UNKNOWN_TAG` (`apps/portfolio/worker/routes/blog-writer.ts:282-286`), and then writes links only (`:288-296`). The coordinator's choice, of 26 December 2026; Kane may change it. | With a key that could create tags, a leaked key could put tags of any name on his site: a post's page shows its tags' names (`apps/portfolio/src/kane/pages/BlogPostPage.tsx:107-110`), and the blog API answers for a tag by its slug (`packages/ottablog/src/router/router.ts:49`); a tag page itself answers Kane's 404 (K25; `apps/portfolio/cloudflare-worker.ts:133-144`). A new tag is one Kane creates in the admin, where it gets no organization in either scope ([the review of #43](https://github.com/KaneNguyen03/kanenguyen-site/pull/43#pullrequestreview-6514107438), item 2), so the key can link one he makes for posts at once ([the review of #44](https://github.com/KaneNguyen03/kanenguyen-site/pull/44#pullrequestreview-6519615806), the author's choice 1). | 9b, 10a |
| C33 | A reader sees a level-2 heading directly before the references block of a writer post: "References" in an English post, "Nguồn tham khảo" in a Vietnamese one; the two words are values of the writer's config. Whether the candidate carries the heading and a check holds it, or the checking script adds it, is 10a's to choose and report. The coordinator's choice, of 27 December 2026; Kane may change it. | The references block has no heading of its own, so at the end of a post it reads as an unlabelled list of links, in both languages ([the review of #42](https://github.com/KaneNguyen03/kanenguyen-site/pull/42#pullrequestreview-6513081106), N7), and [the writer study](writer-study.md)'s C09 does not ask for one. | 10a, 10b |
| C34 | The writer's fetcher sends `kanenguyen-writer/1.0 (+https://kanenguyen.com)` as its `User-Agent` to every site it reads: a name with the site's address, the form Kane chose (K37). Plan entry 24 sets it in the writer's config. The coordinator's choice, of 28 December 2026, the string included; Kane may change it. | K37 settles the form, not the string. Entry 24 sets it, not 10c, because 24 is the first entry to read GitHub's REST API, whose documentation says that "All API requests must include a valid `User-Agent` header", which "identifies the user or application that is making the request", and recommends "the name of your application" ([getting started with the REST API](https://docs.github.com/en/rest/using-the-rest-api/getting-started-with-the-rest-api), "User-Agent", read for [#49](https://github.com/KaneNguyen03/kanenguyen-site/pull/49) at 20:37 UTC on 27 December 2026). | 24, 10c |
| C35 | The cutover sets no mail secret and binds no mail provider, as the configuration on `main` has it: `apps/portfolio/wrangler.jsonc` holds the `OBCF_EMAIL` binding commented out (`:126-130`, `:270-274`) and sets no mail variable. So no sign-in link and no reset mail goes out ([plan](plan.md) entry 11). The coordinator's choice, of 29 December 2026; Kane may change it. | Kane, the only one who can sign in (K10), signs in with his password, and first setup needs no mail. The runbook says how he gets back in if he forgets it. | 11 |
