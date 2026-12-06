import {regexWords,words,chars,stopWords,analysisSettings,reading,lineStats,charStats,sentenceStats,paragraphStats,textAnalysis} from './text-statistics.js';
import DOMPurify from 'dompurify';
import { choice, check, download, enabled, escapeRegex, field, integer, make, number, present, splitLines } from './shared.js';
import { regexRun } from './developer.js';

const formats = ['.txt', '.md', '.markdown', '.csv', '.html', 'text/plain', 'text/markdown', 'text/html'];
const tool = (id, title, description, operation, settings = []) => ({ ...make('Text', id, title, description, operation, settings, formats), input: 'both' });
const lines = (id, title, description, transform, settings = []) => tool(id, title, description, (input, v) => transform(splitLines(input), v).join('\n'), settings);
function normalizedWords(input) {
  return input.normalize('NFC')
    .replace(/(\p{Ll}|\p{N})(\p{Lu})/gu, '$1 $2')
    .replace(/(\p{Lu})(\p{Lu}\p{Ll})/gu, '$1 $2')
    .match(/[\p{L}\p{N}\p{M}]+/gu) ?? [];
}

const upperFirst = word => word.replace(/\p{L}/u, match => match.toLocaleUpperCase());
const lower = word => word.toLocaleLowerCase();
const caps = word => word.toLocaleUpperCase();
const caseFns = {
  'camelCase': text => normalizedWords(text).map((word, i) => i ? upperFirst(lower(word)) : lower(word)).join(''),
  'PascalCase': text => normalizedWords(text).map(word => upperFirst(lower(word))).join(''),
  'snake_case': text => normalizedWords(text).map(lower).join('_'),
  'kebab-case': text => normalizedWords(text).map(lower).join('-'),
  'Slug': text => normalizedWords(text.normalize('NFKD').replace(/\p{M}/gu, '')).map(lower).join('-'),
  'CONSTANT_CASE': text => normalizedWords(text).map(caps).join('_'),
  'dot.case': text => normalizedWords(text).map(lower).join('.'),
  'path/case': text => normalizedWords(text).map(lower).join('/'),
  'lowercase': lower,
  'UPPERCASE': caps,
  'Title Case': text => text.toLocaleLowerCase().replace(/(^|[^\p{L}\p{M}\p{N}'’])(\p{L})/gu, (_, prefix, char) => prefix + char.toLocaleUpperCase()),
  'Sentence case': text => text.toLocaleLowerCase().replace(/(^|[.!?]\s+|\n+)([^\p{L}\p{N}\n]*)(\p{L})/gu, (_, prefix, prelude, char) => prefix + prelude + char.toLocaleUpperCase()),
  'Train-Case': text => normalizedWords(text).map(word => upperFirst(lower(word))).join('-'),
  'Alternating case': text => {
    let index = 0;
    return text.replace(/\p{L}/gu, char => index++ % 2 ? caps(char) : lower(char));
  },
  'Inverse case': text => text.replace(/\p{L}/gu, char => char === caps(char) ? lower(char) : caps(char)),
};

const cases = ['camel-case', 'pascal-case', 'snake-case', 'kebab-case', 'slug-generator', 'constant-case', 'dot-case', 'path-case', 'lowercase', 'uppercase', 'title-case', 'sentence-case'];
const extract = (id, name, regex) => tool(id, 'Extract ' + name, 'Find and list matching ' + name.toLocaleLowerCase() + '.', (input, v) => {
  const result = [...input.matchAll(regex)].map(match => match[0]);
  return (enabled(v.unique) ? [...new Set(result)] : result).join('\n');
}, [check('unique', 'Remove duplicates', true)]);

const sortMode = choice('mode', 'Sort by', ['Alphabetical', 'Natural', 'Length']);
const sortOrder = choice('order', 'Order', ['Ascending', 'Descending']);
function sortedLines(values, v) {
  const collator = new Intl.Collator(undefined, { numeric: v.mode === 'Natural', sensitivity: enabled(v.sensitive) ? 'variant' : 'base' });
  const direction = v.order === 'Descending' ? -1 : 1;
  return [...values].sort((a, b) => direction * (v.mode === 'Length' ? chars(a) - chars(b) : collator.compare(a, b)));
}
function dedupe(values, v) {
  const seen = new Set();
  return values.filter(line => {
    const key = enabled(v.sensitive) ? line : line.toLocaleLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
const sensitive = check('sensitive', 'Case-sensitive', true);
const diffOptions = [field('second', 'Comparison text', '', 'textarea'), number('context', 'Context lines', 3, 0, 100)];
async function lineDiff(input, v) {
  if (input === v.second) return 'No differences.';
  const { createTwoFilesPatch } = await import('diff');
  return download(createTwoFilesPatch('original', 'comparison', input, v.second, '', '', { context: integer(v.context, 0, 100) }), 'comparison.diff');
}

function sanitize(html, inline = false) {
  const opts = {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['style', 'script', 'iframe', 'img', 'audio', 'video', 'source', 'form', 'link', 'object', 'embed'],
    FORBID_ATTR: ['style', 'ping', 'target', 'srcset', ...(inline ? ['href'] : [])],
  };
  if (globalThis.__vipervoid_node?.sanitizeHtml) return globalThis.__vipervoid_node.sanitizeHtml(html, opts);
  if (!DOMPurify.isSupported) throw new Error('HTML preview requires browser document APIs.');
  return DOMPurify.sanitize(html, opts);
}

async function markdownHtml(input) {
  const { marked } = await import('marked');
  return sanitize(marked.parse(input, { gfm: true, async: false }));
}
async function markdownDownload(input) {
  const html = await markdownHtml(input);
  return { ...download(html, 'document.html', 'text/html;charset=utf-8'), html: sanitize(html, true) };
}

async function markdownLinks(input) {
  const { marked } = await import('marked');
  const result = [];
  const tokens = marked.lexer(input);
  marked.walkTokens(tokens, token => {
    if (token.type === 'image' || token.type === 'link') result.push({ kind: token.type, title: token.text, url: token.href });
  });
  return present(result);
}

async function markdownContents(input, v) {
  const { marked } = await import('marked');
  const seen = new Map();
  const result = [];
  const start = integer(v.min, 1, 6), end = integer(v.max, start, 6);
  for (const token of marked.lexer(input)) {
    if (token.type !== 'heading') continue;
    const label = token.text.replace(/!?\[([^\]]+)\]\([^)]+\)/g, '$1').replace(/<[^>]+>/g, '').replace(/[*_~]/g, '');
    const base = label.trim().toLocaleLowerCase().replace(/[^\p{L}\p{N}\p{M} \-_]/gu, '').replaceAll(' ', '-');
    let slug = base;
    let count = seen.get(base) ?? 0;
    while (seen.has(slug)) slug = base + '-' + ++count;
    seen.set(base, count);
    seen.set(slug, 0);
    if (token.depth >= start && token.depth <= end) result.push('  '.repeat(token.depth - start) + (enabled(v.numbered) ? '1. [' : '- [') + label.replace(/[\[\]]/g, '\\$&') + '](#' + slug + ')');
  }
  return result.join('\n');
}

const lorem = [
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
  'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
  'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.',
  'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur.',
  'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
];
const fancyStyles = {
  Bold: [0x1d400, 0x1d41a, 0x1d7ce],
  Italic: [0x1d434, 0x1d44e, null, { h: 'ℎ' }],
  Cursive: [0x1d49c, 0x1d4b6, null, { B: 'ℬ', E: 'ℰ', F: 'ℱ', H: 'ℋ', I: 'ℐ', L: 'ℒ', M: 'ℳ', R: 'ℛ', e: 'ℯ', g: 'ℊ', o: 'ℴ' }],
  'Bold cursive': [0x1d4d0, 0x1d4ea],
  'Bold italic': [0x1d468, 0x1d482],
  'Double-struck': [0x1d538, 0x1d552, 0x1d7d8, { C: 'ℂ', H: 'ℍ', N: 'ℕ', P: 'ℙ', Q: 'ℚ', R: 'ℝ', Z: 'ℤ' }],
  Fraktur: [0x1d504, 0x1d51e, null, { C: 'ℭ', H: 'ℌ', I: 'ℑ', R: 'ℜ', Z: 'ℨ' }],
  'Bold fraktur': [0x1d56c, 0x1d586],
  Sans: [0x1d5a0, 0x1d5ba, 0x1d7e2],
  'Bold sans': [0x1d5d4, 0x1d5ee, 0x1d7ec],
  'Italic sans': [0x1d608, 0x1d622],
  'Bold italic sans': [0x1d63c, 0x1d656],
  Monospace: [0x1d670, 0x1d68a, 0x1d7f6],
  Bubble: [0x24b6, 0x24d0, null, { 0: '⓪', 1: '①', 2: '②', 3: '③', 4: '④', 5: '⑤', 6: '⑥', 7: '⑦', 8: '⑧', 9: '⑨' }],
  Square: [0x1f130, 0x1f130],
  'Black square': [0x1f170, 0x1f170],
  Fullwidth: [0xff21, 0xff41, 0xff10],
};
const smallCaps = Array.from('ᴀʙᴄᴅᴇꜰɢʜɪᴊᴋʟᴍɴᴏᴘǫʀꜱᴛᴜᴠᴡxʏᴢ');
const flip = {
  a: 'ɐ', b: 'q', c: 'ɔ', d: 'p', e: 'ǝ', f: 'ɟ', g: 'ƃ', h: 'ɥ', i: 'ᴉ', j: 'ɾ', k: 'ʞ', l: 'l', m: 'ɯ',
  n: 'u', o: 'o', p: 'd', q: 'b', r: 'ɹ', s: 's', t: 'ʇ', u: 'n', v: 'ʌ', w: 'ʍ', x: 'x', y: 'ʎ', z: 'z',
  0: '0', 1: 'Ɩ', 2: 'ᄅ', 3: 'Ɛ', 4: 'ㄣ', 5: 'ϛ', 6: '9', 7: 'ㄥ', 8: '8', 9: '6',
  '!': '¡', '?': '¿', '.': '˙', ',': "'", '(': ')', ')': '(', '[': ']', ']': '[',
};
const decoration = { Strikethrough: '\u0336', Underline: '\u0332', 'Double underline': '\u0333', Slashed: '\u0338' };
const superScript = Array.from('⁰¹²³⁴⁵⁶⁷⁸⁹');
const subScript = Array.from('₀₁₂₃₄₅₆₇₈₉');
const superLetters = { a: 'ᵃ', b: 'ᵇ', c: 'ᶜ', d: 'ᵈ', e: 'ᵉ', f: 'ᶠ', g: 'ᵍ', h: 'ʰ', i: 'ⁱ', j: 'ʲ', k: 'ᵏ', l: 'ˡ', m: 'ᵐ', n: 'ⁿ', o: 'ᵒ', p: 'ᵖ', r: 'ʳ', s: 'ˢ', t: 'ᵗ', u: 'ᵘ', v: 'ᵛ', w: 'ʷ', x: 'ˣ', y: 'ʸ', z: 'ᶻ' };
const subLetters = { a: 'ₐ', e: 'ₑ', h: 'ₕ', i: 'ᵢ', j: 'ⱼ', k: 'ₖ', l: 'ₗ', m: 'ₘ', n: 'ₙ', o: 'ₒ', p: 'ₚ', r: 'ᵣ', s: 'ₛ', t: 'ₜ', u: 'ᵤ', v: 'ᵥ', x: 'ₓ' };
const boxed = { 'Filled circles': 0x1f150, Parenthesized: 0x249c };
const styles = [...Object.keys(fancyStyles), ...Object.keys(boxed), 'Small caps', 'Upside down', ...Object.keys(decoration), 'Superscript', 'Subscript', 'Spaced'];
function styled(input, style) {
  if (Object.hasOwn(decoration, style)) return input.replace(/\S/gu, value => value + decoration[style]);
  if (style === 'Upside down') return [...input].reverse().map(char => flip[char.toLowerCase()] ?? char).join('');
  if (style === 'Small caps') return input.replace(/[a-z]/gi, char => smallCaps[char.toLowerCase().charCodeAt(0) - 97]);
  if (Object.hasOwn(boxed, style)) return input.replace(/[a-z]/gi, char => String.fromCodePoint(boxed[style] + char.toLowerCase().charCodeAt(0) - 97));
  if (style === 'Spaced') return [...input].join(' ');
  if (style === 'Superscript' || style === 'Subscript') {
    const digit = style === 'Superscript' ? superScript : subScript;
    const letters = style === 'Superscript' ? superLetters : subLetters;
    return input.replace(/[a-z0-9]/gi, char => digit[char] ?? letters[char.toLowerCase()] ?? char);
  }
  const [upper, lower, digit, overrides = {}] = fancyStyles[style];
  return input.replace(/[A-Za-z0-9]/g, char => {
    if (Object.hasOwn(overrides, char)) return overrides[char];
    const code = char.charCodeAt(0);
    const mapped = code >= 97 ? lower + code - 97 : code >= 65 ? upper + code - 65 : digit == null ? code : digit + code - 48;
    return String.fromCodePoint(mapped);
  });
}

function reverseStyles(input) {
  const special = new Map(smallCaps.map((char, i) => [char, String.fromCharCode(97 + i)]));
  const from = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const style of ['Square', 'Black square', ...Object.keys(boxed)]) [...styled(from, style)].forEach((char, i) => special.set(char, from[i]));
  return [...input].map(char => special.get(char) ?? char).join('').normalize('NFKC').replace(/[\u0332\u0333\u0336\u0338]/g, '');
}

const trimmed = values => values.map(line => line.trim());
const removeEmpty = values => values.filter(line => line.trim());
const collapse = input => input.replace(/[^\S\r\n]+/g, ' ');
const stripLineNumbers = input => input.replace(/^\s*\d+[.)\t: ]\s?/, '');
const straightQuotes = input => input.replace(/[\u2018-\u201b]/g, "'").replace(/[\u201c-\u201f]/g, '"');
const urlPattern = /(?:https?:\/\/|www\.)[^\s<>"'［］]+(?<![.,;:!?)}\]])/giu;
const emailPattern = /[\p{L}\p{N}._%+-]+@(?:[\p{L}\d-]+\.)+[\p{L}]{2,}/giu;
function stripTags(input) {
  const doc = new DOMParser().parseFromString(sanitize(input).replace(/<\/(?:p|li|div|h[1-6]|tr)>|<br\b[^>]*>/gi, '$&\n'), 'text/html');
  return doc.body.textContent.trim();
}
function shuffle(data) {
  for (let i = data.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [data[i], data[j]] = [data[j], data[i]];
  }
  return data;
}
const markdownFormat = async input => {
  const [prettier, plugin] = await Promise.all([import('prettier/standalone'), import('prettier/plugins/markdown')]);
  return download(await prettier.format(input, { parser: 'markdown', plugins: [plugin.default ?? plugin] }), 'formatted.md');
};

export const textTools = [
  tool('markdown-editor', 'Markdown Editor', 'Render Markdown to a sanitized preview and export HTML.', markdownDownload),
  tool('markdown-preview', 'Markdown Preview', 'Render the supplied Markdown into HTML with a sanitized preview.', markdownDownload),
  tool('markdown-to-html', 'Markdown to HTML', 'Convert Markdown to sanitized HTML.', markdownDownload),
  tool('html-to-markdown', 'HTML to Markdown', 'Convert sanitized HTML to Markdown.', async input => {
    const { default: TurndownService } = await import('turndown');
    return download(new TurndownService({ headingStyle: 'atx', codeBlockStyle: 'fenced' }).turndown(sanitize(input)), 'document.md');
  }),
  tool('markdown-toc', 'Markdown TOC Generator', 'Generate an outline with GitHub-style heading anchors.', markdownContents, [number('min', 'Start heading level', 1, 1, 6), number('max', 'End heading level', 6, 1, 6), check('numbered', 'Numbered list')]),
  tool('markdown-link-extractor', 'Markdown Link Extractor', 'Extract Markdown links, references and image destinations.', markdownLinks),
  tool('markdown-formatter', 'Markdown Formatter', 'Format Markdown headings, lists and spacing with Prettier.', markdownFormat),
  tool('text-analyzer', 'Text Analyzer', 'Summarize counts, reading time, approximate readability and frequent words.', textAnalysis, analysisSettings),
  tool('word-counter', 'Word Counter', 'Count words with Unicode-aware language segmentation.', input => present({ words: words(input) })),
  tool('character-counter', 'Character Counter', 'Count graphemes, code points, UTF-8 bytes and non-whitespace characters.', input => present(charStats(input))),
  tool('reading-time', 'Reading Time', 'Estimate time to read or speak the input at configurable rates.', (input, v) => present(reading(input, v)), analysisSettings),
  tool('sentence-counter', 'Sentence Counter', 'Count sentences and calculate average words per sentence.', input => present(sentenceStats(input))),
  tool('paragraph-counter', 'Paragraph Counter', 'Count paragraphs and calculate average words per paragraph.', input => present(paragraphStats(input))),
  tool('line-counter', 'Line Counter', 'Count lines, blank lines and the length of the longest line.', input => present(lineStats(input))),
  lines('text-cleaner', 'Text Cleaner', 'Trim, deduplicate, sort and normalize line spacing.', (data, v) => {
    if (enabled(v.stripHtml)) data = splitLines(stripTags(data.join('\n')));
    if (enabled(v.removeUrls)) data = data.map(line => line.replace(urlPattern, ''));
    if (enabled(v.removeEmails)) data = data.map(line => line.replace(emailPattern, ''));
    if (enabled(v.quotes)) data = data.map(straightQuotes);
    if (enabled(v.stripNumbers)) data = data.map(stripLineNumbers);
    if (enabled(v.trim)) data = trimmed(data);
    if (enabled(v.collapse)) data = data.map(collapse);
    if (enabled(v.remove)) data = removeEmpty(data);
    if (enabled(v.unique)) data = dedupe(data, v);
    if (enabled(v.sort)) data = sortedLines(data, v);
    if (enabled(v.reverse)) data.reverse();
    if (enabled(v.shuffle)) shuffle(data);
    return data;
  }, [check('trim', 'Trim lines', true), check('collapse', 'Collapse repeated spaces'), check('remove', 'Remove blank lines', true), check('unique', 'Remove duplicate lines', true), sensitive,
    check('stripNumbers', 'Remove leading line numbers'), check('sort', 'Sort lines'), sortMode, sortOrder, check('reverse', 'Reverse lines'), check('shuffle', 'Shuffle lines'),
    check('removeUrls', 'Remove URLs'), check('removeEmails', 'Remove email addresses'), check('stripHtml', 'Strip HTML tags'), check('quotes', 'Straighten smart quotes')]),
  lines('remove-duplicate-lines', 'Remove Duplicate Lines', 'Keep the first instance of every unique line.', dedupe, [sensitive]),
  lines('sort-lines', 'Sort Lines', 'Sort alphabetically, naturally, or by line length.', sortedLines, [sortMode, sortOrder, sensitive]),
  lines('reverse-lines', 'Reverse Lines', 'Reverse the order of lines.', data => data.reverse()),
  lines('remove-empty-lines', 'Remove Empty Lines', 'Remove empty and whitespace-only lines.', removeEmpty),
  lines('trim-whitespace', 'Trim Whitespace', 'Remove surrounding whitespace from each line.', trimmed),
  lines('shuffle-lines', 'Shuffle Lines', 'Shuffle lines with the Fisher–Yates algorithm.', shuffle),
  tool('remove-extra-spaces', 'Remove Extra Spaces', 'Collapse horizontal whitespace while preserving line breaks.', collapse),
  tool('smart-quotes', 'Smart Quotes to Straight', 'Replace curly quotes with plain straight quotes.', straightQuotes),
  tool('strip-html-tags', 'Strip HTML Tags', 'Extract text from sanitized HTML without scripts or styles.', stripTags),
  extract('extract-urls', 'URLs', urlPattern),
  extract('extract-emails', 'Emails', emailPattern),
  extract('extract-hashtags', 'Hashtags', /(?<![\p{L}\p{N}_])#[\p{L}\p{N}_]+/gu),
  extract('extract-mentions', 'Mentions', /(?<![\p{L}\p{N}_.])@[\p{L}\p{N}_]+/gu),
  extract('extract-numbers', 'Numbers', /[+-]?(?:\d+(?:[.,]\d+)*|\.\d+)(?:e[+-]?\d+)?/gi),
  extract('extract-phone-numbers', 'Phone Numbers', /(?<![\w\d])(?:\+\d{1,3}[ .-]?)?(?:\(\d{2,4}\)|\d{2,4})[ .-]?\d{3,4}[ .-]?\d{3,4}(?![\w\d])/g),
  tool('case-converter', 'Case Converter', 'Convert text to common prose and programming cases.', (input, v) => caseFns[v.mode](input), [choice('mode', 'Case style', Object.keys(caseFns))]),
  ...cases.map((id, i) => {
    const title = Object.keys(caseFns)[i];
    return tool(id, id === 'slug-generator' ? 'Slug Generator' : title, 'Convert text to ' + title + '.', caseFns[title]);
  }),
  tool('whitespace-visualizer', 'Whitespace Visualizer', 'Reveal spaces, tabs, newlines and invisible Unicode characters.', input => input.replace(/[ \t\r\n\u00a0\u200b\u200c\u200d\u202f\u2060\ufeff]/gu, char => ({
    ' ': '·', '\t': '⇥', '\r': '␍', '\n': '↵\n', '\u00a0': '⍽',
  })[char] ?? '[' + 'U+' + char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0') + ']')),
  { ...tool('lorem-ipsum', 'Lorem Ipsum', 'Generate placeholder words, sentences or paragraphs.', (_, v) => {
    const count = integer(v.count, 1, 2000);
    if (v.unit === 'Words') {
      const source = lorem.join(' ').split(' ');
      return Array.from({ length: count }, (_, i) => source[i % source.length]).join(' ');
    }
    if (v.unit === 'Sentences') return Array.from({ length: count }, (_, i) => lorem[i % lorem.length]).join(' ');
    if (count > 300) throw new Error('Generate at most 300 paragraphs at once.');
    return Array.from({ length: count }, () => lorem.join(' ')).join('\n\n');
  }, [choice('unit', 'Units', ['Paragraphs', 'Sentences', 'Words']), number('count', 'Quantity', 3, 1, 2000)]), input: 'none', accept: [] },
  ...[['text-diff', 'Text Diff'], ['markdown-diff', 'Markdown Diff']].map(([id, title]) => tool(id, title, 'Compare two versions and export a unified patch.', lineDiff, diffOptions)),
  tool('find-replace', 'Find & Replace', 'Replace literal text or regular expression matches.', (input, v) => {
    if (!v.find) throw new Error('Enter something to find.');
    const flags = (enabled(v.all) ? 'g' : '') + (enabled(v.sensitive) ? '' : 'i') + (enabled(v.multiline) ? 'm' : '') + 'u';
    const expression = enabled(v.regex) ? v.find : escapeRegex(v.find);
    const pattern = enabled(v.whole) ? '(?<![\\p{L}\\p{N}\\p{M}_])(?:' + expression + ')(?![\\p{L}\\p{N}\\p{M}_])' : expression;
    return enabled(v.regex) ? regexRun(input, { pattern, flags, replacement: v.replace }, 'replace') : input.replace(new RegExp(pattern, flags), () => v.replace);
  }, [field('find', 'Find'), field('replace', 'Replace with'), check('regex', 'Regular expression'), check('all', 'Replace every match', true), check('multiline', 'Multiline anchors'), check('whole', 'Whole words'), sensitive]),
  lines('line-numbers', 'Line Numbers', 'Add or remove numeric prefixes on each line.', (data, v) => {
    if (v.operation === 'Remove') return data.map(stripLineNumbers);
    const start = integer(v.start, 0, 10000000);
    const nonempty = enabled(v.skip);
    const recorded = nonempty ? data.filter(line => line.trim()).length : data.length;
    const pad = enabled(v.align) ? String(start + recorded - 1).length : 1;
    let index = start;
    return data.map(line => nonempty && !line.trim() ? line : String(index++).padStart(pad, ' ') + v.separator + line);
  }, [choice('operation', 'Operation', ['Add', 'Remove']), number('start', 'Starting number', 1, 0, 10000000), field('separator', 'Separator', '. '), check('align', 'Align numbers'), check('skip', 'Skip empty lines')]),
  tool('duplicate-word-finder', 'Duplicate Word Finder', 'List repeatedly used words and consecutive repeats.', (input, v) => {
    const counts = new Map(), consecutive = [];
    const all = regexWords(input.toLocaleLowerCase());
    const minimum = integer(v.length, 1, 100);
    all.forEach((word, i) => {
      if (all[i - 1] === word) consecutive.push({ word, wordNumber: i + 1 });
      if (word.length >= minimum && (!enabled(v.ignoreCommon) || !stopWords.has(word))) counts.set(word, (counts.get(word) ?? 0) + 1);
    });
    return present({ repeated: [...counts].filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]).map(([word, count]) => ({ word, count })), consecutive });
  }, [check('ignoreCommon', 'Ignore common English words'), number('length', 'Minimum word length', 1, 1, 100)]),
  tool('repeated-phrase-finder', 'Repeated Phrase Finder', 'Find repeated phrases with configurable length.', (input, v) => {
    const all = regexWords(input.toLocaleLowerCase());
    const width = integer(v.words, 2, 12);
    const counts = new Map();
    for (let i = 0; i + width <= all.length; i++) {
      const match = all.slice(i, i + width).join(' ');
      counts.set(match, (counts.get(match) ?? 0) + 1);
    }
    return present([...counts].filter(([, count]) => count > 1).sort((a, b) => b[1] - a[1]).map(([phrase, count]) => ({ phrase, count })));
  }, [number('words', 'Words per phrase', 3, 2, 12)]),
  tool('fancy-text-generator', 'Fancy Text Generator', 'Generate styled Unicode text for common fonts and decorations.', (input, v) => v.style === 'All styles'
    ? styles.map(style => style + '\n' + styled(input, style)).join('\n\n')
    : styled(input, v.style), [choice('style', 'Style', ['All styles', ...styles])]),
  ...[
    ['bold-text-generator', 'Bold Text Generator', 'Bold'], ['italic-text-generator', 'Italic Text Generator', 'Italic'],
    ['cursive-text-generator', 'Cursive Text Generator', 'Cursive'], ['strikethrough-text', 'Strikethrough Text', 'Strikethrough'],
    ['upside-down-text', 'Upside Down Text', 'Upside down'], ['small-caps-text', 'Small Caps Text', 'Small caps'],
  ].map(([id, title, style]) => tool(id, title, 'Copy and paste Unicode-styled text.', input => styled(input, style))),
  tool('bubble-text', 'Bubble Text', 'Convert letters to Unicode circles or squares.', (input, v) => styled(input, v.style), [choice('style', 'Style', ['Bubble', 'Filled circles', 'Square', 'Black square', 'Parenthesized'])]),
  tool('fancy-to-plain-text', 'Fancy Text to Plain Text', 'Normalize compatibility glyphs and remove supported decorations.', reverseStyles),
];


