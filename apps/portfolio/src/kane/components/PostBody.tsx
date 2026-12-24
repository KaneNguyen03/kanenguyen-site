import {
    AdvancedImageBlock,
    Code,
    Header,
    List,
    OttaRenderer,
    Paragraph,
    Quote,
    Table,
    type AdvancedImageData,
    type BlockRenderer,
    type CodeBlockData,
    type RendererData,
} from '@ottabase/ottarenderer';
import Diagram from './Diagram';

const SITE_IMAGE = /^\/(?!\/)[\w./-]+\.(?:avif|gif|jpe?g|png|svg|webp)$/i;

const siteImage = (address: unknown): address is string =>
    typeof address === 'string' && SITE_IMAGE.test(address) && !/(^|\/)\.\.?(\/|$)/.test(address);

const Image: BlockRenderer<AdvancedImageData> = ({ data }) =>
    siteImage(data?.image) ? <AdvancedImageBlock data={data} /> : null;

const CodeOrDiagram: BlockRenderer<CodeBlockData> = (props) =>
    props.data?.language === 'mermaid' && props.data.code ? <Diagram data={props.data} /> : <Code {...props} />;

const renderers = {
    header: Header,
    paragraph: Paragraph,
    list: List,
    code: CodeOrDiagram,
    table: Table,
    quote: Quote,
    image: Image,
};

export default function PostBody({ data }: { data: RendererData | null | undefined }) {
    return <OttaRenderer data={data} renderers={renderers} className="kane-post" ugc />;
}
