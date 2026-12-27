# @poliklot/prettier-plugin-handlebars

[![npm version](https://img.shields.io/npm/v/@poliklot/prettier-plugin-handlebars.svg)](https://www.npmjs.com/package/@poliklot/prettier-plugin-handlebars)

Prettier plugin for classic Handlebars templates with mixed HTML markup.

It formats `.hbs` / `.handlebars` files used in HTML-heavy Handlebars projects,
with a focus on stable, idempotent output and preserving classic Handlebars
semantics.

## Install

```bash
npm install --save-dev prettier @poliklot/prettier-plugin-handlebars
```

## Quick Start

Recommended config:

```js
/** @type {import("prettier").Config} */
module.exports = {
  plugins: ["@poliklot/prettier-plugin-handlebars"],
  overrides: [
    {
      files: ["*.hbs", "*.handlebars"],
      options: {
        parser: "handlebars",
      },
    },
  ],
};
```

The explicit override keeps `.hbs` files on this plugin even in Prettier versions that also know about other Handlebars-like parsers.

## Configuration Patterns

### 1. Minimal plugin setup

Use this only when you have verified that your Prettier version and editor resolve `.hbs` files to this plugin. The explicit override below is safer for shared projects.

```js
/** @type {import("prettier").Config} */
module.exports = {
  plugins: ["@poliklot/prettier-plugin-handlebars"],
};
```

### 2. Explicit Handlebars override

Use this when you want stable format-on-save behavior in editors, or when your project mixes multiple template types.

```js
/** @type {import("prettier").Config} */
module.exports = {
  plugins: ["@poliklot/prettier-plugin-handlebars"],
  overrides: [
    {
      files: ["*.hbs", "*.handlebars"],
      options: {
        parser: "handlebars",
      },
    },
  ],
};
```

### 3. Explicit Handlebars override with project style

Normal Prettier options still work and often matter a lot for `.hbs`.

```js
/** @type {import("prettier").Config} */
module.exports = {
  plugins: ["@poliklot/prettier-plugin-handlebars"],
  overrides: [
    {
      files: ["*.hbs", "*.handlebars"],
      options: {
        parser: "handlebars",
        printWidth: 120,
        useTabs: true,
        tabWidth: 4,
        singleQuote: true,
        htmlWhitespaceSensitivity: "ignore",
      },
    },
  ],
};
```

### 4. Local plugin path during dogfooding

Useful when you are testing the plugin from a neighboring repository before publishing a new npm version.

```js
/** @type {import("prettier").Config} */
module.exports = {
  plugins: ["../prettier-plugin-handlebars/dist/plugin.js"],
  overrides: [
    {
      files: ["*.hbs", "*.handlebars"],
      options: {
        parser: "handlebars",
      },
    },
  ],
};
```

### 5. JSON config

```json
{
  "plugins": ["@poliklot/prettier-plugin-handlebars"],
  "overrides": [
    {
      "files": ["*.hbs", "*.handlebars"],
      "options": {
        "parser": "handlebars",
        "printWidth": 120,
        "useTabs": true,
        "tabWidth": 4
      }
    }
  ]
}
```

## CLI

Published package:

```bash
npx prettier --write "src/**/*.{hbs,handlebars}" --plugin @poliklot/prettier-plugin-handlebars --parser handlebars
```

Pass `--plugin` explicitly when using plugin-specific flags such as
`--attribute-block-layout auto` or `--mustache-spacing tight` so Prettier
recognizes them while parsing the command line.

Local plugin build:

```bash
npx prettier --write "src/**/*.{hbs,handlebars}" --plugin ../prettier-plugin-handlebars/dist/plugin.js --parser handlebars
```

## Project Setup Audit

The package also ships a small setup helper:

```bash
npx @poliklot/prettier-plugin-handlebars init
```

By default this is a dry run. It reports whether the project has:

- local `prettier` and `@poliklot/prettier-plugin-handlebars` dependencies;
- a Prettier config that loads the plugin;
- an explicit `*.hbs` / `*.handlebars` override with `parser: "handlebars"`;
- `.prettierignore` patterns that skip Handlebars files.

Apply supported JSON config changes with:

```bash
npx @poliklot/prettier-plugin-handlebars init --write
```

Use it in CI or local checks with:

```bash
npx @poliklot/prettier-plugin-handlebars init --check
```

The helper can create or update `.prettierrc`, `.prettierrc.json`, and the `prettier` object in `package.json`. JavaScript, JSON5, YAML, and TOML configs are detected but not rewritten automatically; the command prints the manual action instead.

## API

```js
const prettier = require("prettier");
const plugin = require("@poliklot/prettier-plugin-handlebars");

async function run(source) {
  return prettier.format(source, {
    filepath: "template.hbs",
    parser: "handlebars",
    plugins: [plugin],
  });
}
```

## Plugin Options

### `dataAttributeOrder`

Custom ordering override for `data-*` attributes.

| Default | CLI Override | API Override |
| --- | --- | --- |
| `[]` | `--data-attribute-order <value>` | `dataAttributeOrder: string[]` |

```json
{
  "plugins": ["@poliklot/prettier-plugin-handlebars"],
  "dataAttributeOrder": ["data-testid", "data-state", "data-track"]
}
```

### `maxEmptyLines`

Maximum number of consecutive blank lines preserved between nodes.

| Default | CLI Override | API Override |
| --- | --- | --- |
| `1` | `--max-empty-lines <int>` | `maxEmptyLines: number` |

```json
{
  "plugins": ["@poliklot/prettier-plugin-handlebars"],
  "maxEmptyLines": 1
}
```

### `classAttributeSameLine`

Keep the first and last tokens of multiline conditional `class` attributes glued to their surrounding quotes.

| Default | CLI Override | API Override |
| --- | --- | --- |
| `false` | `--class-attribute-same-line` | `classAttributeSameLine: boolean` |

```json
{
  "plugins": ["@poliklot/prettier-plugin-handlebars"],
  "classAttributeSameLine": true
}
```

### `classAttributeLayout`

Control whether `class` attribute values may use multiple physical lines. The default `auto` mode preserves the existing formatting rules. Use `single-line` to keep static and conditional class values on one line; the surrounding HTML tag may still wrap.

| Default | CLI Override | API Override |
| --- | --- | --- |
| `"auto"` | `--class-attribute-layout <auto\|single-line>` | `classAttributeLayout: "auto" \| "single-line"` |

```json
{
  "plugins": ["@poliklot/prettier-plugin-handlebars"],
  "classAttributeLayout": "single-line"
}
```

`classAttributeLayout: "single-line"` takes precedence over `classAttributeSameLine`, whose existing behavior remains unchanged.

### `attributeBlockLayout`

By default, blocks that emit attributes in an opening tag expand onto separate
lines. Choose `"auto"` to keep a short block inline when it fits in `printWidth`.
The tag can wrap while the block stays on one line.

| Default | CLI Override | API Override |
| --- | --- | --- |
| `"expanded"` | `--attribute-block-layout <expanded\|auto>` | `attributeBlockLayout: "expanded" \| "auto"` |

With `"auto"`, a checkbox can keep its conditional attribute on the same line.

```hbs
<input name="agree" {{#checked}}checked{{/checked}} value="1" />
```

This applies to single-line blocks that emit complete static attributes.
Existing multiline blocks, branches with `{{else}}`, and whitespace control
markers keep their expanded or literal layout. `objectWrap` has no effect here.

### `mustacheSpacing`

Use `"tight"` to print simple value expressions as `{{value}}` and
`{{{html}}}`, including in normal attribute values. The default `"padded"`
prints `{{ value }}` and `{{{ html }}}`. Helper arguments and `{{& value}}`
expressions keep their existing spacing rules.

| Default | CLI Override | API Override |
| --- | --- | --- |
| `"padded"` | `--mustache-spacing <padded\|tight>` | `mustacheSpacing: "padded" \| "tight"` |

```json
{
  "plugins": ["@poliklot/prettier-plugin-handlebars"],
  "attributeBlockLayout": "auto",
  "mustacheSpacing": "tight"
}
```

## What The Plugin Handles Today

- HTML elements, void elements, comments, and custom elements
- `{{mustache}}`, `{{{triple-stash}}}`, block helpers, `{{else}}`, `{{else if ...}}`, partials
- whitespace control markers such as `{{~ value ~}}` and `{{~/if~}}`
- raw blocks such as `{{{{raw}}}}...{{{{/raw}}}}`
- block partials such as `{{#> layout}}...{{/layout}}`
- inline partial definitions such as `{{#*inline "name"}}...{{/inline}}`
- Mustache inheritance with parent templates and block overrides, such as `{{< layout}}...{{$title}}...{{/title}}{{/layout}}`
- Handlebars inside attribute values
- unquoted mustache attribute values such as `src={{ imgSrc }}`
- Handlebars blocks that emit attributes
- multiline class formatting with conditional modifiers
- comparison helper operators such as `{{#ifCompare a '===' b}}`
- hash params written as `key=value`, `key= value`, or `key = value`
- long helper and partial calls with nested subexpressions
- `prettier-ignore`, `prettier-ignore-start`, `prettier-ignore-end`
- root-level plain-text templates with inline mustaches
- embedded JavaScript / CSS formatting for plain `script` / `style` tags
- raw `script` / `style` preservation when content contains Handlebars or non-JS/CSS types
- literal `pre` / `textarea` text preservation
- unmatched / incomplete structures preserved as raw nodes instead of crashing
- recovery for some broken formatter output, such as split dynamic attribute names

## Real-World Examples

### `else if` chains

```hbs
{{#if primary}}
  Primary
{{else if secondary}}
  Secondary
{{else}}
  Fallback
{{/if}}
```

### Conditional class values

```hbs
<div
  class="
    card
    {{#if isPrimary}}
      card--primary
    {{else if isSecondary}}
      card--secondary
    {{/if}}
  "
></div>
```

### Partial params with relaxed spacing

```hbs
{{> 'ui/input-primary/input-primary'
  id='compare-family-name'
  type='text'
  placeholder='Family name'
}}
```

The parser accepts common source styles such as `id= 'value'` and `type = 'text'`, then prints them consistently as hash params.

### Mustache parent templates

The formatter is still Handlebars-first, but it also understands Mustache inheritance syntax used by projects such as Moodle:

```mustache
{{< theme_boost/drawer}}
  {{$drawerclasses}}{{{ classes }}}{{/drawerclasses}}
  {{$id}}{{{ id }}}{{/id}}
  {{$drawercontent}}{{{ content }}}{{/drawercontent}}
{{/theme_boost/drawer}}
```

Parent tags (`{{< layout}}`) stay expanded, while simple override blocks (`{{$name}}...{{/name}}`) can stay compact. This avoids the old behavior where `{{$name}}` was treated as a simple mustache and printed as `{{ $name }}`.

### Classic comparison helpers

```hbs
{{#ifCompare ../activeIndex '===' @index}}
  active
{{/ifCompare}}
```

Operators like `'==='`, `'!=='`, `'>'`, and `'<'` are kept as positional params instead of being mistaken for hash pairs.

## Current Limits

This is a `0.x` formatter focused on classic Handlebars.

Known limits:

- embedded JavaScript / CSS formatting is conservative and only runs for plain safe `script` / `style` content
- Glimmer / Ember-only syntax is treated as stress input, not as a compatibility target
- exact byte-level fixtures, such as BOM / no-final-newline tests, may still need project-level `prettier-ignore`

## Development

```bash
npm ci
npm run build
npm test
```

Useful scripts:

- `npm run build` - compile the plugin into `dist/`
- `npm test` - run the full automated suite
- `npm run check` - build + test + deterministic fuzz check
- `npm run corpus:check -- <path> [more-paths...]` - run an idempotence / crash-safety sweep over real template corpora
- `npm run corpus:oss` - clone and check a public OSS corpus from Ghost themes, Ghost classic templates, WET, `express-hbs`, `pillarjs/hbs`, and other real `.hbs` projects
- `npm run fuzz:parser` - run deterministic malformed-template fuzzing against the built plugin
- `npm run format:hbs-tree -- <path>` - format every `.hbs` / `.handlebars` file under a temp project copy before running that project's own build
- `PRETTIER_VERSION=3.2 npm run smoke:install` - pack the plugin, install it into a clean temp project, format a sample, and verify that `handlebars` is not installed
- `npm run pack:check` - inspect npm package contents with `npm pack --dry-run`

## VS Code Companion

If you work with Handlebars in VS Code, try [HBS Master](https://marketplace.visualstudio.com/items?itemName=poliklot.hbs-master) as a companion extension. It pairs well with this formatter and makes day-to-day `.hbs` editing more comfortable.

For formatter setup details, see [Editor Setup](./docs/EDITOR_SETUP.md).

## Troubleshooting and Migration

- [Troubleshooting](./docs/TROUBLESHOOTING.md)
- [Editor Setup](./docs/EDITOR_SETUP.md)
- [Migration Notes](./docs/MIGRATION.md)
- [Changelog](./CHANGELOG.md)
- [Release Automation](./docs/RELEASE_AUTOMATION.md)

## Notes

- This README is intentionally self-contained so it works well on npm too.
- If your editor does not format `.hbs` on save, the safest setup is an explicit `overrides` rule with `parser: "handlebars"`.

## Shared embedding work

See [shared embedding architecture and cross-repository dependencies](docs/shared-embedding.md). This source work depends on [the core tracking issue](https://github.com/Poliklot/template-format-core/issues/2).

## Semantic preservation

Syntax formatting preserves literal values, Unicode spaces and source-adjacent
inline boundaries. Plain-text templates retain their line breaks and indentation;
HTML wrapping is allowed only at existing collapsible whitespace. `printWidth` is
not permission to insert whitespace into an unbreakable text flow.

Shared semantic-preservation helpers are provided by `template-format-core` 0.2.1
or newer. Regression tests compare template execution before and after formatting.
