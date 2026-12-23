import { Code, Header, List, OttaRenderer, Paragraph, Quote, Table, type RendererData } from '@ottabase/ottarenderer';

const renderers = { header: Header, paragraph: Paragraph, list: List, code: Code, table: Table, quote: Quote };

export default function PostBody({ data }: { data: RendererData | null | undefined }) {
    return <OttaRenderer data={data} renderers={renderers} className="kane-post" />;
}
