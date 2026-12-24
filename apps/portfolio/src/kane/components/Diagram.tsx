import { Code, type CodeBlockData } from '@ottabase/ottarenderer';
import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../contexts/ThemeContext';

const THEMES = {
    light: {
        darkMode: false,
        background: '#ffffff',
        primaryColor: '#f1f5f9',
        primaryTextColor: '#0f172a',
        primaryBorderColor: '#0f172a',
        lineColor: '#16a34a',
        secondaryColor: '#e2e8f0',
        tertiaryColor: '#f8fafc',
        fontFamily: 'inherit',
    },
    dark: {
        darkMode: true,
        background: '#0b1222',
        primaryColor: '#111a2e',
        primaryTextColor: '#f8fafc',
        primaryBorderColor: '#94a3b8',
        lineColor: '#4ade80',
        secondaryColor: '#111a2e',
        tertiaryColor: '#0b1222',
        fontFamily: 'inherit',
    },
};

const KINDS = new Set(['flowchart', 'flowchart-v2']);
const MAX_TEXT = 5000;
const OUTSIDE = /\\|url\(\s*(?!['"]?\s*#)|image-set\(|@import/i;
let renders = 0;

const keys = (config: object): string[] =>
    Object.entries(config).flatMap(([key, value]) =>
        value && typeof value === 'object' && !Array.isArray(value) ? [key, ...keys(value)] : [key],
    );

const dropped = (name: string, value: string) =>
    name.startsWith('on') ||
    (name === 'style'
        ? OUTSIDE.test(value)
        : /(^|:)(href|src|srcset)$/.test(name)
          ? !value.trim().startsWith('#')
          : !name.startsWith('xmlns') && /^\s*(\/\/|[a-z][\w+.-]*:)/i.test(value));

function contain(svg: string): DocumentFragment {
    const template = document.createElement('template');
    template.innerHTML = svg;
    for (const element of template.content.querySelectorAll('*')) {
        if (element.localName === 'a') element.replaceWith(...element.childNodes);
        else if (element.localName === 'style' && OUTSIDE.test(element.textContent ?? '')) element.remove();
        for (const { name, value } of Array.from(element.attributes)) {
            if (dropped(name, value)) element.removeAttribute(name);
        }
    }
    return template.content;
}

async function draw(code: string, theme: keyof typeof THEMES): Promise<DocumentFragment> {
    const { default: mermaid } = await import('mermaid');
    mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        theme: 'base',
        themeVariables: THEMES[theme],
        fontFamily: 'inherit',
        suppressErrorRendering: true,
        maxTextSize: MAX_TEXT,
        dompurifyConfig: {
            USE_PROFILES: { html: true },
            FORBID_TAGS: ['a', 'audio', 'img', 'input', 'picture', 'source', 'style', 'track', 'video'],
            FORBID_ATTR: ['background', 'style'],
        },
        secure: keys(mermaid.mermaidAPI.defaultConfig),
    });
    if (code.length > MAX_TEXT || !KINDS.has(mermaid.detectType(code))) throw new Error('not drawn here');
    const { svg } = await mermaid.render(`kane-diagram-${++renders}`, code);
    return contain(svg);
}

export default function Diagram({ data }: { data: CodeBlockData }) {
    const { theme } = useTheme();
    const host = useRef<HTMLDivElement>(null);
    const [state, setState] = useState<'waiting' | 'drawn' | 'failed'>('waiting');

    useEffect(() => {
        let current = true;
        draw(data.code, theme).then(
            (svg) => {
                if (!current || !host.current) return;
                (host.current.shadowRoot ?? host.current.attachShadow({ mode: 'open' })).replaceChildren(svg);
                setState('drawn');
            },
            () => current && setState('failed'),
        );
        return () => {
            current = false;
        };
    }, [data.code, theme]);

    return (
        <>
            <div ref={host} className="kane-diagram" hidden={state !== 'drawn'} aria-busy={state === 'waiting'} />
            {state !== 'drawn' && <Code data={data} />}
        </>
    );
}
