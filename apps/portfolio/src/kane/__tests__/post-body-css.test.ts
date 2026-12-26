import { readFileSync } from 'node:fs';
import postcss, { type Rule } from 'postcss';
import { describe, expect, it } from 'vitest';

const rules: Rule[] = [];
postcss.parse(readFileSync(`${import.meta.dirname}/../post-body.css`, 'utf8')).walkRules((rule) => void rules.push(rule));

const declarations = (rule: Rule) =>
    Object.fromEntries(rule.nodes.flatMap((node) => (node.type === 'decl' ? [[node.prop, node.value]] : [])));
const where = (rule: Rule) => (rule.parent?.type === 'atrule' ? `@${rule.parent.name} ${rule.parent.params}` : 'everywhere');

describe("the post page's stylesheet", () => {
    it('makes only a diagram 437 px wide, and only from 768 px up', () => {
        const sized = rules.filter((rule) => Object.values(declarations(rule)).some((value) => value.includes('437px')));
        expect(sized.map((rule) => [where(rule), rule.selectors])).toEqual([
            ['@media (min-width: 768px)', [".kane-post .otta-image__img[src^='/diagrams/']"]],
        ]);
    });

    it("lets a checklist item's text shrink, so an unbroken URL ends inside the column", () => {
        const text = rules.filter((rule) => rule.selectors.includes('.kane-post .otta-list--checklist .otta-list__text'));
        expect(text.map((rule) => [where(rule), declarations(rule)])).toEqual([['everywhere', { flex: '1 1 0', 'min-width': '0' }]]);
    });

    it("hides a reference's accessed date, which the framework writes in English in both languages", () => {
        const accessed = rules.filter((rule) => rule.selectors.includes('.kane-post .otta-references-accessed'));
        expect(accessed.map((rule) => [where(rule), declarations(rule)])).toEqual([['everywhere', { display: 'none' }]]);
    });
});
