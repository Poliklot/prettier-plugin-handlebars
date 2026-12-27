import { locEnd, locStart, parse } from './parser';
import { printer } from './printer';

export const languages = [
  {
    name: 'Handlebars',
    type: 'markup',
    parsers: ['handlebars'],
    extensions: ['.hbs', '.handlebars'],
    aliases: ['hbs', 'htmlbars', 'classic-handlebars'],
    vscodeLanguageIds: ['handlebars'],
  },
];

export const parsers = {
  'handlebars': {
    parse,
    astFormat: 'handlebars-ast',
    locStart,
    locEnd,
  },
};

export const printers = {
  'handlebars-ast': printer,
};

export const options = {
  dataAttributeOrder: {
    since: '0.1.0',
    category: 'HTML',
    type: 'string',
    array: true,
    default: [{ value: [] }],
    description: 'Ordering override for data-* attributes.',
  },
  maxEmptyLines: {
    since: '0.1.0',
    category: 'HTML',
    type: 'int',
    default: 1,
    description: 'Maximum number of consecutive blank lines to preserve between nodes.',
  },
  classAttributeSameLine: {
    since: '0.2.17',
    category: 'HTML',
    type: 'boolean',
    default: false,
    description: 'Keep the first and last tokens of multiline conditional class attributes glued to their quotes.',
  },
  attributeBlockLayout: {
    category: 'Handlebars',
    type: 'choice',
    default: 'expanded',
    description: 'Control blocks that emit attributes in an opening tag.',
    choices: [
      { value: 'expanded', description: 'Print block bodies on separate lines.' },
      { value: 'auto', description: 'Keep short, single-line blocks of static attributes inline when they fit.' },
    ],
  },
  mustacheSpacing: {
    category: 'Handlebars',
    type: 'choice',
    default: 'padded',
    description: 'Control padding inside simple Handlebars expressions.',
    choices: [
      { value: 'padded', description: 'Print simple expressions with inner spaces.' },
      { value: 'tight', description: 'Print simple expressions without inner spaces.' },
    ],
  },
  classAttributeLayout: {
    since: '0.4.0',
    category: 'HTML',
    type: 'choice',
    default: 'auto',
    description: 'Control whether class attribute values may use multiple lines.',
    choices: [
      {
        value: 'auto',
        description: 'Wrap long and conditional class attributes using the default formatting rules.',
      },
      {
        value: 'single-line',
        description: 'Keep class attribute values on a single physical line.',
      },
    ],
  },
};

export const defaultOptions = {};
