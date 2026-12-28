import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const config = JSON.parse(readFileSync(new URL('../config.json', import.meta.url)));
export const RUN = '2026-12-20';

const entry = (id, host, path, more = {}) => ({
    id, host, path, feed: `https://${host}/feed.xml`, publisher: `${id} team`, area: id, licence_class: 'open',
    licence_name: 'CC BY 4.0', licence_url: `https://${host}/licence`, enabled: true, ...more,
});
export const entries = [
    entry('alpha', 'alpha.example', '/notes/[a-z0-9-]+'),
    entry('beta', 'beta.example', '/r/[0-9.]+', { query: 'tab=[a-z]+', licence_class: 'repo' }),
    entry('gamma', 'gamma.example', '/[a-z]+', { licence_class: 'all-rights-reserved' }),
    entry('off', 'off.example', '/[a-z]+', { enabled: false }),
];

const SENTENCES = {
    en: [
        'The Widget cache now keeps a warm entry for 12 minutes before it reads the store again.',
        'A loader that asked for one key twice in Widget 1.0 waited on two reads, and now it waits on one.',
        'Teams that pinned Widget 1.0 can move in two steps, first the types and then the runtime.',
        'Callers of Widget 2.0 keep their imports as they are, since no name changed.',
        'The change is small in code, but it moves where the cost of a cold start is paid in Widget 2.0.',
    ],
    vi: [
        'Bộ đệm Widget giờ giữ một mục còn ấm trong 12 phút trước khi đọc lại kho dữ liệu.',
        'Một trình nạp hỏi cùng một khóa hai lần trong Widget 1.0 từng phải chờ hai lần đọc, nay chỉ còn một.',
        'Các nhóm đã ghim Widget 1.0 có thể chuyển theo hai bước, trước là các kiểu rồi đến phần chạy.',
        'Mã gọi Widget 2.0 giữ nguyên các lệnh nhập của mình, vì không tên nào đổi.',
        'Thay đổi nhỏ về mã, nhưng nó dời chỗ trả chi phí của lần khởi động lạnh trong Widget 2.0.',
    ],
};
const EXAMPLE = {
    en: 'The example passes a lifetime in seconds to <code>createCache</code> once, at start. Each later read goes through the store that <code>createCache</code> gives back.',
    vi: 'Ví dụ truyền thời hạn tính bằng giây cho <code>createCache</code> một lần, lúc khởi động. Mỗi lần đọc sau đi qua kho mà <code>createCache</code> trả về.',
};
const ANALYSIS = {
    en: 'The trade is a little more memory held for fewer reads on a cold start. For most services that is a good trade, since memory is cheaper than waiting. A service that runs short of memory first should keep the old setting for now.',
    vi: 'Cái giá là giữ thêm một ít bộ nhớ để đọc ít hơn khi khởi động lạnh. Với phần lớn dịch vụ đó là một trao đổi tốt, vì bộ nhớ rẻ hơn thời gian chờ. Dịch vụ nào thiếu bộ nhớ trước thì nên giữ thiết lập cũ lúc này.',
};
const DATED = {
    en: 'Release 2.0 was published on 18 December 2026, so pin that date in your notes.',
    vi: 'Bản 2.0 được phát hành ngày 18 tháng 12 năm 2026, nên hãy ghi lại ngày đó.',
};
const WORDS = {
    en: { title: 'A made-up widget release moves the cost of cold starts', what: 'What changed', example: 'An example', tradeoffs: 'Tradeoffs', see: 'See <a href="https://beta.example/r/2.0">the release</a>.', types: '<b>Types first.</b>', release: 'Release', reads: 'Reads', order: 'Upgrade order' },
    vi: { title: 'Bản Widget mới dời chi phí khởi động lạnh', what: 'Điều gì đã đổi', example: 'Một ví dụ', tradeoffs: 'Được và mất', see: 'Xem <a href="https://beta.example/r/2.0">bản phát hành</a>.', types: '<b>Kiểu trước.</b>', release: 'Bản phát hành', reads: 'Số lần đọc', order: 'Thứ tự nâng cấp' },
};
const EXCERPT = {
    en: 'The made-up widget toolkit now shares one read between callers that ask for the same key, and keeps entries warm longer.',
    vi: 'Bộ công cụ widget giả định nay dùng chung một lần đọc cho những ai hỏi cùng một khóa, và giữ các mục ấm lâu hơn.',
};

export const text = (n, from = 0, language = 'en') => {
    const out = [];
    for (let i = from; out.join(' ').split(' ').length < n; i++) out.push(SENTENCES[language][i % SENTENCES[language].length]);
    return out.join(' ');
};
const p = (id, n, from, language, extra = '') => ({ id, type: 'paragraph', data: { text: `${text(n, from, language)}${extra}` } });
const h = (id, words) => ({ id, type: 'header', data: { text: words, level: 2 } });

