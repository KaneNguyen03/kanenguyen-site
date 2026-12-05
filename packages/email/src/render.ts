// Templates are interpolated here, not compiled: Workers refuse code generated from strings, so an
// engine that compiles templates never runs where the mail is sent. The syntax is deliberately
// small: {{name}}, {{{name}}} and {{#if name}}…{{else}}…{{/if}}.
import { DEFAULT_EMAIL_LAYOUT, getEmailTemplate } from './templates';
import type { EmailTemplate, RenderEmailOptions, RenderedEmail, TemplateContent, TemplateVariables } from './types';

const TAG = /\{\{\{\s*([\s\S]*?)\s*\}\}\}|\{\{\s*([\s\S]*?)\s*\}\}/g;
const PATH = /^[\w-]+(\.[\w-]+)*$/;
const IF = /^#if\s+([\w-]+(?:\.[\w-]+)*)$/;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (character) => ESCAPES[character]);
/** For the subject and the plain-text part, which are not HTML. */
const asIs = (value: string) => value;

/** `user.name` read from own properties only, so `{{constructor}}` is empty and not a function. */
function lookup(variables: TemplateVariables, path: string): unknown {
    return path
        .split('.')
        .reduce<unknown>(
            (value, key) =>
                value && typeof value === 'object' && Object.prototype.hasOwnProperty.call(value, key)
                    ? (value as Record<string, unknown>)[key]
                    : undefined,
            variables,
        );
}

/**
 * One pass over `source`: values are written out, never read as template again. Anything outside
 * the supported syntax throws, so a template cannot mail its own source.
 */
function render(source: string, variables: TemplateVariables, escape: (value: string) => string): string {
    // One entry per open {{#if}}.
    const open: Array<{ outer: boolean; held: boolean; inElse: boolean }> = [];
    let writing = true;
    let output = '';
    let from = 0;

    for (const match of source.matchAll(TAG)) {
        const [tag, raw, plain] = match;
        const name = raw ?? plain;
        const isRaw = raw !== undefined;
        const block = open[open.length - 1];
        const condition = isRaw ? null : IF.exec(name);

        if (writing) output += source.slice(from, match.index);
        from = match.index + tag.length;

        if (condition) {
            // Besides the missing and the false: '', 0 and an empty list.
            const value = lookup(variables, condition[1]);
            const held = Array.isArray(value) ? value.length > 0 : Boolean(value);
            open.push({ outer: writing, held, inElse: false });
            writing = writing && held;
        } else if (!isRaw && name === 'else' && block && !block.inElse) {
            block.inElse = true;
            writing = block.outer && !block.held;
        } else if (!isRaw && name === '/if' && block) {
            writing = block.outer;
            open.pop();
        } else if (name !== 'else' && PATH.test(name)) {
            const value = writing ? lookup(variables, name) : undefined;
            if (value !== null && value !== undefined) output += isRaw ? String(value) : escape(String(value));
        } else {
            throw new Error(
                `Unsupported email template tag ${tag}. Use {{name}}, {{{name}}} or {{#if name}}…{{else}}…{{/if}}.`,
            );
        }
    }

    if (open.length) throw new Error('Email template has an {{#if}} without its {{/if}}.');
    return output + source.slice(from);
}

const NAMED_ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Plain text has no entities: undo escaping, one pass, so `&amp;lt;` reads `&lt;`. */
function decodeEntities(input: string) {
    return input.replace(/&(?:#(\d+)|#x([0-9a-f]+)|(amp|lt|gt|quot|apos|nbsp));/gi, (entity, decimal, hex, name) => {
        if (name) return NAMED_ENTITIES[name.toLowerCase()];
        const code = decimal ? Number(decimal) : parseInt(hex, 16);
        return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function stripHtml(input: string) {
    const text = input.replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '').replace(/<[^>]*>/g, '');
    return decodeEntities(text)
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function resolveTemplate(template: string | EmailTemplate) {
    if (typeof template === 'string') {
        const resolved = getEmailTemplate(template);
        if (!resolved) {
            throw new Error(`Email template not found: ${template}`);
        }
        return resolved;
    }

    return template;
}

export function renderEmail(options: RenderEmailOptions): RenderedEmail {
    const template = resolveTemplate(options.template);
    const variables = options.variables ?? {};
    // No `content` means "use the template's own sections"; never an empty body override.
    const content: TemplateContent = options.content ?? {};

    const headerSource = content.header ?? template.header ?? '';
    const bodySource = content.body ?? template.body;
    const footerSource = content.footer ?? template.footer ?? '';

    if (!bodySource) {
        throw new Error('Email template requires body content.');
    }

    const header = render(headerSource, variables, escapeHtml);
    const body = render(bodySource, variables, escapeHtml);
    const footer = render(footerSource, variables, escapeHtml);
    const sections = { ...variables, header, body, footer };

    const html = render(template.layout ?? DEFAULT_EMAIL_LAYOUT, sections, escapeHtml);
    const subject = render(options.subject ?? template.subject ?? 'Notification', sections, asIs);
    const text = stripHtml(
        // Escaped like the HTML, so stripHtml reads a value's `<` and `&` back as typed.
        template.text
            ? render(template.text, sections, escapeHtml)
            : [header, body, footer].filter(Boolean).join('\n\n'),
    );

    return { subject, html, text };
}
