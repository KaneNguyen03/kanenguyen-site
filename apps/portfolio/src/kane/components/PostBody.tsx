import {
    AdvancedImageBlock,
    Code,
    List,
    nodesToText,
    OttaRenderer,
    Paragraph,
    Quote,
    renderNodes,
    Table,
    useHeadingId,
    useInline,
    useLinkRel,
    type AdvancedImageData,
    type BlockRenderer,
    type HeaderData,
    type RendererData,
} from '@ottabase/ottarenderer';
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

const Image: BlockRenderer<AdvancedImageData> = ({ data }) => {
    const { theme } = useTheme();
    const address = data?.image;
    if (!siteImage(address)) return null;
    const image = theme === 'dark' ? address.replace(/\.light\.svg$/, '.dark.svg') : address;
    return <AdvancedImageBlock data={{ ...data, image }} />;
};

const renderers = {
    header: Header,
    paragraph: Paragraph,
    list: List,
    code: Code,
    table: Table,
    quote: Quote,
    image: Image,
};

export default function PostBody({ data }: { data: RendererData | null | undefined }) {
    return <OttaRenderer data={data} renderers={renderers} className="kane-post" ugc />;
}
