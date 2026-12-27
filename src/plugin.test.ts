import { describe, expect, it } from 'vitest';
import prettier from 'prettier';
import * as plugin from './plugin';

// Reviewed semantic-layout expectations retain source gaps and inline edges.
// test/semantic-preservation.test.ts independently executes both versions.

async function format(source: string, overrides: prettier.Options = {}) {
  return prettier.format(source, {
    parser: 'handlebars',
    plugins: [plugin as never],
    printWidth: 80,
    ...overrides,
  });
}

function stripIndent(str: string): string {
  const withoutEdgeNewlines = str.replace(/^\n/, '').replace(/\s*$/, '');
  const lines = withoutEdgeNewlines.split('\n');

  const indents = lines
    .filter(line => line.trim().length > 0)
    .map(line => line.match(/^(\s*)/)![1].length);

  const minIndent = indents.length ? Math.min(...indents) : 0;

  return lines.map(line => line.slice(minIndent)).join('\n');
}

function stripIndentWithNL(str: string): string {
  return stripIndent(str) + '\n';
}

describe('attribute ordering', () => {
  it('sorts id and class first while keeping simple attributes inline', async () => {
    const input = `<div data-attribute class='block' id='main'></div>`;
    const output = await format(input);
    expect(output).toBe(stripIndentWithNL(`<div id="main" class="block" data-attribute></div>`));
  });

  it('preserves data-* position when no custom order is provided', async () => {
    const input = '<a class="block__link" data-attribute="lorem" href="/home"></a>';
    const output = await format(input);
    expect(output).toBe(stripIndentWithNL(`<a class="block__link" data-attribute="lorem" href="/home"></a>`));
  });

  it('preserves dynamic attribute names as a single attribute token', async () => {
    const input = '<span data-{{control.badgeData}}></span>';
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL('<span data-{{control.badgeData}}></span>'));
  });

  it('heals previously split dynamic attribute names back into one attribute', async () => {
    const input = stripIndent(`
      <span
        data-
        {{ control.badgeData }}
      ></span>
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL('<span data-{{ control.badgeData }}></span>'));
  });
});

describe('attribute quotes and trim markers', () => {
  it('respects singleQuote for plain HTML attributes', async () => {
    const input = `<button title="Buy now" data-label="Primary"></button>`;
    const output = await format(input, { singleQuote: true });

    expect(output).toBe(stripIndentWithNL(`<button title='Buy now' data-label='Primary'></button>`));
  });

  it('reads unquoted mustache attribute values with internal spaces', async () => {
    const input = `<img src={{ imgSrc }} alt="{{ orString imgAlt }}" />`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`<img src="{{ imgSrc }}" alt="{{orString imgAlt}}" />`));
  });

  it('keeps slashes inside unquoted URL attributes with mustaches', async () => {
    const input = `<a href=/foo/{{slug}}>Link</a>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`<a href="/foo/{{ slug }}">Link</a>`));
  });

  it('keeps query strings inside unquoted URL attributes with mustaches', async () => {
    const input = `<a href=/p?id={{id}}&x=1>Link</a>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`<a href="/p?id={{ id }}&x=1">Link</a>`));
  });

  it('does not eat the self-closing slash after an unquoted URL mustache', async () => {
    const input = `<img src=/foo/{{slug}}/>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`<img src="/foo/{{ slug }}" />`));
  });

  it('preserves whitespace-control markers inside attribute values', async () => {
    const input = `<div title="{{~ label ~}}"></div>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`<div title="{{~ label ~}}"></div>`));
  });

  it('preserves whitespace-control markers for attribute helpers in opening tags', async () => {
    const input = `<div {{~helper active~}}></div>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <div
        {{~helper active ~}}
      ></div>
    `));
  });

  it('preserves express-hbs layout directives in line comments', async () => {
    const input = '{{!< ../layout/default}}\n{{value}}';
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      {{!< ../layout/default}}
      {{ value }}
    `));
  });

  it('keeps quoted helper params inside quoted attribute values', async () => {
    const input =
      '<a href="../docs/ref/{{#is data.category "Plugins"}}plugins{{/is}}{{#is data.category "Polyfills"}}polyfills{{/is}}{{#is data.category "Other"}}other{{/is}}-en.html">{{data.category}}</a>';
    const output = await format(input, { printWidth: 120 });

    expect(output).toBe(
      `<a
  href='../docs/ref/{{#is data.category "Plugins"}}plugins{{/is}}{{#is data.category "Polyfills"}}polyfills{{/is}}{{#is data.category "Other"}}other{{/is}}-en.html'
>{{ data.category }}</a>
`,
    );
    expect(await format(output, { printWidth: 120 })).toBe(output);
  });
});

describe('partials', () => {
  it('prints partial without params inline', async () => {
    const input = `{{> 'blocks/header'}}`;
    const output = await format(input);
    expect(output).toBe(stripIndentWithNL(`{{> 'blocks/header'}}`));
  });

  it('moves partial params to new lines', async () => {
    const input = `{{> 'blocks/header' uptitle=uptitle subtitle='sub'}}`;
    const output = await format(input);
    expect(output).toBe(stripIndentWithNL(`
      {{> 'blocks/header'
        uptitle=uptitle
        subtitle='sub'
      }}
    `));
  });

  it('formats complex partial parameters across multiple lines', async () => {
    const input = `
      {{> 'blocks/product-card/product-card'
        id='0000'
        modification="big"
        name="name"
        imgSrc="@img/image.jpeg"
        href='./href.html'
        imgLoading='lazy'
        bonusesCount=100
        currentPrice="text"
        prevPrice=55068
        inBasket=false
        isFavorite=false
        isCompared=false
        buttonIsDisabled=false
        status=(parseJSON '{
          "color": "orange",
          "text": "text"
        }')
        isHit=false
        badgeHas=true
        tagsHas=true
        badge=[{ color:"orange", text:"text" }]
        tags=(parseJSON '{
              "timer": { "text": "text", "hasModification": false, "modification": "" },
              "count": { "text": "text", "hasModification": false, "modification": "" }
        }')
        withoutLinks=true
        linksTargetBlank=true
        withoutInfoList=true
        withoutMoreButtons=true
        withoutBottom=true
      }}
    `;
    const output = await format(input);
    expect(output).toBe(`
      {{> 'blocks/product-card/product-card'
        id='0000'
        modification="big"
        name="name"
        imgSrc="@img/image.jpeg"
        href='./href.html'
        imgLoading='lazy'
        bonusesCount=100
        currentPrice="text"
        prevPrice=55068
        inBasket=false
        isFavorite=false
        isCompared=false
        buttonIsDisabled=false
        status=(parseJSON '{
          "color": "orange",
          "text": "text"
        }')
        isHit=false
        badgeHas=true
        tagsHas=true
        badge=[{ color:"orange", text:"text" }]
        tags=(parseJSON '{
          "timer": { "text": "text", "hasModification": false, "modification": "" },
          "count": { "text": "text", "hasModification": false, "modification": "" }
        }')
        withoutLinks=true
        linksTargetBlank=true
        withoutInfoList=true
        withoutMoreButtons=true
        withoutBottom=true
      }}

`);
  });

  it('formats complex partial parameters across multiple lines 2', async () => {
    const input = `
      {{> 'blocks/product-card/product-card' id='0000'
        modification="big"
        name="name"
        imgSrc="@img/image.jpeg"
        href='./href.html' imgLoading='lazy'
        bonusesCount=100
        currentPrice="text"
        prevPrice=55068
        inBasket=false
        isFavorite=false
        isCompared=false
        buttonIsDisabled=false
        status=(parseJSON '{
                                                  "color": "orange",
                                                  "text": "text"
        }')
        isHit=false
        badgeHas=true
        tagsHas=true
        badge=[{ color:"orange", text:"text" }]
        tags=(parseJSON '{
                        "timer": { "text": "text", "hasModification": false, "modification": "" },
                        "count": { "text": "text", "hasModification": false, "modification": "" }
        }')
        withoutLinks=true linksTargetBlank=true
                  withoutInfoList=true
        withoutMoreButtons=true
        withoutBottom=true
      }}
    `;
    const output = await format(input);
    expect(output).toBe(`
      {{> 'blocks/product-card/product-card'
        id='0000'
        modification="big"
        name="name"
        imgSrc="@img/image.jpeg"
        href='./href.html'
        imgLoading='lazy'
        bonusesCount=100
        currentPrice="text"
        prevPrice=55068
        inBasket=false
        isFavorite=false
        isCompared=false
        buttonIsDisabled=false
        status=(parseJSON '{
          "color": "orange",
          "text": "text"
        }')
        isHit=false
        badgeHas=true
        tagsHas=true
        badge=[{ color:"orange", text:"text" }]
        tags=(parseJSON '{
          "timer": { "text": "text", "hasModification": false, "modification": "" },
          "count": { "text": "text", "hasModification": false, "modification": "" }
        }')
        withoutLinks=true
        linksTargetBlank=true
        withoutInfoList=true
        withoutMoreButtons=true
        withoutBottom=true
      }}

`);
  });

  it('preserves nested indentation inside multiline parseJSON concat payloads', async () => {
    const input = stripIndent(`
      {{> 'ui/breadcrumb/breadcrumb'
      	items=(parseJSON (concat '
      		[
      			{
      				"text": "Главная страница",
      				"href": "./index.html"
      			},
      			{
      				"text": "Новости"
      			}
      		]
      	'))
      }}
    `);

    const output = await format(input, { useTabs: true, tabWidth: 2 });

    expect(output).toBe(stripIndentWithNL(`
      {{> 'ui/breadcrumb/breadcrumb'
      	items=(parseJSON (concat '
      		[
      			{
      				"text": "Главная страница",
      				"href": "./index.html"
      			},
      			{
      				"text": "Новости"
      			}
      		]
      	'))
      }}
    `));
  });
});

