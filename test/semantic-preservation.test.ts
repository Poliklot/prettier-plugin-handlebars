import assert from 'node:assert/strict';
import { it as test } from 'vitest';
import engine from 'handlebars';
import type { HelperOptions } from 'handlebars';
import prettier from 'prettier';
import * as plugin from '../src/plugin';

// HTML proof collapses only browser-collapsible ASCII whitespace, not NBSP or
// other Unicode data. Plain templates and lambda bodies are compared exactly.
const htmlText = (s: string) => s.replace(/<\/?(?:p|span|div|b)>/g, '').replace(/[\t\n\f\r ]+/g, ' ').replace(/^ | $/g, '');
const optionsMatrix = [
  { printWidth: 80 }, { printWidth: 20 },
  { printWidth: 120, htmlWhitespaceSensitivity: 'strict' as const },
  { printWidth: 80, useTabs: true, tabWidth: 4, embeddedLanguageFormatting: 'off' as const },
];
const view = {
  a: 'A', b: 'B', x: 3, n: 10, ok: true, html: '<b>ok</b>',
  'first  name': 'DOUBLE', 'first name': 'SINGLE', 'foo ( bar )': 'ORIGINAL',
  'foo (bar)': 'CHANGED', 'x as |y|': 'KEY',
};
const environment = engine.create();
environment.registerHelper('echo', (value: string) => value);
environment.registerHelper('hash', (options: HelperOptions) => options.hash.value);
environment.registerPartial('part', 'P');
environment.registerPartial('multiline', 'X\nY\n');
environment.registerPartial('attribute', '<em title="first\nsecond">P</em>');
const render = (s: string, data: object = view) => environment.compile(s)(data);
async function prove(source: string, html = false, data: object = view) {
  const before = render(source, data);
  for (const options of optionsMatrix) {
    const once = await prettier.format(source, { parser: 'handlebars', plugins: [plugin as never], ...options });
    const after = render(once, data);
    assert.equal(html ? htmlText(after) : after, html ? htmlText(before) : before, JSON.stringify({ source, options, once }));
    assert.equal(await prettier.format(once, { parser: 'handlebars', plugins: [plugin as never], ...options }), once);
  }
}
const nodes = ['{{a}}', '<b>{{b}}</b>', '{{! note}}', '{{#if ok}}K{{/if}}', '{{>part}}', '{{{html}}}', '{{&html}}'];
for (const wrapper of ['', 'p', 'span', 'div']) {
  test(`source boundaries preserve execution in ${wrapper || 'plain text'}`, async () => {
    for (const left of nodes) for (const right of nodes) for (const gap of ['', ' ', '\n', '\u00a0', '\u202f']) {
      const text = `${left}${gap}${right}`;
      await prove(wrapper ? `<${wrapper}>${text}</${wrapper}>\n` : `${text}\n`, Boolean(wrapper));
    }
  });
}
for (const source of [
  '<div>\n <span>\n <span>\n {{a}} {{b}} {{a}} {{b}} {{a}} {{b}} {{a}} {{b}}\n </span>\n </span>\n</div>\n',
  '<p>X<span> Y </span>Z</p>\n', '<p>X<span> </span>Z</p>\n',
  '<p>A\u00a0B</p>\n', '<p>{{a}}\u202f{{b}}</p>\n',
  '<p>X<span>\u00a0</span>Z</p>\n', '<span>\u00a0{{a}}\u00a0</span>\n',
]) test(`HTML data and inline edges: ${JSON.stringify(source)}`, () => prove(source, true));
for (const source of ['A\u00a0\n', 'A\u202f\n', 'Before\n  {{a}}\nAfter\n']) {
  test(`literal template data: ${JSON.stringify(source)}`, () => prove(source));
}
for (const source of [
  '{{&html}}\n', '{{~&html~}}\n', '{{& html}}\n', '{{{html}}}\n',
  'A {{~! note~}} B\n', 'A {{~!-- note --~}} B\n',
  '{{echo "a ( b )"}}\n', "{{echo 'a ( b )'}}\n",
  '{{hash value="a ( b )"}}\n', '{{echo (echo "a ( b )")}}\n',
  '{{echo "a as |x| b"}}\n', '{{hash value="a as |x| b"}}\n',
]) test(`dialect semantics: ${JSON.stringify(source)}`, () => prove(source));

for (const source of ['  {{>multiline}}\n', '<div>\n  {{>multiline}}\n</div>\n', '<div>\n      {{>multiline}}\n</div>\n']) {
  test(`standalone partial indentation is runtime data: ${JSON.stringify(source)}`, () => prove(source));
}

test.each(['css', 'strict'] as const)('wrapping inline edges keeps a partial inline in %s mode', async (htmlWhitespaceSensitivity) => {
  const options = { parser: 'handlebars', plugins: [plugin as never], htmlWhitespaceSensitivity, printWidth: 18 };
  const source = '<span> {{>attribute}} </span>\n';
  const output = await prettier.format(source, options);
  // An otherwise invisible standalone indent would change the attribute value.
  assert.equal(render(output), render(source));
  assert.equal(await prettier.format(output, options), output);
});