function blocks(language) {
    const w = WORDS[language];
    return [
        { id: 'p0', type: 'paragraph', data: { text: `${text(40, 0, language)} ${w.see}` } },
        h('h1', w.what),
        p('p1', 120, 1, language),
        { id: 'l1', type: 'list', data: { style: 'unordered', items: [{ content: text(20, 2, language), items: [] }, { content: `${w.types} ${text(20, 3, language)}` }] } },
        h('h2', w.example),
        p('p2', 100, 2, language, ` ${EXAMPLE[language]}`),
        { id: 'c1', type: 'code', data: { code: 'const cache = createCache({ ttl: 720 });\nawait cache.get("key");', language: 'typescript' } },
        h('h3', w.tradeoffs),
        p('p3', 120, 3, language, ` ${ANALYSIS[language]}`),
        { id: 't1', type: 'table', data: { withHeadings: true, content: [[w.release, w.reads], ['1.0', '2'], ['2.0', '1']] } },
        { id: 'w1', type: 'warning', data: { title: w.order, message: `${text(20, 4, language)} ${DATED[language]}` } },
        { id: 'q1', type: 'quote', data: { text: 'Keys are read once.', caption: '<a href="https://beta.example/r/2.0">Beta</a>', alignment: 'left' } },
        p('p4', 120, 4, language),
        { id: 'd1', type: 'delimiter', data: {} },
        {
            id: 'r1',
            type: 'references',
            data: {
                style: 'numbered',
                items: [
                    { id: 's1', url: 'https://alpha.example/notes/widgets-two', title: 'Widgets two', authors: 'alpha team', accessedDate: RUN, note: 'CC BY 4.0' },
                    { id: 's2', url: 'https://beta.example/r/2.0', title: 'Release 2.0', authors: 'beta team', year: '2026', accessedDate: RUN },
                ],
            },
        },
    ];
}

export function goodCandidate() {
    return {
        run_id: RUN,
        language: 'en',
        title: WORDS.en.title,
        slug: 'a-made-up-widget-release-moves-the-cost-of-cold-starts',
        excerpt: EXCERPT.en,
        tags: ['typescript'],
        primary_source_url: 'https://alpha.example/notes/widgets-two',
        writer_model: 'written by hand for a test',
        outline: { what_changed: 'h1', example: 'h2', tradeoffs: 'h3' },
        blocks: blocks('en'),
        translation: { language: 'vi', title: WORDS.vi.title, slug: 'ban-widget-moi-doi-chi-phi-khoi-dong-lanh', excerpt: EXCERPT.vi, blocks: blocks('vi') },
    };
}

const SOURCE_TEXT = {
    alpha: 'Widget 2.0 is out today. In this release a warm entry lives in the Widget cache for 12 minutes, and only after that is the backing store read once more. Under Widget 1.0, a key requested two times by the same loader cost two separate reads of the store; the new code path coalesces them into a single read that both callers share. Upgrading from 1.0 happens in two stages, types and then runtime. The createCache function accepts a ttl option measured in seconds. Memory use grows a little with the longer lifetime of entries, which most deployments will not notice.',
    beta: 'Release 2.0 of the Widget toolkit was published on 18 December 2026. Keys are read once. No export of the public API got a new name in this release, so no import has to change. The types package ships first, and the runtime package follows it a week later.',
    other: 'Plain notes about another subject, written for this test only, with nothing in common with the post. They list a few facts about gardening tools and the weather in spring, and they end here.',
};
const PAGE = (title, body) => `<!doctype html><html><head><title>${title}</title></head><body><main><h1>${title}</h1><p>${body}</p></main></body></html>`;

export function world() {
    const dir = mkdtempSync(join(tmpdir(), 'writer-test-'));
    const manifest = { run_id: RUN, documents: [], refused: [] };
    const bodies = [];
    const fetched = (url, { title = 'A page', body = SOURCE_TEXT.other, status = 200, type = 'text/html; charset=utf-8', final = url } = {}) => {
        const n = manifest.documents.length + 1;
        const bytes = Buffer.from(PAGE(title, body));
        bodies.push(body);
        writeFileSync(join(dir, `${n}.raw`), bytes);
        const row = { n, url, final_url: final, status, content_type: type, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'), file: `${n}.raw`, title };
        manifest.documents.push(row);
        return row;
    };
    const rewrite = (i, body, title = manifest.documents[i].title) => {
        const row = manifest.documents[i];
        const bytes = Buffer.from(PAGE(title, `${bodies[i]} ${body}`));
        writeFileSync(join(dir, row.file), bytes);
        Object.assign(row, { bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') });
    };
    fetched('https://alpha.example/notes/widgets-two', { title: 'Widgets two is out', body: SOURCE_TEXT.alpha });
    fetched('https://beta.example/r/2.0', { title: 'Release 2.0', body: SOURCE_TEXT.beta });
    const robots = {
        'alpha.example': { status: 200, text: 'User-agent: *\nDisallow: /notes/held-\n' },
        'beta.example': { status: 404, text: '' },
        'gamma.example': { status: 404, text: '' },
        'off.example': { status: 404, text: '' },
    };
    const history = [];
    return { dir, manifest, robots, history, fetched, rewrite, ctx: (more = {}) => ({ config, entries, run_id: RUN, dir, manifest, robots, history, published: {}, ...more }) };
}