describe('class with condition', () => {
  it('keeps long static class attributes on one line when configured', async () => {
    const input =
      '<div class="container m-auto flex items-center justify-between gap-2 rounded-2xl bg-white px-8 py-4 shadow-md dark:bg-stone-900"></div>';
    const defaultOutput = await format(input);
    const output = await format(input, { classAttributeLayout: 'single-line' });

    expect(defaultOutput).toContain('class="\n');
    expect(output).toBe(stripIndentWithNL(`
      <div
        class="container m-auto flex items-center justify-between gap-2 rounded-2xl bg-white px-8 py-4 shadow-md dark:bg-stone-900"
      ></div>
    `));
    expect(await format(output, { classAttributeLayout: 'single-line' })).toBe(output);
  });

  it('compacts conditional class attributes without changing class separators', async () => {
    const input =
      '<div class="button {{#if active}} button--active {{else}} button--inactive {{/if}} tail"></div>';
    const output = await format(input, {
      classAttributeLayout: 'single-line',
      classAttributeSameLine: true,
    });

    expect(output).toBe(stripIndentWithNL(`
      <div
        class="button {{#if active}} button--active {{else}} button--inactive {{/if}} tail"
      ></div>
    `));
    expect(
      await format(output, {
        classAttributeLayout: 'single-line',
        classAttributeSameLine: true,
      }),
    ).toBe(output);
  });

  it('keeps dynamic class fragments glued and honors singleQuote', async () => {
    const input = '<div class="bg-{{color}} {{#if large}}size-{{size}}{{/if}}"></div>';
    const output = await format(input, {
      classAttributeLayout: 'single-line',
      singleQuote: true,
    });

    expect(output).toBe(stripIndentWithNL(`
      <div
        class='bg-{{ color }} {{#if large}}size-{{ size }}{{/if}}'
      ></div>
    `));
    expect(
      await format(output, {
        classAttributeLayout: 'single-line',
        singleQuote: true,
      }),
    ).toBe(output);
  });

  it('expands conditional classes', async () => {
    const input = `<div class="block{{#if other}} block--active{{/if}}"></div>`;
    const output = await format(input);
    expect(output).toBe(stripIndentWithNL(`
      <div
        class="
          block
          {{#if other}}
            block--active
          {{/if}}
        "
      ></div>
    `));
  });

  it('can keep conditional class boundary tokens glued to quotes', async () => {
    const input = stripIndent(`
      <li
        class="
          col-xs-12
          {{#if isPrimary}}
            col-md-6
          {{/if}}
        "
      ></li>
    `);
    const output = await format(input, { classAttributeSameLine: true });

    expect(output).toBe(stripIndentWithNL(`
      <li
        class="col-xs-12
          {{#if isPrimary}}
            col-md-6
          {{/if}}"
      ></li>
    `));
  });

  it('keeps the default multiline class quote layout when classAttributeSameLine is disabled', async () => {
    const input = `<li class="col-xs-12 {{#if isPrimary}} col-md-6 {{/if}}"></li>`;
    const output = await format(input, { classAttributeSameLine: false });

    expect(output).toBe(stripIndentWithNL(`
      <li
        class="
          col-xs-12
          {{#if isPrimary}}
            col-md-6
          {{/if}}
        "
      ></li>
    `));
  });

  it('uses tab indentation with same-line conditional class quotes when tabs are enabled', async () => {
    const input = `<span class="badge {{#unless hidden}} badge--visible {{/unless}}"></span>`;
    const output = await format(input, {
      classAttributeSameLine: true,
      tabWidth: 2,
      useTabs: true,
    });

    expect(output).toBe(
      [
        '<span',
        '\tclass="badge',
        '\t\t{{#unless hidden}}',
        '\t\t\tbadge--visible',
        '\t\t{{/unless}}"',
        '></span>',
        '',
      ].join('\n'),
    );
  });

  it('can keep a leading class block glued to the opening quote', async () => {
    const input = `<div class="{{#if isPrimary}} col-md-6 {{/if}} col-xs-12"></div>`;
    const output = await format(input, { classAttributeSameLine: true });

    expect(output).toBe(stripIndentWithNL(`
      <div
        class="{{#if isPrimary}}
          col-md-6
        {{/if}}
        col-xs-12"
      ></div>
    `));
  });

  it('uses tab indentation for nested conditional class lines when tabs are enabled', async () => {
    const input = `<span class="header__top-menu-link-badge{{#unless cart}} header__top-menu-link-badge--hidden{{/unless}}"></span>`;
    const output = await format(input, { useTabs: true, tabWidth: 2 });

    expect(output).toBe(stripIndentWithNL(`
      <span
      	class="
      		header__top-menu-link-badge
      		{{#unless cart}}
      			header__top-menu-link-badge--hidden
      		{{/unless}}
      	"
      ></span>
    `));
  });

  it('keeps dynamic BEM modifier fragments glued to their mustaches', async () => {
    const input = stripIndent(`
      <div
        class="
          slider-controls
          {{#if modification}}
            slider-controls--
            {{ modification }}
          {{/if}}
          {{#each buttonModifications as |modification|}}
            slider-controls__button--
            {{ modification }}
          {{/each}}
        "
      ></div>
    `);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(`
        <div
          class="
            slider-controls
            {{#if modification}}
              slider-controls--{{ modification }}
            {{/if}}
            {{#each buttonModifications as |modification|}}
              slider-controls__button--{{ modification }}
            {{/each}}
          "
        ></div>
      `),
    );
  });

  it('keeps conditional class suffixes glued to their preceding class token', async () => {
    const input =
      `<button class="js-btn-tg button-primary button-primary--tab-{{#ifEquals modification 'light'}}primary{{else}}secondary{{modification}}{{/ifEquals}}" type="button"></button>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <button
        class="js-btn-tg button-primary button-primary--tab-{{#ifEquals modification 'light'}}primary{{else}}secondary{{ modification }}{{/ifEquals}}"
        type="button"
      ></button>
    `));
  });

  it('keeps conditional BEM suffix blocks glued to the base class token', async () => {
    const input = `<div class="form-primary__box2{{#if breakpoint}}--row-{{breakpoint}}{{/if}}"></div>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <div
        class="form-primary__box2{{#if breakpoint}}--row-{{ breakpoint }}{{/if}}"
      ></div>
    `));
  });

  it('keeps nested conditional BEM suffix blocks glued inside class branches', async () => {
    const input =
      `<div class="form-primary__box2 {{#if breakpoint}}form-primary__box2--row{{#if breakpoint}}-{{breakpoint}}{{/if}}{{/if}}"></div>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <div
        class="form-primary__box2 {{#if breakpoint}}form-primary__box2--row{{#if breakpoint}}-{{ breakpoint }}{{/if}}{{/if}}"
      ></div>
    `));
  });
});

describe('decorators', () => {
  it('formats standalone decorators with helper-like spacing', async () => {
    const output = await format('{{*log value level="debug"}}');

    expect(output).toBe('{{*log value level="debug"}}\n');
  });

  it('preserves trim markers on standalone decorators', async () => {
    const output = await format('{{~*log value~}}');

    expect(output).toBe('{{~*log value ~}}\n');
  });

  it('wraps long standalone decorator params like other callable statements', async () => {
    const output = await format(
      '{{*decorate target firstParam secondParam thirdParam fourthParam enabled=true mode="large"}}',
      { printWidth: 60 },
    );

    expect(output).toBe(stripIndentWithNL(`
      {{*decorate
        target
        firstParam
        secondParam
        thirdParam
        fourthParam
        enabled=true
        mode="large"
      }}
    `));
  });

  it('formats non-inline decorator blocks instead of preserving them raw', async () => {
    const input = stripIndent(`
      {{#*decorate value=true}}
      <span>{{label}}</span>
      {{/decorate}}
    `);
    const output = await format(input);

    expect(output).toBe(`{{#*decorate value=true}}
<span>{{ label }}</span>
{{/decorate}}
`);
  });
});

describe('boolean attributes', () => {
  it('preserves empty values for data attributes', async () => {
    const input = `<a class="class" data-form-button="">Link</a>`;
    const output = await format(input);
    expect(output).toBe(stripIndentWithNL(`<a class="class" data-form-button="">Link</a>`));
  });

  it('keeps true boolean attributes without values', async () => {
    const input = `<button type="button" data-fancybox disabled></button>`;
    const output = await format(input);
    expect(output).toBe(stripIndentWithNL(`<button type="button" data-fancybox disabled></button>`));
  });
});