test.each(['css', 'strict'] as const)('wrapping inline edges preserves whitespace after a block in %s mode', async (htmlWhitespaceSensitivity) => {
  const options = { parser: 'handlebars', plugins: [plugin as never], htmlWhitespaceSensitivity, printWidth: 18 };
  for (const gap of [' ', '\n ']) {
    const source = `<span>{{#if ok}}\n K\n{{/if}}${gap}</span>\n`;
    const output = await prettier.format(source, options);
    assert.equal(render(output), render(source));
    assert.equal(await prettier.format(output, options), output);
  }
});

test('whitespace-only inverse branches still produce output', async () => {
  await prove('A{{#if ok}}B{{else}} {{/if}}C\n', false, { ...view, ok: false });
});

test('blocks in opening tags keep multiline quoted attribute data in each branch', async () => {
  const source = '<input {{#if ok}}title="{{lookup this "a"}}\n  second"{{else}}title="other\n last"{{/if}}/>\n';
  const options = { parser: 'handlebars', plugins: [plugin as never], printWidth: 50 };
  const output = await prettier.format(source, options);
  for (const ok of [true, false]) {
    const data = { ...view, ok };
    const title = (html: string) => html.match(/\btitle="([^"]+)"/)![1];
    assert.equal(title(render(output, data)), title(render(source, data)));
  }
  assert.equal(await prettier.format(output, options), output);
});

test('short conditional blocks preserve the emitted attributes when compact or wrapped', async () => {
  const source = '<button type="button" {{#if ok}}disabled data-state="two  spaces"{{/if}}>Go</button>\n';
  for (const printWidth of [120, 38]) {
    const options = { parser: 'handlebars', plugins: [plugin as never], printWidth, attributeBlockLayout: 'auto' };
    const output = await prettier.format(source, options);
    assert.match(render(output, { ...view, ok: true }), /\sdisabled\s+data-state="two  spaces"/);
    assert.doesNotMatch(render(output, { ...view, ok: false }), /disabled|data-state/);
    assert.equal(await prettier.format(output, options), output);
  }
});

test.each(['padded', 'tight'])('conditional attributes preserve literal spaces around %s values', async (mustacheSpacing) => {
  const source = '<input {{#if ok}}title="Hello  {{ a }} {{ b }} !"{{else}}title="Other{{#if a}} {{ a }} {{/if}}text"{{/if}} />\n';
  const options = { parser: 'handlebars', plugins: [plugin as never], attributeBlockLayout: 'auto', mustacheSpacing };
  const output = await prettier.format(source, options);
  assert.ok(output.includes(mustacheSpacing === 'tight' ? '{{a}} {{b}}' : '{{ a }} {{ b }}'));
  for (const ok of [true, false]) {
    const title = (s: string) => render(s, { ...view, ok }).match(/title="([^"]*)"/)![1];
    assert.equal(title(output), title(source));
  }
  assert.equal(await prettier.format(output, options), output);
});

test.each(['padded', 'tight'])('class wrapping keeps %s expressions intact', async (mustacheSpacing) => {
  const options = { parser: 'handlebars', plugins: [plugin as never], printWidth: 24, mustacheSpacing };
  for (const value of [
    'btn{{#if ok}}-{{a}}{{/if}} {{b}}',
    'button {{#if ok}}active{{/if}} {{{a}}} {{b}}',
    'button primary long-name {{{a}}} {{b}}',
  ]) {
    const source = '<p class="' + value + '">x</p>\n';
    const output = await prettier.format(source, options);
    assert.ok(output.includes(mustacheSpacing === 'tight' ? '{{b}}' : '{{ b }}'));
    for (const ok of [true, false]) {
      const classes = (s: string) => render(s, { ...view, ok }).match(/class="([^"]*)"/)![1].trim().split(/[\t\n\f\r ]+/);
      assert.deepEqual(classes(output), classes(source));
    }
    assert.equal(await prettier.format(output, options), output);
  }
});

test.each(['padded', 'tight'] as const)('%s mustaches preserve escaping and trim behavior', async (mustacheSpacing) => {
  const source = 'A {{~{html}~}} B| A {{{html}~}} B| A {{~{html}}} B| A {{~html~}} B| {{html}}\n';
  const options = { parser: 'handlebars', plugins: [plugin as never], mustacheSpacing };
  const output = await prettier.format(source, options);
  assert.equal(render(output), render(source));
  assert.equal(await prettier.format(output, options), output);
});

test('conditional class fragments retain token boundaries in both branches', async () => {
  for (const value of ['a{{#if ok}}b{{else}} {{/if}}c', 'a{{#if ok}} {{else}}b{{/if}}c', 'button{{#if ok}}-active{{/if}}']) {
    const source = `<p class="${value}">x</p>\n`;
    for (const ok of [true, false]) for (const options of optionsMatrix) {
      const output = await prettier.format(source, { parser: 'handlebars', plugins: [plugin as never], ...options });
      const before = render(source, { ...view, ok }).match(/class="([^"]*)"/)![1];
      const after = render(output, { ...view, ok }).match(/class="([^"]*)"/)![1];
      assert.equal(before.replace(/[\t\n\f\r ]+/g, ' ').trim(), after.replace(/[\t\n\f\r ]+/g, ' ').trim());
      assert.equal(await prettier.format(output, { parser: 'handlebars', plugins: [plugin as never], ...options }), output);
    }
  }
});
