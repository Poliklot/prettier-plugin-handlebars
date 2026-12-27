# Changelog

All notable changes to `@poliklot/prettier-plugin-handlebars` are documented here.

This project follows the spirit of [Keep a Changelog](https://keepachangelog.com/), while staying in the `0.x` range until formatter behavior is hardened across more real-world Handlebars and Mustache-compatible templates.

## Unreleased

* Use the published `template-format-core@^0.2.0` registry dependency; no Git integration pin is required.

### Shared embedded-language safety

* Consume shared placeholder/Doc validation and HTML context from `template-format-core`, retaining Handlebars AST and dialect behavior.
* Preserve exact raw source on disabled/rejected embedding; retain required dynamic JS key quotes, expression grouping, literal markers and string whitespace. Unquoted template fragments may now select conservative fallback.
* See `docs/shared-embedding.md` and Poliklot/template-format-core#2 for the coordinated dependency and release gates.

## [0.5.0](https://github.com/Poliklot/prettier-plugin-handlebars/compare/prettier-plugin-handlebars-v0.4.2...prettier-plugin-handlebars-v0.5.0) (2026-12-27)


### Features

* Use `attributeBlockLayout: "auto"` to keep short conditional attributes on one line. The default remains `"expanded"` ([#97](https://github.com/Poliklot/prettier-plugin-handlebars/issues/97)).
* Use `mustacheSpacing: "tight"` to print simple expressions as `{{value}}` and `{{{html}}}`. The default remains `"padded"` ([#98](https://github.com/Poliklot/prettier-plugin-handlebars/issues/98)).

### Bug Fixes

* Wrap an opening tag with its attributes when the closing bracket crosses the print width ([#74](https://github.com/Poliklot/prettier-plugin-handlebars/issues/74)).
* Preserve spaces and align closing tags in nested inline elements in both `css` and `strict` modes ([#99](https://github.com/Poliklot/prettier-plugin-handlebars/issues/99)).
* Preserve significant spaces in conditional attribute values and class names.

## [0.4.2](https://github.com/Poliklot/prettier-plugin-handlebars/compare/prettier-plugin-handlebars-v0.4.1...prettier-plugin-handlebars-v0.4.2) (2026-11-17)


### Bug Fixes

* сохранён результат выполнения шаблонов Handlebars ([981f20c](https://github.com/Poliklot/prettier-plugin-handlebars/commit/981f20c90c1dce857f04232c67afc67ed0e423f3))

## [0.4.1](https://github.com/Poliklot/prettier-plugin-handlebars/compare/prettier-plugin-handlebars-v0.4.0...prettier-plugin-handlebars-v0.4.1) (2026-09-13)


### Bug Fixes

* **deps:** use published template-format-core 0.2.0 ([4d28799](https://github.com/Poliklot/prettier-plugin-handlebars/commit/4d28799acf1e35201fffffb84ca5c0b47ca0193b))
* preserve embedded semantics through shared core ([5e2c497](https://github.com/Poliklot/prettier-plugin-handlebars/commit/5e2c4978a5e932dc52554e5681fee98fd2cb37c4))
* preserve embedded semantics with shared core ([628e543](https://github.com/Poliklot/prettier-plugin-handlebars/commit/628e543dd7311d3f27c44995197ceb45c2da4aae))

## [0.4.0](https://github.com/Poliklot/prettier-plugin-handlebars/compare/prettier-plugin-handlebars-v0.3.4...prettier-plugin-handlebars-v0.4.0) (2026-08-17)


### Features

* add single-line class attribute layout ([#70](https://github.com/Poliklot/prettier-plugin-handlebars/issues/70)) ([a69f5dc](https://github.com/Poliklot/prettier-plugin-handlebars/commit/a69f5dc1272b5e69073bc75208669fc11754ac7b))

## [0.3.4](https://github.com/Poliklot/prettier-plugin-handlebars/compare/prettier-plugin-handlebars-v0.3.3...prettier-plugin-handlebars-v0.3.4) (2026-08-11)


### Bug Fixes

* **deps:** refresh transitive dependencies ([0c2e689](https://github.com/Poliklot/prettier-plugin-handlebars/commit/0c2e689e2b7afa2cad8149e3778626336bf4ae6f))

## [0.3.3](https://github.com/Poliklot/prettier-plugin-handlebars/compare/prettier-plugin-handlebars-v0.3.2...prettier-plugin-handlebars-v0.3.3) (2026-07-27)

### deps

* **dev:** update Prettier and Node.js types and resolve the PostCSS advisory

## [0.3.2](https://github.com/Poliklot/prettier-plugin-handlebars/compare/prettier-plugin-handlebars-v0.3.1...prettier-plugin-handlebars-v0.3.2) (2026-07-13)


### deps

* **dev:** update development dependencies ([b371d1a](https://github.com/Poliklot/prettier-plugin-handlebars/commit/b371d1ad75a80c3d0c0a498436c07801666b42b7))

## [0.3.1](https://github.com/Poliklot/prettier-plugin-handlebars/compare/prettier-plugin-handlebars-v0.3.0...prettier-plugin-handlebars-v0.3.1) (2026-07-06)


### deps

* **dev:** update development dependency ranges ([2ceb080](https://github.com/Poliklot/prettier-plugin-handlebars/commit/2ceb0802aec8f34d8f2faea231f4efa640542db3))

## [0.3.0](https://github.com/Poliklot/prettier-plugin-handlebars/compare/prettier-plugin-handlebars-v0.2.17...prettier-plugin-handlebars-v0.3.0) (2026-07-06)


### Features

* add same-line conditional class option ([fb18c3e](https://github.com/Poliklot/prettier-plugin-handlebars/commit/fb18c3e23d5d97ae6fb741a7a7123c5d3d33f2f8))

## [0.2.17](https://github.com/Poliklot/prettier-plugin-handlebars/compare/prettier-plugin-handlebars-v0.2.16...prettier-plugin-handlebars-v0.2.17) (2026-06-29)


### deps

* **dev:** update development dependencies ([0147c20](https://github.com/Poliklot/prettier-plugin-handlebars/commit/0147c20f0810a108e8ca14029daa5defc3ceb7c2))

## [0.2.16](https://github.com/Poliklot/prettier-plugin-handlebars/compare/prettier-plugin-handlebars-v0.2.15...prettier-plugin-handlebars-v0.2.16) (2026-06-22)


### Bug Fixes

* make hbs-prettier-init a direct init shortcut ([3e747bf](https://github.com/Poliklot/prettier-plugin-handlebars/commit/3e747bf63081e24fc3491b4b332c77c30977d76d))

## [0.2.15](https://github.com/Poliklot/prettier-plugin-handlebars/compare/prettier-plugin-handlebars-v0.2.14...prettier-plugin-handlebars-v0.2.15) (2026-06-11)


### Bug Fixes

* include node types for TypeScript 6 ([d18e31c](https://github.com/Poliklot/prettier-plugin-handlebars/commit/d18e31c87473ec6c3fb1deccc886774c8d4f0ffe))

## 0.2.14 - 2026-06-03

### Changed

- Switched shared formatter infrastructure to the external `template-format-core` package.
- Bumped the external formatter core dependency to `template-format-core@^0.1.1`.

## 0.2.13 - 2026-06-01

### Added

- Added project setup guidance for editor integrations and common Prettier plugin resolution problems.
- Added migration notes for upgrading from ad-hoc Handlebars formatting, ignored `.hbs` files, or older package versions.
- Added an `init` command that can audit a project, create or update JSON Prettier config, and warn when `.hbs` / `.handlebars` files are ignored.
- Added support for Mustache inheritance parent templates: `{{< layout}}...{{/layout}}`.
- Added support for Mustache block overrides inside parent templates: `{{$title}}...{{/title}}`.
- Added coverage for slash-separated parent names, dynamic parent names, multiline override bodies, incomplete parent recovery, and the Moodle-style drawer template from issue #39.

### Fixed

- Stopped formatting Mustache block override openings such as `{{$title}}` as simple mustache statements like `{{ $title }}`.
- Kept parent templates expanded instead of collapsing multiple override blocks and comments into one unreadable line.