describe('inline text adjacency', () => {
  it('keeps root-level plain text with mustaches on one semantic line', async () => {
    const output = await format('Hello, {{name}}!');

    expect(output).toBe('Hello, {{ name }}!\n');
  });

  it('preserves escaped mustaches as literal text', async () => {
    const output = await format('Hello, \\{{name}} and {{value}}');

    expect(output).toBe('Hello, \\{{name}} and {{ value }}\n');
  });

  it('keeps root-level label templates inline', async () => {
    const output = await format('Author: {{author}}\n');

    expect(output).toBe('Author: {{ author }}\n');
  });

  it('keeps long root-level text templates on one semantic line', async () => {
    const output = await format('Hello {{name}}! You have {{count}} new messages.', { printWidth: 20 });

    expect(output).toBe('Hello {{ name }}! You have {{ count }} new messages.\n');
  });

  it('keeps root-level inline whitespace-control blocks on one semantic line', async () => {
    const output = await format('A {{#if ok~}} B {{~else~}} C {{~/if}} D\n');

    expect(output).toBe(`A {{#if ok ~}} B {{~else~}} C {{~/if}} D
`);
  });

  it('preserves trim markers on multiline final else branches', async () => {
    const input = stripIndent(`
      {{#if ok}}
        A
      {{~else~}}
        B
      {{/if}}
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      {{#if ok}}
        A
      {{~else~}}
        B
      {{/if}}
    `));
  });

  it('does not insert spaces before punctuation after mustaches', async () => {
    const input = `<li>{{subtract stars.items.length 2}}+</li>`;
    const output = await format(input);
    expect(output).toBe(stripIndentWithNL(`<li>{{subtract stars.items.length 2}}+</li>`));
  });

  it('does not pad mustaches inside quotes', async () => {
    const input = `<span>Подробнее о путешествии: "{{name}}"</span>`;
    const output = await format(input);
    expect(output).toBe(stripIndentWithNL(`<span>Подробнее о путешествии: "{{ name }}"</span>`));
  });

  it('keeps source spaces around word fragments', async () => {
    const input = `<span>Hello {{name}} world</span>`;
    const output = await format(input);
    expect(output).toBe(stripIndentWithNL(`<span>Hello {{ name }} world</span>`));
  });

  it('preserves original spaces around punctuation between inline children', async () => {
    const input = stripIndent(`
      <span class="tag-timer__time">
        <span>00</span>
        :
        <span>00</span>
        :
        <span>00</span>
      </span>
    `);

    const output = await format(input, { printWidth: 120 });

    expect(output).toBe(
      `<span class="tag-timer__time"> <span>00</span> : <span>00</span> : <span>00</span> </span>
`,
    );
  });

  it('preserves original punctuation separators when inline children wrap', async () => {
    const input = stripIndent(`
      <span class="tag-timer__time">
        <span>00</span>
        :
        <span>00</span>
        :
        <span>00</span>
      </span>
    `);

    const output = await format(input, { printWidth: 60 });

    expect(output).toBe(
      `<span class="tag-timer__time">
  <span>00</span> : <span>00</span> : <span>00</span>
</span>
`,
    );
  });

  it('attaches punctuation to the previous inline child when wrapping', async () => {
    const input = stripIndent(`
      <p>
        Нажав «Принять», вы даете согласие на обработку файлов cookie в соответствии с
        <a href="{{ privacyPolicy.href }}" target="_blank">{{ privacyPolicy.titleInstrumental }}</a>
        .
      </p>
    `);

    const output = await format(input, { printWidth: 80 });

    expect(output).toBe(
      `<p>
  Нажав «Принять», вы даете согласие на обработку файлов cookie в соответствии с
  <a
    href="{{ privacyPolicy.href }}"
    target="_blank"
  >{{ privacyPolicy.titleInstrumental }}</a>
  .
</p>
`,
    );
  });

  it('keeps long inline text with mustaches on one semantic line', async () => {
    const input = stripIndent(`
      <span class="hide">В дополнительную информацию формы класть: "Отправлено со страницы путешествия: {{ currentTravel.name }}"</span>
    `);

    const output = await format(input, { printWidth: 80 });

    expect(output).toBe(
      `<span
  class="hide"
>В дополнительную информацию формы класть: "Отправлено со страницы путешествия:
  {{ currentTravel.name }}"</span>
`,
    );
  });

  it('preserves source whitespace around trailing quote punctuation', async () => {
    const input = stripIndent(`
      <span class="hide">
        В дополнительную информацию формы класть: "Отправлено со страницы путешествия:
        {{ currentTravel.name }}
        "
      </span>
    `);

    const output = await format(input, { printWidth: 120 });

    expect(output).toBe(
      `<span class="hide">
  В дополнительную информацию формы класть: "Отправлено со страницы путешествия: {{ currentTravel.name }} "
</span>
`,
    );
  });
});

describe('block indentation', () => {
  it('indents nested blocks and closes correctly', async () => {
    const input = `
      {{#each items}}
      <li>
      {{#if icon}}
      lorem
      {{else}}
      ipsum
      {{/if}}
      </li>
      {{/each}}
    `;
    const output = await format(input);
    expect(output).toBe(`{{#each items}}
  <li>
    {{#if icon}}
      lorem
      {{else}}
      ipsum
      {{/if}}
  </li>
{{/each}}
`);
  });

  it('moves multiline opening block braces to their own closing line', async () => {
    const input = stripIndent(`
      {{#each (array
        (object href='./favorites.html' active=(ifEqualsBoolean activePageName 'favorites'))
        (object href='./compare.html' active=(ifEqualsBoolean activePageName 'compare'))) as |control|}}
        <span>ok</span>
      {{/each}}
    `);
    const output = await format(input, { useTabs: true, tabWidth: 2 });

    expect(output).toBe(`{{#each (array
	(object href='./favorites.html' active=(ifEqualsBoolean activePageName 'favorites'))
	(object href='./compare.html' active=(ifEqualsBoolean activePageName 'compare'))) as |control|
}}
  <span>ok</span>
{{/each}}
`);
  });
});

describe('mustache spacing', () => {
  it('normalizes spaces for simple mustache', async () => {
    const input = '{{value}}';
    const output = await format(input);
    expect(output).toBe(stripIndentWithNL('{{ value }}'));
  });

  it('pads simple values but keeps helper calls tight', async () => {
    const input = stripIndent(`
      {{value}}
      {{ foo-bar arg=this.foo ~}}
      {{ assign foo=bar }}
      {{~value~}}
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      {{ value }}
      {{foo-bar arg=this.foo ~}}
      {{assign foo=bar}}
      {{~ value ~}}
    `));
  });

  it('keeps helpers tight while padding simple values with trim markers', async () => {
    const input = stripIndent(`
      {{~value}}
      {{value~}}
      {{~value~}}
      {{~ foo-bar arg=this.foo~}}
      {{ setVar "name" value ~}}
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      {{~ value }}
      {{ value ~}}
      {{~ value ~}}
      {{~foo-bar arg=this.foo ~}}
      {{setVar "name" value ~}}
    `));
  });

  it('removes trailing space before block close', async () => {
    const input = '{{#if item }}{{/if}}';
    const output = await format(input);
    expect(output).toBe(`{{#if item}}{{/if}}
`);
  });

  it('keeps unescaped ampersand statements tight', async () => {
    const output = await format('{{& html}}');

    expect(output).toBe(stripIndentWithNL('{{& html}}'));
  });

  it('preserves trim markers on triple-stash statements', async () => {
    const output = await format('{{{~html~}}}');

    expect(output).toBe('{{~{ html }~}}\n');
    expect(await format(output)).toBe(output);
  });

  it('prints simple values tight in text and attributes while preserving other tags', async () => {
    const input = '<p title="{{ name }}" data-size="{{~ size ~}}">{{ name }} {{{ html }}} {{~{ html }~}} {{& html}} {{lookup data "key" ~}}</p>';
    const options = { mustacheSpacing: 'tight', printWidth: 150 };
    const output = await format(input, options);
    expect(output).toBe('<p title="{{name}}" data-size="{{~size~}}">{{name}} {{{html}}} {{~{html}~}} {{& html}} {{lookup data "key" ~}}</p>\n');
    expect(await format(output, options)).toBe(output);
  });

  it('does not close a mustache on braces inside quoted params', async () => {
    const output = await format('{{helper "a }} b" value}}');

    expect(output).toBe(stripIndentWithNL('{{helper "a }} b" value}}'));
  });

  it('keeps escaped quotes inside quoted params', async () => {
    const input = String.raw`{{helper "a \"b\" c" value}}`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(String.raw`{{helper "a \"b\" c" value}}`));
  });
});

describe('inverse sections', () => {
  it('formats inverse sections as first-class handlebars blocks', async () => {
    const output = await format('{{^items}}empty{{/items}}');

    expect(output).toBe(stripIndentWithNL('{{^items}}empty{{/items}}'));
  });
});

