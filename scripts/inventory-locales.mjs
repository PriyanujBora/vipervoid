import { mkdir, readFile, writeFile } from 'node:fs/promises';

const catalog = JSON.parse(await readFile('docs/catalog.json', 'utf8'));
const toolIds = new Set(catalog.map(tool => tool.id));
const origin = 'https://jellykit.site';
const locales = ['es', 'fr', 'de', 'ja', 'zh', 'hi', 'ar'];
const categories = [...new Set(catalog.flatMap(tool => tool.categories))];
const pages = locales.flatMap(locale => categories.map(category => ({ locale, category })));
const titles = Object.fromEntries(locales.map(locale => [locale, {}]));
const failed = [];
const cache = '.audit/locales';

await mkdir(cache, { recursive: true });

function decode(text) {
  const names = { amp: '&', quot: '"', apos: "'", lt: '<', gt: '>', nbsp: ' ', ndash: '–', mdash: '—', rsquo: '’' };
  return text.replace(/<[^>]+>/g, '').replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (entity, name) => {
    if (name.startsWith('#')) {
      const point = name[1].toLowerCase() === 'x' ? Number.parseInt(name.slice(2), 16) : Number.parseInt(name.slice(1), 10);
      return point >= 32 && point <= 0x10ffff ? String.fromCodePoint(point) : '';
    }
    return names[name] ?? entity;
  }).replace(/\s+/g, ' ').trim();
}

async function load({ locale, category }) {
  const filename = `${cache}/${locale}-${category}.html`;
  try {
    return await readFile(filename, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  const url = `${origin}/${locale}/${category}/`;
  const result = await fetch(url, { method: 'GET', signal: AbortSignal.timeout(22000) });
  if (!result.ok) throw new Error(`${result.status} ${url}`);
  const html = await result.text();
  if (!html.includes('</html>')) throw new Error(`Incomplete response from ${url}`);
  await writeFile(filename, html);
  return html;
}

async function readPages() {
  for (let page; (page = pages.shift());) {
    let html;
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        html = await load(page);
        break;
      } catch (error) {
        if (attempt === 2) failed.push(`${page.locale}/${page.category}: ${error.message}`);
        else await new Promise(resolve => setTimeout(resolve, (attempt + 1) * 600));
      }
    }
    if (!html) continue;
    for (const [, attrs, content] of html.matchAll(/<a\b([^>]*)>([\s\S]*?)<\/a>/g)) {
      const path = attrs.match(/\bhref="([^"?#]+)"/)?.[1];
      const id = path?.match(new RegExp(`^/(?:${page.locale}/)?tools/([a-z0-9-]+)/$`))?.[1];
      const heading = content.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1];
      if (!toolIds.has(id) || !heading) continue;
      const title = decode(heading);
      if (title && title.length <= 105) titles[page.locale][id] = title;
    }
    await new Promise(resolve => setTimeout(resolve, 200));
  }
}

await Promise.all(Array.from({ length: 3 }, readPages));
const ordered = Object.fromEntries(locales.map(locale => [locale, Object.fromEntries(catalog.flatMap(({ id }) => titles[locale][id] ? [[id, titles[locale][id]]] : []))]));
for (const [locale, labels] of Object.entries(ordered)) console.log(`${locale}: ${Object.keys(labels).length}/${catalog.length} public titles`);
if (failed.length) console.error(failed.join('\n'));
await writeFile('docs/catalog-translations.json', `${JSON.stringify(ordered, null, 2)}\n`);
process.exitCode = Number(failed.length > 0);
