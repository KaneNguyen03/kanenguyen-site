import {
    AdvancedImageBlock,
    Code,
    Delimiter,
    List,
    nodesToText,
    OttaRenderer,
    Paragraph,
    Quote,
    References,
    renderNodes,
    Table,
    useHeadingId,
    useInline,
    useLinkRel,
    Warning,
    type AdvancedImageData,
    type BlockRenderer,
    type HeaderData,
    type RendererData,
} from '@ottabase/ottarenderer';
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useTheme } from '../contexts/ThemeContext';

const Header: BlockRenderer<HeaderData> = ({ data, block }) => {
    const raw = data?.level;
    const level = typeof raw === 'number' && Number.isFinite(raw) && raw >= 1 ? Math.min(6, Math.round(raw)) : 2;
    const Tag = `h${level}` as 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';
    const nodes = useInline(data?.text);
    const text = nodesToText(nodes);
    const id = useHeadingId(block, text) ?? block?.id;
    const rel = useLinkRel();
    return (
        <Tag id={id} className={`otta-heading otta-heading--${level}`}>
            {renderNodes(nodes)}
            {id && <a className="otta-heading__anchor" href={`#${id}`} rel={rel(false)} aria-label={`Link to section: ${text}`} />}
        </Tag>
    );
};

const SITE_IMAGE = /^\/(?!\/)[\w./-]+\.(?:avif|gif|jpe?g|png|svg|webp)$/i;

const siteImage = (address: unknown): address is string =>
    typeof address === 'string' && SITE_IMAGE.test(address) && !/(^|\/)\.\.?(\/|$)/.test(address);

const SWAP_WAIT_MS = 3000;

function Swapped({ image, children }: { image: string; children: ReactNode }) {
    const box = useRef<HTMLDivElement>(null);
    const [loaded, setLoaded] = useState(image);
    useLayoutEffect(() => {
        const img = box.current?.querySelector('img');
        let wait: ReturnType<typeof setTimeout> | undefined;
        const show = () => {
            clearTimeout(wait);
            setLoaded(image);
        };
        if (!img || img.complete) return show();
        wait = setTimeout(show, SWAP_WAIT_MS);
        img.addEventListener('load', show);
        img.addEventListener('error', show);
        return () => {
            clearTimeout(wait);
            img.removeEventListener('load', show);
            img.removeEventListener('error', show);
        };
    }, [image]);
    return (
        <div ref={box} style={loaded === image ? undefined : { opacity: 0 }}>
            {children}
        </div>
    );
}

const Image: BlockRenderer<AdvancedImageData> = ({ data }) => {
    const { theme } = useTheme();
    const address = data?.image;
    if (!siteImage(address)) return null;
    const image = theme === 'dark' ? address.replace(/^(\/diagrams\/.+)\.light\.svg$/, '$1.dark.svg') : address;
    return (
        <Swapped image={image}>
            <AdvancedImageBlock data={{ ...data, image }} />
        </Swapped>
    );
};

const renderers = {
    header: Header,
    paragraph: Paragraph,
    list: List,
    code: Code,
    table: Table,
    quote: Quote,
    image: Image,
    warning: Warning,
    delimiter: Delimiter,
    references: References,
};

export default function PostBody({ data }: { data: RendererData | null | undefined }) {
    return <OttaRenderer data={data} renderers={renderers} className="kane-post" ugc />;
}