describe('mustache inheritance', () => {
  it('keeps parent templates readable and formats block overrides as blocks', async () => {
    const input = stripIndent(`
      {{< theme_boost/drawer}}
          {{$drawerclasses}}{{{classes}}}{{/drawerclasses}}
          {{$id}}{{{id}}}{{/id}}
          {{$drawerstate}}{{{state}}}{{/drawerstate}}
          {{$tooltipplacement}}{{{tooltip}}}{{/tooltipplacement}}
          {{$drawercontent}}{{{content}}}{{/drawercontent}}
          {{! drawerheading (>= 402) will be put into an a element (>= 404) }}
          {{! => we use drawerheadercontent instead}}
          {{$drawerheadercontent}}{{{heading}}}{{/drawerheadercontent}}
      {{/ theme_boost/drawer}}
    `);

    const output = await format(input);

    expect(output).toBe(`{{< theme_boost/drawer}}
    {{$drawerclasses}}{{{ classes }}}{{/drawerclasses}}
    {{$id}}{{{ id }}}{{/id}}
    {{$drawerstate}}{{{ state }}}{{/drawerstate}}
    {{$tooltipplacement}}{{{ tooltip }}}{{/tooltipplacement}}
    {{$drawercontent}}{{{ content }}}{{/drawercontent}}
    {{! drawerheading (>= 402) will be put into an a element (>= 404)}}
    {{! => we use drawerheadercontent instead}}
    {{$drawerheadercontent}}{{{ heading }}}{{/drawerheadercontent}}
{{/theme_boost/drawer}}
`);
    expect(await format(output)).toBe(output);
  });

  it('supports dynamic parent names', async () => {
    const output = await format('{{<*dynamic}}{{$text}}Hello{{/text}}{{/*dynamic}}');

    expect(output).toBe(`{{< *dynamic}}{{$text}}Hello{{/text}}{{/*dynamic}}
`);
  });

  it('expands multiline override block content like regular block bodies', async () => {
    const input = stripIndent(`
      {{< article}}
        {{$body}}
        <section class="article__body">{{{content}}}</section>
        {{/body}}
      {{/article}}
    `);

    const output = await format(input);

    expect(output).toBe(`{{< article}}
  {{$body}}
    <section class="article__body">{{{ content }}}</section>
  {{/body}}
{{/article}}
`);
    expect(await format(output)).toBe(output);
  });

  it('preserves incomplete parent templates instead of formatting a guessed body', async () => {
    const input = stripIndent(`
      {{< layout}}
        <main>{{body}}</main>
    `);

    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      {{< layout}}
        <main>{{body}}</main>
    `));
  });

  it('does not treat less-than helper params as parent-template syntax', async () => {
    const output = await format(`{{compare count '<' limit}}`);

    expect(output).toBe(stripIndentWithNL(`{{compare count '<' limit}}`));
  });
});

describe('helpers with hash pairs', () => {
  it('prints multiple hash pairs on separate lines', async () => {
    const input = `
      {{assign
        headTitle="Lorem ipsum | Page title"
        headDescription="Placeholder description"
      }}
    `;
    const output = await format(input);
    expect(output).toBe(`
      {{assign
        headTitle="Lorem ipsum | Page title"
        headDescription="Placeholder description"
      }}

`);
  });

  it('wraps long helpers with plain params and nested subexpressions', async () => {
    const input =
      '{{setVar "navigationPayload" (parseJSON (concat header.payload footer.payload sidebar.payload breadcrumbs.payload))}}';
    const output = await format(input, { printWidth: 72 });

    expect(output).toBe(stripIndentWithNL(`
      {{setVar
        "navigationPayload"
        (parseJSON (concat header.payload footer.payload sidebar.payload breadcrumbs.payload))
      }}
    `));
  });

  it('prints partial params and hashes predictably', async () => {
    const input =
      '{{> catalog/card product=(lookup products @index) selected=(isEqual ../activeId id) className="catalog__card catalog__card--featured"}}';
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      {{> catalog/card
        product=(lookup products @index)
        selected=(isEqual ../activeId id)
        className="catalog__card catalog__card--featured"
      }}
    `));
  });

  it('keeps partial hash assignments with spaces around equals as hashes', async () => {
    const input = stripIndent(`
      {{> 'ui/input-primary/input-primary'
        id= 'compare-family-name'
        type = 'text'
        placeholder='Фамилия'
      }}
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      {{> 'ui/input-primary/input-primary'
        id='compare-family-name'
        type='text'
        placeholder='Фамилия'
      }}
    `));
  });
});

describe('else-if chains', () => {
  it('preserves conditional branches as else-if blocks', async () => {
    const input = stripIndent(`
      {{#if primary}}
      one
      {{else if secondary}}
      two
      {{else if (and tertiary quaternary)}}
      three
      {{else}}
      four
      {{/if}}
    `);
    const output = await format(input);

    expect(output).toBe(`{{#if primary}}
one
{{else if secondary}}
two
{{else if (and tertiary quaternary)}}
three
{{else}}
four
{{/if}}
`);
  });

  it('formats else-if chains inside inline attribute values', async () => {
    const input =
      '<button data-state="{{#if primary}}primary{{else if secondary}}secondary{{else}}fallback{{/if}}" aria-label="{{#if title}}{{title}}{{else if fallbackTitle}}{{fallbackTitle}}{{else}}Open{{/if}}"></button>';
    const output = await format(input, { printWidth: 90 });

    expect(output).toBe(stripIndentWithNL(`
      <button
        data-state="{{#if primary}}primary{{else if secondary}}secondary{{else}}fallback{{/if}}"
        aria-label="{{#if title}}{{ title }}{{else if fallbackTitle}}{{ fallbackTitle }}{{else}}Open{{/if}}"
      ></button>
    `));
  });
});

describe('handlebars block attribute values', () => {
  it('keeps block structures inside non-class attribute values inline', async () => {
    const input = stripIndent(`
      <input
        class="form__input"
        type="text"
        name="lorem-code"
        readonly=""
        value="{{#if auth}}{{codeText}}{{else}}lorem-ipsum{{/if}} "
        {{#if auth}}
          onfocus="this.select();"
        {{/if}}
      />
    `);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(`
        <input
          class="form__input"
          type="text"
          name="lorem-code"
          readonly=""
          value="{{#if auth}}{{ codeText }}{{else}}lorem-ipsum{{/if}} "
          {{#if auth}}
            onfocus="this.select();"
          {{/if}}
        />
      `),
    );
  });

  it('keeps conditional data attribute text inline', async () => {
    const input = stripIndent(`
      <button data-trigger-text="{{#if placeholderName}}{{placeholderName}}{{else}}{{name}}{{/if}}">
      </button>
    `);

    const output = await format(input);

    expect(output).toBe(
      `<button
  data-trigger-text="{{#if placeholderName}}{{ placeholderName }}{{else}}{{ name }}{{/if}}"
> </button>
`,
    );
  });

  it('preserves raw multiline data-for payload attributes', async () => {
    const input = stripIndent(`
      <button
        data-for-element="
          [
            {
              &quot;selector&quot;: &quot;#callback-modal .form-additional-info&quot;,
              &quot;text&quot;: &quot;Opened on page: {{ currentTravel.name }}&quot;,
              &quot;how&quot;: &quot;value&quot;
            }
          ]
        "
      ></button>
    `);

    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(input));
  });

  it('keeps class blocks readable when else-if appears inside class values', async () => {
    const input =
      '<div class="card{{#if isPrimary}} card--primary{{else if isSecondary}} card--secondary{{else}} card--default{{/if}} {{#if isHidden}}is-hidden{{/if}}"></div>';
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <div
        class="
          card
          {{#if isPrimary}}
            card--primary
          {{else if isSecondary}}
            card--secondary
          {{else}}
            card--default
          {{/if}}
          {{#if isHidden}}
            is-hidden
          {{/if}}
        "
      ></div>
    `));
  });

  it('does not reorder quoted comparison operators inside class blocks', async () => {
    const input = stripIndent(`
      {{#each policyDocuments}}
        <a
          class="
            tab-buttons__button
            {{#ifCompare ../activeIndex '===' @index}}
              tab-buttons__button--active
            {{/ifCompare}}
          "
          href="{{ href }}"
        >
          {{ titleShort }}
        </a>
      {{/each}}
    `);
    const output = await format(input);

    expect(output).toBe(`{{#each policyDocuments}}
  <a
    class="
      tab-buttons__button
      {{#ifCompare ../activeIndex '===' @index}}
        tab-buttons__button--active
      {{/ifCompare}}
    "
    href="{{ href }}"
  > {{ titleShort }} </a>
{{/each}}
`);
  });

  it('keeps style attributes with helper values inline and stable', async () => {
    const input =
      '<div style="--accent: {{color}}; width: {{#if compact}}24px{{else if wide}}72px{{else}}48px{{/if}};" data-size="{{#if compact}}small{{else if wide}}wide{{else}}medium{{/if}}"></div>';
    const output = await format(input, { printWidth: 100 });

    expect(output).toBe(stripIndentWithNL(`
      <div
        style="--accent: {{ color }}; width: {{#if compact}}24px{{else if wide}}72px{{else}}48px{{/if}};"
        data-size="{{#if compact}}small{{else if wide}}wide{{else}}medium{{/if}}"
      ></div>
    `));
  });
});

describe('comments', () => {
  it('preserves comments', async () => {
    const input = '{{! short comment}}';
    const output = await format(input);
    expect(output).toBe('{{! short comment}}\n');
  });

  it('keeps single-line block comments in block form', async () => {
    const input = '{{!-- @backend Do not touch this --}}';
    const output = await format(input);
    expect(output).toBe('{{!-- @backend Do not touch this --}}\n');
  });

  it('keeps inline block comments intact when they contain mustaches', async () => {
    const input = stripIndent(`
      <div class="banner" data-attribute-id="{{ id }}" data-attribute="banner">
        {{#if priceDiff}}
          {{!-- <span class="banner__discount">-{{ priceDiff }} $</span> --}}
        {{/if}}
      </div>
    `);

    const output = await format(input, { printWidth: 120 });

    expect(output).toBe(
      stripIndentWithNL(`
        <div class="banner" data-attribute-id="{{ id }}" data-attribute="banner">
          {{#if priceDiff}}
            {{!-- <span class="banner__discount">-{{ priceDiff }} $</span> --}}
          {{/if}}
        </div>
      `),
    );
  });

  it('keeps single-line HTML comments on their own line', async () => {
    const input = stripIndent(`
      <!-- comment -->
      <div class="class">
    `);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(input),
    );
  });

  it('preserves indentation inside multiline HTML comments', async () => {
    const input = stripIndent(`
      <!--
        comment
      -->
    `);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(input),
    );
  });

  it('leaves HTML comments with nested markup untouched', async () => {
    const input = stripIndent(`
      <!--
        <li class="class">
          <button type="button">
            <span>Lorem</span>
          </button>
        </li> 
      -->
    `);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(input),
    );
  });

  it('retains existing spacing inside misaligned HTML comments', async () => {
    const input = stripIndent(`
      <!-- <li class="class">
                <button type="button">
                  <span>Lorem</span>
                </button>
        </li> 
      -->
    `);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(input),
    );
  });
});

describe('comments stability', () => {
  it('keeps multiline content untouched', async () => {
    const input = stripIndent(`
      {{!--
            @name Example

             prop: string;
      --}}
    `);

    const first = await format(input);
    const second = await format(first);

    expect(first).toMatch(/^{{!--\n\s*@name Example\n\n\s*prop: string;\n--}}/);
    expect(second).toBe(first);
  });

  it('trims trailing whitespace before closing dashes', async () => {
    const input = stripIndent(`
      {{!--
            @name Example

             prop: string;
       --}}
    `);

    const first = await format(input);
    const second = await format(first);

    expect(first).toMatch(/^{{!--\n\s*@name Example\n\n\s*prop: string;\n--}}/);
    expect(second).toBe(first);
  });
});

describe('prettier ignore', () => {
  it('skips formatting for the next node after an ignore comment', async () => {
    const input = stripIndent(`
      {{!-- prettier-ignore --}}
      <a   href="{{ href }}"  class="gallery__image-wrapper" tabindex="-1">
            <img alt="{{ name }}" title="{{ name }}"   class="gallery__image" />
      </a>
    `);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(`
        {{!-- prettier-ignore --}}
        <a   href="{{ href }}"  class="gallery__image-wrapper" tabindex="-1">
              <img alt="{{ name }}" title="{{ name }}"   class="gallery__image" />
        </a>
      `),
    );
  });

  it('ignores block content without affecting surrounding nodes', async () => {
    const input = stripIndent(`
      <div>
        {{!-- prettier-ignore --}}
        <span  data-attribute="example">  lorem ipsum </span>
        <p>  Lorem paragraph  </p>
      </div>
    `);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(`
        <div>
          {{!-- prettier-ignore --}}
          <span  data-attribute="example">  lorem ipsum </span>
          <p>Lorem paragraph</p>
        </div>
      `),
    );
  });

  it('ignores everything between prettier-ignore-start and prettier-ignore-end', async () => {
    const input = stripIndent(`
      {{!-- prettier-ignore-start --}}
      <!doctype html>
      <html lang="en">
        <body
          {{#if bodyClass}}
            class="{{ bodyClass }}"
          {{/if}}
        >
          <div
            class="
              layout
              {{#if layoutClass}}
                {{layoutClass}}
              {{/if}}
            "
          >
      {{!-- prettier-ignore-end --}}
    `);

    const output = await format(input);

    expect(output).toBe(`${input}\n`);
  });

  it('does not accumulate trailing newlines when ignored unmatched markup reaches eof', async () => {
    const input = stripIndent(`
      {{!-- prettier-ignore --}}
      <body
        class="body-a"
      >
    `);

    const first = await format(input);
    const second = await format(first);

    expect(first).toBe(second);
    expect(first.endsWith('\n\n')).toBe(false);
  });

  it('ignores following markup when comment is written as short form', async () => {
    const input = stripIndent(`
      {{! prettier-ignore }}
      <!doctype html>
      <html lang="en">
        <body
          {{#if bodyClass}}
            class="{{ bodyClass }}"
          {{/if}}
        >
          <div
            class="
              layout
              {{#if layoutClass}}
                {{layoutClass}}
              {{/if}}
            "
          >
          </div>
        </body>
      </html>
    `);

    const output = await format(input);

    expect(output).toBe(`${input}\n`);
  });

  it('ignores next node when using prettier-ignore-attribute', async () => {
    const input = stripIndent(`
      <div>
        {{!-- prettier-ignore-attribute --}}
        <span   class="  block   block__item" data-attribute="1">
        </span>
      </div>
    `);

    const output = await format(input);

    expect(output).toBe(`${input}\n`);
  });
});

describe('comments and recovery', () => {
  it('preserves handlebars-looking expressions inside inline handlebars comments', async () => {
    const output = await format('{{!-- <span>{{ price }}</span> --}}');

    expect(output).toBe('{{!-- <span>{{ price }}</span> --}}\n');
  });

  it('preserves handlebars-looking expressions inside multiline handlebars comments', async () => {
    const input = stripIndent(`
      {{!--
        <span>{{ price }}</span>
      --}}
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      {{!--
        <span>{{ price }}</span>
      --}}
    `));
  });

  it('preserves malformed block partials without formatting the incomplete body', async () => {
    const input = stripIndent(`
      {{#> layout}}
        <main>{{body}}</main>
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      {{#> layout}}
        <main>{{body}}</main>
    `));
  });

  it('does not synthesize closing tags when malformed block partials consume an element body', async () => {
    const input = stripIndent(`
      <section>
        {{#> layout}}
          <main>{{body}}</main>
      </section>
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <section>
        {{#> layout}}
          <main>{{body}}</main>
      </section>
    `));
  });

  it('does not synthesize closing tags when unclosed raw blocks consume an element body', async () => {
    const input = stripIndent(`
      <div>
        {{{{raw}}}}<span>{{ value }}</span>
      </div>
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <div>
        {{{{raw}}}}<span>{{ value }}</span>
      </div>
    `));
  });

  it('does not synthesize block endings when unclosed raw blocks consume a block body', async () => {
    const input = stripIndent(`
      {{#if visible}}
        {{{{raw}}}}<span>{{ value }}</span>
      {{/if}}
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      {{#if visible}}
        {{{{raw}}}}<span>{{ value }}</span>
      {{/if}}
    `));
  });

  it('preserves raw blocks with trim markers and params', async () => {
    const input = stripIndent(`
      {{{{~raw-helper mode="html"}}}}
        <span>{{value}}</span>
      {{{{/raw-helper~}}}}
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      {{{{~raw-helper mode="html"}}}}
        <span>{{value}}</span>
      {{{{/raw-helper~}}}}
    `));
  });
});

describe('raw text elements', () => {
  it('formats plain JavaScript inside script tags through Prettier embed', async () => {
    const input = `<script>const state={count:1};function read(){return state.count}</script>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <script>
        const state = { count: 1 };
        function read() {
          return state.count;
        }
      </script>
    `));
  });

  it('formats plain CSS inside style tags through Prettier embed', async () => {
    const input = `<style>.banner{color:red;background:#fff}</style>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <style>
        .banner {
          color: red;
          background: #fff;
        }
      </style>
    `));
  });

  it('preserves CSS with multiline banner comments to keep formatting idempotent', async () => {
    const input = stripIndent(`
      <style>
        /* ---
            banner
        --- */
        .banner{color:red}
      </style>
    `);

    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <style>
        /* ---
            banner
        --- */
        .banner{color:red}
      </style>
    `));
    expect(await format(output)).toBe(output);
  });

  it('preserves inline fragments outside quoted JavaScript strings', async () => {
    const input = `<script>const value="{{value}}";const state={count:1};if({{enabled}}){console.log(value,state.count)}</script>`;
    const output = await format(input);

    // Intentional safety change: retain the entire original body on fallback.
    expect(output).toBe(input + '\n');
    expect(await format(output)).toBe(output);
  });

  it('formats safe CSS around inline Handlebars placeholders', async () => {
    const input = `<style>.banner{color:{{color}};background:#fff}.{{className}}{display:block}</style>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <style>
        .banner {
          color: {{color}};
          background: #fff;
        }
        .{{className}} {
          display: block;
        }
      </style>
    `));
  });

  it('preserves script tags with block Handlebars instead of adding JavaScript syntax', async () => {
    const input = stripIndent(`
      <script>
        {{#if enabled}}
        console.log("enabled")
        {{/if}}
      </script>
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <script>
        {{#if enabled}}
        console.log("enabled")
        {{/if}}
      </script>
    `));
  });

  it('preserves malformed Handlebars inside script tags', async () => {
    const input = `<script>const value = {{value;</script>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`<script>const value = {{value;</script>`));
  });

  it('preserves script tags when JavaScript embedding cannot parse safely', async () => {
    const input = `<script>if (</script>`;
    const output = await format(input);

    // Intentional safety change: retain the entire original body on fallback.
    expect(output).toBe(input + '\n');
    expect(await format(output)).toBe(output);
  });

  it('preserves style tags when CSS embedding cannot parse safely', async () => {
    const input = `<style>.banner { color: </style>`;
    const output = await format(input);

    // Intentional safety change: retain the entire original body on fallback.
    expect(output).toBe(input + '\n');
    expect(await format(output)).toBe(output);
  });

  it('respects embeddedLanguageFormatting off for script tags', async () => {
    const input = `<script>const state={count:1};</script>`;
    const output = await format(input, { embeddedLanguageFormatting: 'off' });

    expect(output).toBe(stripIndentWithNL(`<script>const state={count:1};</script>`));
  });

  it('trims trailing empty lines inside script and style blocks', async () => {
    const input = stripIndent(`
      <style>
        :root {
          --var-color: #fff;
        }

        body {
          background-color: red;
        }
      </style>
      <script>
        document.addEventListener('DOMContentLoaded', () => {
          document.body
            .querySelectorAll('.banner .form__input')
            ?.forEach($input => {
              $input.setAttribute('size', String($input.value.length + 5));
            });
        });
      </script>
    `);

    const firstPass = await format(input, { tabWidth: 2, useTabs: true });
    const secondPass = await format(firstPass, { tabWidth: 2, useTabs: true });

    expect(firstPass).toBe(secondPass);
    expect(firstPass).not.toMatch(/\n\s*\n\s*\n/);
  });

  it('does not keep boundary spaces as blank lines in script blocks', async () => {
    const input =
      '<a>code <script> window["wb-charts"] = { plugins: ["site!deps/jquery.flot.navigate.js"] }; </script> code</a>';
    const firstPass = await format(input, { printWidth: 30 });
    const secondPass = await format(firstPass, { printWidth: 30 });

    expect(firstPass).toBe(secondPass);
    expect(firstPass).toBe(stripIndentWithNL(`
      <a>
        code
        <script>
          window["wb-charts"] = {
            plugins: [
              "site!deps/jquery.flot.navigate.js",
            ],
          };
        </script>
        code
      </a>
    `));
  });

  it('does not treat apostrophes inside pre text as unclosed raw text quotes', async () => {
    const input = "<section><pre><code>I'm here</code></pre><p>After</p></section>";
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <section>
        <pre><code>I'm here</code></pre>
        <p>After</p>
      </section>
    `));
    expect(await format(output)).toBe(output);
  });
});

describe('multiline comment indentation', () => {
  it('normalizes inner indentation while respecting surrounding depth', async () => {
    const input = stripIndent(`
      {{!--
                @name Example slider

         imageLoading: "eager" | "lazy";

                        items: CommentData[];
      --}}
      <section
        class="slider slider__section slider__section--wide"
        data-attribute="slider"
      >
        <link rel="stylesheet" href="@views/components/reviews/reviews.scss" />
        <link rel="stylesheet" href="@styles/comments.scss" />

        <div class="slider__container">
          {{!--
            @backend

               Keep this placeholder
          --}}
          <div class="slider__header"></div>
        </div>
      </section>
    `);

    const output = await format(input);

    expect(output).toMatch(
      /^{{!--\n\s*@name Example slider\n\n\s*imageLoading: "eager" \| "lazy";\n\n\s*items: CommentData\[];\n--}}/m,
    );
    expect(output).toMatch(/\n\s*{{!--\n\s*@backend\n\n\s*Keep this placeholder\n\s*--}}/m);
  });

  it('keeps tab-indented multiline comment markup idempotent inside nested elements', async () => {
    const input = stripIndent(`
      <div>
        {{!-- <img
        										src="@img/example.jpg"
        										alt=""
        									/> --}}
      </div>
    `);

    const first = await format(input, { useTabs: true, tabWidth: 4 });
    const second = await format(first, { useTabs: true, tabWidth: 4 });

    expect(first).toBe(second);
    expect(first).toBe(stripIndentWithNL(`
      <div>
      	{{!-- <img
      		src="@img/example.jpg"
      		alt=""
      	/> --}}
      </div>
    `));
  });

  it('heals previously expanded markup comments back to inline marker style', async () => {
    const input = stripIndent(`
      <div>
        {{!--
          <img
        										src="@img/example.jpg"
        										alt=""
        									/>
        --}}
      </div>
    `);

    const output = await format(input, { useTabs: true, tabWidth: 4 });

    expect(output).toBe(stripIndentWithNL(`
      <div>
      	{{!-- <img
      		src="@img/example.jpg"
      		alt=""
      	/> --}}
      </div>
    `));
  });

  it('keeps one indentation level inside documentation comments when tabs are enabled', async () => {
    const input = stripIndent(`
      {{!--
      @name Header block

      @description Whether tags are shown
      withTags?: boolean;

      authInfo?: {
      	urlPhoto?: string;
      }
      --}}
    `);

    const output = await format(input, { useTabs: true, tabWidth: 2 });

    expect(output).toBe(stripIndentWithNL(`
      {{!--
      	@name Header block

      	@description Whether tags are shown
      	withTags?: boolean;

      	authInfo?: {
      		urlPhoto?: string;
      	}
      --}}
    `));
  });

  it('keeps standalone closing marker indented for multiline comments inside opening tags', async () => {
    const input = stripIndent(`
      <a
        class="pagination__link pagination__link--active"
        href="#"
        {{!-- start active
          @backend помимо модификатора pagination__link--active добавит следующие атрибуты:
        --}}
        aria-disabled="true"
        tabindex="-1"
        aria-current="page"
        {{!-- end active --}}
      >
        2
      </a>
    `);

    const output = await format(input, { useTabs: true, tabWidth: 2 });

    expect(output).toBe(`<a
	class="pagination__link pagination__link--active"
	href="#"
	{{!-- start active
		@backend помимо модификатора pagination__link--active добавит следующие атрибуты:
	--}}
	aria-disabled="true"
	tabindex="-1"
	aria-current="page"
	{{!-- end active --}}
> 2 </a>
`);
    expect(output).not.toContain('\n --}}');
    expect(await format(output, { useTabs: true, tabWidth: 2 })).toBe(output);
  });
});

describe('unmatched structures', () => {
  it('does not synthesize closing tags for incomplete blocks', async () => {
    const input = stripIndent(`
      {{#if (or categoryName countView)}}
        {{! comment}}
        <div class="card__info">
    `);
    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(`
        {{#if (or categoryName countView)}}
        {{! comment}}
        <div class="card__info">
      `),
    );
  });

  it('keeps lone element start tags without adding implicit closings', async () => {
    const input = stripIndent(`
      <div class="card__info">
      lorem
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <div class="card__info">
      lorem
    `));
  });
});

describe('inline child elements', () => {
  it('keeps short inline text on a single line when within print width', async () => {
    const input =
      '<span class="banner__discount">Lorem ipsum dolor sit amet that still fits on one line</span>';
    const output = await format(input, { printWidth: 120 });

    expect(output).toBe(stripIndentWithNL(`
      <span class="banner__discount">Lorem ipsum dolor sit amet that still fits on one line</span>
    `));
  });

  it('keeps inline content containing mustache expressions on a single line when within print width', async () => {
    const input =
      '<span class="banner__discount">Lorem ipsum text with an amount {{ amount }} $ for one item</span>';
    const output = await format(input, { printWidth: 120 });

    expect(output).toBe(stripIndentWithNL(`
      <span class="banner__discount">Lorem ipsum text with an amount {{ amount }} $ for one item</span>
    `));
  });

  it('wraps long single-text children without breaking a simple opening tag', async () => {
    const input = stripIndent(`
											<p class="delivery-info-modal__list-item-title">Стационарные игровые приставки Бытовая техника, Мобильный транспорт</p>
    `);

    const output = await format(input, { printWidth: 80 });

    expect(output).toBe(
      stripIndentWithNL(`
        <p class="delivery-info-modal__list-item-title">
          Стационарные игровые приставки Бытовая техника, Мобильный транспорт
        </p>
      `),
    );
  });

  it('expands long static class lists when the element can no longer stay inline', async () => {
    const input = stripIndent(`
											<p class="delivery-info-modal__list-item-title-2 delivery-info-modal__list-item-title-1 delivery-info-modal__list-item-title">Стационарные игровые приставки Бытовая техника, Мобильный транспорт</p>
    `);

    const output = await format(input, { printWidth: 80 });

    expect(output).toBe(
      stripIndentWithNL(`
        <p
          class="
            delivery-info-modal__list-item-title-2
            delivery-info-modal__list-item-title-1
            delivery-info-modal__list-item-title
          "
        >
          Стационарные игровые приставки Бытовая техника, Мобильный транспорт
        </p>
      `),
    );
  });
  
  it('moves the closing bracket to a new line when the opening tag wraps', async () => {
    const input = stripIndent(`
      <button class="modal__body-close-button button-primary-orange button" type="button" data-hystclose>Закрыть</button>
    `);

    const output = await format(input, { printWidth: 80 });

    expect(output).toBe(
      `<button
  class="modal__body-close-button button-primary-orange button"
  type="button"
  data-hystclose
>Закрыть</button>
`,
    );
  });

  it('keeps a glued partial child inline rather than introducing rendered whitespace', async () => {
    const input = `<span class="header__top-menu-link-icon">{{> 'snippets/icon-catalog'}}</span>`;

    const output = await format(input, { printWidth: 80, useTabs: true, tabWidth: 2 });

    expect(output).toBe(
      `<span class="header__top-menu-link-icon">{{> 'snippets/icon-catalog'}}</span>
`,
    );
  });

  it('does not leave short text glued to a wrapped opening tag line in deep nesting', async () => {
    const input = stripIndent(`
      <div><div><div><div><div><div><div><div><div><div><div><div><span class="delivery-info-modal__list-item-value">299 ₽</span></div></div></div></div></div></div></div></div></div></div></div></div>
    `);

    const output = await format(input, { printWidth: 80, useTabs: true, tabWidth: 2 });

    expect(output).toBe(
      `<div>
	<div>
		<div>
			<div>
				<div>
					<div>
						<div>
							<div>
								<div>
									<div>
										<div>
											<div>
												<span
													class="delivery-info-modal__list-item-value"
												>299 ₽</span>
											</div>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>
				</div>
			</div>
		</div>
	</div>
</div>
`,
    );
  });

  it('breaks inline elements with verbose class names and inline partials', async () => {
    const input =
      '<span class="hero-card__caption hero-card__caption--with-extra-copy hero-card__caption--desktop">{{> icon-star}} Super long caption text for promo card</span>';

    const output = await format(input, { printWidth: 80 });

    expect(output).toBe(
      `<span
  class="
    hero-card__caption
    hero-card__caption--with-extra-copy
    hero-card__caption--desktop
  "
>{{> icon-star}} Super long caption text for promo card</span>
`,
    );
  });

  it('preserves block formatting when inline partials are already on new lines', async () => {
    const input = stripIndent(`
      <span class="hero-card__caption hero-card__caption--with-extra-copy hero-card__caption--desktop">
        {{> icon-star}}
        Super long caption text for promo card
      </span>
    `);

    const output = await format(input, { printWidth: 80 });

    expect(output).toBe(
      `<span
  class="
    hero-card__caption
    hero-card__caption--with-extra-copy
    hero-card__caption--desktop
  "
>
  {{> icon-star}}
  Super long caption text for promo card
</span>
`,
    );
  });

  it('wraps inline content that mixes text, <br>, and mustache output', async () => {
    const input = '<p>Delivery to {{ city }}<br/>Tomorrow at {{ time }}</p>';

    const output = await format(input, { printWidth: 80 });

    expect(output).toBe(
      stripIndentWithNL(`
        <p>
          Delivery to
          {{ city }}
          <br />
          Tomorrow at
          {{ time }}
        </p>
      `),
    );
  });

  it('does not insert whitespace around inline conditional text', async () => {
    const input = '<span class="button__label">Buy{{#if count}} ({{ count }}){{/if}}</span>';

    const output = await format(input, { printWidth: 80 });

    expect(output).toBe(
      `<span class="button__label">Buy{{#if count}} ({{ count }}){{/if}}</span>
`,
    );
  });
});

describe('void elements', () => {
  it('treats source as self closing without explicit slash', async () => {
    const input = stripIndent('<source media="(min-width:1440px)" srcset="@img/pic.avif" type="image/avif">');
    const output = await format(input);
    expect(output).toBe(stripIndentWithNL(`<source media="(min-width:1440px)" srcset="@img/pic.avif" type="image/avif" />`));
  });

  it('preserves invalid closing tags on void elements instead of splitting them apart', async () => {
    const output = await format('<p>A<br></br>B</p>');

    expect(output).toBe(stripIndentWithNL(`
      <p>
        A
        <br></br>
        B
      </p>
    `));
  });

  it('avoids leading whitespace before the self-closing slash on its own line', async () => {
    const input = stripIndent(`<source media="(min-width: 650px)" srcset="@img/certificates/background/background.webp" type="image/webp"/>`);

    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`
      <source
        media="(min-width: 650px)"
        srcset="@img/certificates/background/background.webp"
        type="image/webp"
      />
    `));
  });

  it('breaks short self-closing attribute lists fully once the tag no longer fits', async () => {
    const input = '<input id="user2" class="ordering__modal-radio" type="radio" name="user" value="2" />';

    const output = await format(input, { useTabs: true, tabWidth: 4, printWidth: 70 });

    expect(output).toBe(stripIndentWithNL(`
      <input
      	id="user2"
      	class="ordering__modal-radio"
      	type="radio"
      	name="user"
      	value="2"
      />
    `));
  });
});

describe('data attribute ordering', () => {
  it('allows overriding data-* order through config', async () => {
    const input = '<div data-attribute-b="b" data-attribute-a="a" data-attribute-c="c"></div>';
    const output = await format(input, { dataAttributeOrder: ['data-attribute-c', 'data-attribute-a'] });
    expect(output).toBe(`<div data-attribute-c="c" data-attribute-a="a" data-attribute-b="b"></div>\n`);
  });
});

describe('attribute edge cases', () => {
  it('keeps angle brackets inside quoted attribute values as text', async () => {
    const output = await format(`<div data-json='{"html":"<b>"}'></div>`);

    expect(output).toBe(`<div data-json='{"html":"<b>"}'></div>\n`);
  });

  it('preserves self-closing custom elements as custom elements', async () => {
    const output = await format('<x-thing />');

    expect(output).toBe('<x-thing />\n');
  });
});

describe('handlebars attribute blocks', () => {
  const auto = { attributeBlockLayout: 'auto' };

  it('keeps expanded blocks by default and when explicitly requested', async () => {
    const input = '<input name="agree" {{#checked}}checked{{/checked}} />';
    const expected = '<input\n  name="agree"\n  {{#checked}}\n    checked\n  {{/checked}}\n/>\n';
    const expanded = { attributeBlockLayout: 'expanded' };
    expect(await format(input)).toBe(expected);
    expect(await format(input, expanded)).toBe(expected);
    expect(await format(expected, auto)).toBe(expected);
  });

  it('keeps a short source-inline toggle compact without forcing the tag to break', async () => {
    const input = '<my-checkbox name="agree" {{#checked}}checked{{/checked}} value="1"></my-checkbox>';
    const options = { ...auto, printWidth: input.length };
    expect(await format(input, options)).toBe(input + '\n');
    const wrapped = await format(input, auto);
    expect(wrapped).toContain('  {{#checked}}checked{{/checked}}\n');
    expect(await format(wrapped, auto)).toBe(wrapped);
  });

  it('expands an overlong toggle and retains a block already expanded by the author', async () => {
    const input = '<button {{#if disabled}}aria-describedby="some-long-description-id" data-state="disabled"{{/if}}>Go</button>';
    const options = { ...auto, printWidth: 75 };
    const wrapped = await format(input, options);
    expect(wrapped).toBe('<button\n  {{#if disabled}}\n    aria-describedby="some-long-description-id" data-state="disabled"\n  {{/if}}\n>Go</button>\n');
    expect(await format(wrapped, options)).toBe(wrapped);
    expect(await format(wrapped, { ...auto, printWidth: 160 })).toBe(wrapped);
  });

  it('preserves block-scoped attribute order and keeps simple wrappers inline', async () => {
    const input = `<a href="{{ href }}" class="gallery__image-wrapper" tabindex="-1">
  <img
    alt="{{ name }}"
    title="{{ name }}"
    class="
      gallery__image
      {{#ifEquals imgLoading 'lazy'}}
        gallery__image--lazy
      {{/ifEquals}}
    "
    {{#ifEquals imgLoading 'lazy'}}
      src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABAQMAAAAl21bKAAAAA1BMVEUAAACnej3aAAAAAXRSTlMAQObYZgAAAApJREFUCNdjYAAAAAIAAeIhvDMAAAAASUVORK5CYII="
      data-attribute-src="{{ imgSrc }}"
    {{/ifEquals}}
    {{#ifEquals imgLoading 'eager'}}
      src="{{ imgSrc }}"
      loading="eager"
    {{/ifEquals}}
  />
</a>`;

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(`
        <a class="gallery__image-wrapper" href="{{ href }}" tabindex="-1">
          <img
            class="
              gallery__image
              {{#ifEquals imgLoading 'lazy'}}
                gallery__image--lazy
              {{/ifEquals}}
            "
            alt="{{ name }}"
            title="{{ name }}"
            {{#ifEquals imgLoading 'lazy'}}
              src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABAQMAAAAl21bKAAAAA1BMVEUAAACnej3aAAAAAXRSTlMAQObYZgAAAApJREFUCNdjYAAAAAIAAeIhvDMAAAAASUVORK5CYII="
              data-attribute-src="{{ imgSrc }}"
            {{/ifEquals}}
            {{#ifEquals imgLoading 'eager'}}
              src="{{ imgSrc }}"
              loading="eager"
            {{/ifEquals}}
          />
        </a>
      `),
    );
  });
});

describe('line wrapping', () => {
  it('wraps the attributes together with the opening tag bracket at the width boundary', async () => {
    const options = { printWidth: 120 };
    const value = 'x'.repeat(83);
    const input = `<div title="test" data-description="${value}"></div>`;
    const output = await format(input, options);
    expect(output).toBe(`<div\n  title="test"\n  data-description="${value}"\n></div>\n`);
    expect(await format(output, options)).toBe(output);
  });

  it('wraps long attribute lists to new lines when exceeding print width', async () => {
    const input =
      '<button class="hero-card__action hero-card__action--primary hero-card__action--mobile" type="button" data-attribute-modal="#signup" aria-controls="signup-modal">Join</button>';

    const output = await format(input, { printWidth: 80 });

    expect(output).toBe(
      `<button
  class="hero-card__action hero-card__action--primary hero-card__action--mobile"
  type="button"
  data-attribute-modal="#signup"
  aria-controls="signup-modal"
>Join</button>
`,
    );
  });

  it('wraps long attributes on void elements', async () => {
    const input =
      '<img class="hero-card__image hero-card__image--cover hero-card__image--desktop" src="/assets/banner/super-long-path/image-desktop@2x.png" alt="Promo banner with long description" loading="lazy" decoding="async">';

    const output = await format(input, { printWidth: 80 });

    expect(output).toBe(
      stripIndentWithNL(`
        <img
          class="hero-card__image hero-card__image--cover hero-card__image--desktop"
          src="/assets/banner/super-long-path/image-desktop@2x.png"
          alt="Promo banner with long description"
          loading="lazy"
          decoding="async"
        />
      `),
    );
  });
});

describe('element children', () => {
  it('keeps source-adjacent inline child elements glued', async () => {
    const input =
      '<a class="card__title-block" href="{{ href }}" tabindex="-1"><span class="card__title">{{ name }}</span></a>';

    const output = await format(input);

    expect(output).toBe(
      `<a class="card__title-block" href="{{ href }}" tabindex="-1"><span
    class="card__title"
  >{{ name }}</span></a>
`,
    );
  });

  it('avoids inlining single mustache children inside block programs', async () => {
    const input = stripIndent(`
      {{#if weight}}
        <li class="list__price-description list__price-description--mobile">{{ weight }}</li>
      {{/if}}
    `);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(`
        {{#if weight}}
          <li class="list__price-description list__price-description--mobile">
            {{ weight }}
          </li>
        {{/if}}
      `),
    );
  });
});

describe('raw text elements', () => {
  it('preserves multiline script content instead of collapsing it inline', async () => {
    const input = stripIndent(`<script>
  document.addEventListener('DOMContentLoaded', () => {
    console.log('ready');
  });
</script>`);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(`
        <script>
          document.addEventListener("DOMContentLoaded", () => {
            console.log("ready");
          });
        </script>
      `),
    );
  });

  it('keeps style blocks formatted across multiple lines', async () => {
    const input = stripIndent(`<style>
  .banner {
    display: none;
  }
</style>`);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(`
        <style>
          .banner {
            display: none;
          }
        </style>
      `),
    );
  });

  it('preserves textarea whitespace literally', async () => {
    const input = stripIndent(`<textarea>
  {{ value }}
</textarea>`);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(`
        <textarea>
          {{ value }}
        </textarea>
      `),
    );
  });

  it('preserves inline pre text spacing literally', async () => {
    const input = `<pre>  keep me  </pre>`;
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(`<pre>  keep me  </pre>`));
  });
});

describe('nested handlebars blocks and multiline attributes', () => {
  it('normalizes indentation and avoids blank lines directly inside blocks', async () => {
    const input = stripIndent(`
      <div>

      {{#if buttonHas}}

      {{#ifEquals titleButton "Rate"}}
      <button
              class="
                      button
                      button--primary-{{ colorButton }}
              "
              type="button"
              data-attribute-modal="#modal"
      >
              {{ titleButton }}
      </button>
      {{/ifEquals}}

      {{#ifEquals titleButton "Write review"}}
      <a
              class="
                      button
                      button--primary-{{ colorButton }}
              "
              href="#"
      >
              {{ titleButton }}
      </a>
      {{/ifEquals}}

      {{/if}}
      </div>
    `);

    const output = await format(input);

    expect(output).toBe(
      `<div>
  {{#if buttonHas}}

{{#ifEquals titleButton "Rate"}}
<button
  class="
    button
    button--primary-{{ colorButton }}
  "
  type="button"
  data-attribute-modal="#modal"
> {{ titleButton }} </button>
{{/ifEquals}}

{{#ifEquals titleButton "Write review"}}
<a
  class="
    button
    button--primary-{{ colorButton }}
  "
  href="#"
> {{ titleButton }} </a>
{{/ifEquals}}

{{/if}}
</div>
`,
    );
  });
});

describe('blank lines', () => {
  const template = stripIndent(`
    <div>
      {{#if value}}
        <span>one</span>
      {{/if}}

      <span>two</span>
    </div>
  `);

  it('preserves a single intentional blank line between nodes', async () => {
    const output = await format(template);

    expect(output).toBe(stripIndentWithNL(template));
  });

  it('drops root-level leading blank lines consistently', async () => {
    const input = `\n\n<section><div>Title</div></section>`;
    const output = await format(input);
    const secondPass = await format(output);

    expect(output).toBe(stripIndentWithNL(`
      <section>
        <div>Title</div>
      </section>
    `));
    expect(secondPass).toBe(output);
  });

  it('removes extra blank lines', async () => {
    const input = stripIndent(`
      <div>
        <span>one</span>



        <span>two</span>
      </div>
    `);

    const output = await format(input);

    expect(output).toBe(
      stripIndentWithNL(`
        <div>
          <span>one</span>

          <span>two</span>
        </div>
      `),
    );
  });

  it('reduces multiple blank lines to the configured maximum', async () => {
    const input = stripIndent(`
      <div>
        {{#if value}}
          <span>one</span>
        {{/if}}


        <span>two</span>
      </div>
    `);
    const output = await format(input);

    expect(output).toBe(stripIndentWithNL(template));
  });

  it('honors overrides that allow more than one blank line', async () => {
    const input = stripIndent(`
      <div>
        {{#if value}}
          <span>one</span>
        {{/if}}


        <span>two</span>
      </div>
    `);
    const output = await format(input, { maxEmptyLines: 2 });

    expect(output).toBe(stripIndentWithNL(input));
  });
});

describe('nested inline content stability', () => {
  it('keeps inline descendants stable after normalizing text whitespace', async () => {
    const input = stripIndent(`
      <p>
        Long text before the link that was wrapped in the source template
        and then continues right before <a href="tel:84996819582"><strong>8 (499)
          681-95-82</strong></a>.
      </p>
    `);
    const output = await format(input);
    const secondPass = await format(output);

    expect(output).toBe(stripIndentWithNL(`
      <p>
        Long text before the link that was wrapped in the source template and then continues right before
        <a href="tel:84996819582"><strong>8 (499) 681-95-82</strong></a>.
      </p>
    `));
    expect(secondPass).toBe(output);
  });
});

describe('inline element edge whitespace', () => {
  for (const htmlWhitespaceSensitivity of ['strict', 'css'] as const) {
    const options = { htmlWhitespaceSensitivity };
    it(`aligns nested wrapping inline edges in ${htmlWhitespaceSensitivity}`, async () => {
      const source = '<div>\n    <span>\n        <span>\n            {{alpha}} {{beta}} {{gamma}} {{delta}} {{epsilon}} {{zeta}} {{eta}} {{theta}} {{iota}}\n        </span>\n    </span>\n</div>';
      const output = await format(source, options);
      expect(output).toBe('<div>\n  <span>\n    <span>\n      {{ alpha }} {{ beta }} {{ gamma }} {{ delta }} {{ epsilon }} {{ zeta }}\n      {{ eta }} {{ theta }} {{ iota }}\n    </span>\n  </span>\n</div>\n');
      expect(await format(output, options)).toBe(output);
    });
    it(`breaks inline edges around a block child in ${htmlWhitespaceSensitivity}`, async () => {
      const source = '<label>\n    <span>\n        {{#if checked}}\n            <div>x</div>\n        {{/if}}\n    </span>\n</label>';
      const output = await format(source, options);
      if (htmlWhitespaceSensitivity === 'css') {
        expect(output).toBe('<label>\n  <span>\n    {{#if checked}}\n      <div>x</div>\n    {{/if}}\n  </span>\n</label>\n');
      } else {
        // Strict block bodies retain literal source whitespace.
        expect(output).toContain('<label>\n  <span>\n');
        expect(output).toContain('\n    </span>\n</label>');
      }
      expect(await format(output, options)).toBe(output);
    });
    it(`respects maxEmptyLines at inline edges in ${htmlWhitespaceSensitivity}`, async () => {
      const source = '<span>\n\n\n x\n\n\n</span>';
      const output = await format(source, { ...options, maxEmptyLines: 1 });
      expect(output).toBe('<span>\n\n  x\n\n</span>\n');
      expect(await format(output, options)).toBe(output);
      expect(await format(source, { ...options, maxEmptyLines: 0 })).toBe('<span> x </span>\n');
    });
    it(`preserves short, absent, whitespace-only and Unicode edges in ${htmlWhitespaceSensitivity}`, async () => {
      const cases = [
        ['<span> x </span>', '<span> x </span>'],
        ['<span><b>x</b></span>', '<span><b>x</b></span>'],
        ['<span>   </span>', '<span> </span>'],
        ['<span>\u00a0{{a}}\u00a0</span>', '<span>\u00a0{{ a }}\u00a0</span>'],
        ['<span>< </span>', '<span>< </span>'],
      ];
      for (const [source, expected] of cases) {
        const output = await format(source, options);
        expect(output).toBe(expected + '\n');
        expect(await format(output, options)).toBe(output);
      }
      const output = await format('<span><b>{{alpha}} {{beta}} {{gamma}} {{delta}}</b></span>', { ...options, printWidth: 20 });
      expect(output).toContain('<span><b>');
      expect(output).toContain('</b></span>');
      expect(await format(output, { ...options, printWidth: 20 })).toBe(output);
    });
  }
});
