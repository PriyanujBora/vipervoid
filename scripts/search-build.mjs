import fs from 'node:fs';
import path from 'node:path';
import { recipes } from '../src/samples.js';
import {
  routePath,
  canonicalPath,
  readRoute,
  pageInfo,
  breadcrumbs,
  structuredData,
  aliases as toolAliases
} from '../src/search-pages.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const safeJson = obj => JSON.stringify(obj).replace(/</g, '\\u003c');
const tag = (k, v, p) => `<meta ${p ? 'property' : 'name'}="${esc(k)}" content="${esc(v)}">`;

const rootDir = path.resolve(import.meta.dirname, '..');
let cachedIndex = null;

function readCatalogIndex() {
  const indexPath = path.join(rootDir, 'src', 'generated', 'tool-index.json');
  if (!fs.existsSync(indexPath)) {
    throw new Error('Missing src/generated/tool-index.json. Run "npm run catalog:build" first.');
  }
  if (!cachedIndex) {
    cachedIndex = JSON.parse(fs.readFileSync(indexPath, 'utf8'));
  }
  return cachedIndex;
}

function buildNamedMap() {
  const idx = readCatalogIndex();
  const named = new Map(idx.tools.map(t => [t.id, t]));
  const categories = [...new Set(idx.tools.flatMap(t => t.categories || [t.category]))].sort((a, b) => a.localeCompare(b));
  return { tools: idx.tools, named, categories };
}

export function siteOrigin(input = process.env) {
  const source = typeof input === 'string'
    ? input
    : (input?.SITE_URL || input?.PUBLIC_ORIGIN || input?.SITE_ORIGIN || '');
  const raw = String(source || '').trim().replace(/\/+$/, '');
  return /^https?:\/\//i.test(raw) ? raw : '';
}

function fullUrl(origin, pathname) {
  return origin ? `${origin}${pathname}` : '';
}

function head(state, named, origin) {
  const info = pageInfo(state, named);
  const pathUrl = canonicalPath(state);
  const canonical = info.index ? fullUrl(origin, pathUrl) : '';
  const img = fullUrl(origin, '/icon-512.png');
  const baseSchema = structuredData(state, named, origin);
  let schema = baseSchema;
  if (state.view === 'tool' && !state.recipe) {
    const tool = named.get(state.id);
    if (tool) {
      const appSchema = {
        '@type': 'SoftwareApplication',
        name: `${tool.title} — vipervoid`,
        applicationCategory: 'UtilitiesApplication',
        operatingSystem: 'Any (Web Browser, Node.js CLI, MCP)',
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
        description: tool.description,
        ...(canonical ? { url: canonical } : {})
      };
      if (baseSchema && baseSchema['@type']) {
        const { ['@context']: _ctx, ...rest } = baseSchema;
        schema = {
          '@context': 'https://schema.org',
          '@graph': [rest, appSchema]
        };
      } else {
        schema = { '@context': 'https://schema.org', ...appSchema };
      }
    }
  }

  return [
    `<title>${esc(info.title)}</title>`,
    tag('description', info.description),
    (!origin || !info.index) ? tag('robots', 'noindex,nofollow') : tag('robots', 'index,follow,max-snippet:-1,max-image-preview:large'),
    ...(canonical ? [`<link rel="canonical" href="${esc(canonical)}">`] : []),
    tag('og:type', 'website', true),
    tag('og:site_name', 'vipervoid', true),
    tag('og:title', info.title, true),
    tag('og:description', info.description, true),
    ...(canonical ? [tag('og:url', canonical, true)] : []),
    ...(img ? [tag('og:image', img, true), tag('og:image:width', '512', true), tag('og:image:height', '512', true), tag('og:image:alt', 'vipervoid local utility workbench', true)] : []),
    tag('twitter:card', img ? 'summary_large_image' : 'summary'),
    tag('twitter:title', info.title),
    tag('twitter:description', info.description),
    ...(img ? [tag('twitter:image', img)] : []),
    ...(schema ? [`<script id="search-schema" type="application/ld+json">${safeJson(schema)}</script>`] : [])
  ].join('');
}

function renderList(items) {
  return `<ul>${items.map(([href, label, note]) => `<li><a href="${esc(href)}">${esc(label)}</a>${note ? ` — ${esc(note)}` : ''}</li>`).join('')}</ul>`;
}

function staticToolDetails(t) {
  const parts = [];
  const acceptStr = t.accept?.length ? t.accept.join(', ') : t.inputMode === 'none' ? 'Options only' : 'Plain text or clipboard';
  parts.push(`<section class="seo-answer"><h2>Quick Reference</h2><p>${esc(t.description)}</p><ul>`);
  parts.push(`<li><strong>Input:</strong> ${esc(acceptStr)}</li>`);
  parts.push(`<li><strong>Runtime:</strong> ${t.runtime === 'browser' ? 'On-device Browser UI' : 'On-device Browser UI, Node CLI (vipervoid), and MCP'}</li>`);
  if (t.fields?.length) {
    const opts = t.fields.map(f => `${f.label}${f.value !== undefined ? ` (default: ${f.value})` : ''}`).join('; ');
    parts.push(`<li><strong>Options:</strong> ${esc(opts)}</li>`);
  }
  if (t.example?.input) {
    parts.push(`<li><strong>Example:</strong> <code>${esc(t.example.input)}</code> -> <code>${esc(t.example.output)}</code></li>`);
  }
  if (t.runtime !== 'browser' && t.cliExample) {
    parts.push(`<li><strong>CLI:</strong> <code>${esc(t.cliExample)}</code></li>`);
  }
  parts.push('</ul></section>');
  return parts.join('');
}

function body(state, tools, named, categories) {
  const info = pageInfo(state, named);
  const crumbs = breadcrumbs(state, named);
  const parts = ['<main class="seo-shell" data-search-entry hidden>'];
  if (crumbs.length > 1) {
    parts.push(`<nav aria-label="Breadcrumb">${crumbs.map(([label, href], i) => (i ? ' / ' : '') + (href ? `<a href="${esc(href)}">${esc(label)}</a>` : esc(label))).join('')}</nav>`);
  }
  parts.push(`<h1>${esc(info.heading)}</h1>`);
  parts.push(`<p>${esc(info.description)}</p>`);

  if (state.view === 'home') {
    parts.push('<h2>Browse categories</h2>', renderList(categories.map(c => [routePath('tools', c), `${c[0].toUpperCase()}${c.slice(1)} tools`])));
    parts.push('<h2>Workflows</h2>', renderList(Object.entries(recipes).map(([id, r]) => [routePath('recipe', id), r.title, r.description])));
    parts.push('<h2>Agent Integration</h2>', '<p>Connect AI agents via <code>npx vipervoid mcp</code>, run tools locally with <code>vipervoid run &lt;tool-id&gt;</code>, or inspect <a href="/agents/">/agents/</a> and <a href="/llms.txt">/llms.txt</a>.</p>');
  } else if (state.view === 'tools') {
    if (!state.category) {
      parts.push('<h2>Categories</h2>', renderList(categories.map(c => [routePath('tools', c), c])));
    }
    const list = tools.filter(t => !state.category || (t.categories || [t.category]).includes(state.category));
    parts.push(renderList(list.map(t => [routePath('tool', t.id), t.title, t.shortDescription || t.description])));
  } else if (state.recipe) {
    const r = recipes[state.recipe];
    if (r) {
      parts.push(renderList(r.steps.map(id => {
        const t = named.get(id);
        return [routePath('tool', id), t?.title || id, t?.shortDescription || ''];
      })));
      const firstTool = named.get(state.id);
      if (firstTool) parts.push(`<script id="vipervoid-bootstrap" type="application/json">${safeJson(firstTool)}</script>`);
    }
  } else if (state.view === 'tool') {
    const t = named.get(state.id);
    if (t) {
      parts.push(staticToolDetails(t));
      const sameCategory = tools.filter(x => x.id !== t.id && x.category === t.category).slice(0, 6);
      if (sameCategory.length) {
        parts.push(`<h2>Related ${esc(t.category)} tools</h2>`, renderList(sameCategory.map(r => [routePath('tool', r.id), r.title, r.shortDescription])));
      }
      parts.push(`<script id="vipervoid-bootstrap" type="application/json">${safeJson(t)}</script>`);
    }
  } else if (state.view === 'agents') {
    parts.push(
      '<h2>Progressive MCP Server (4 Tools)</h2>',
      '<p>Configure Claude Desktop, Cursor, OpenCode, or Gemini CLI to invoke <code>vipervoid mcp</code> over stdio with <code>find_tools</code>, <code>describe_tools</code>, <code>run_tool</code>, and <code>run_pipeline</code>.</p>',
      '<p>Discovery manifest: <a href="/.well-known/agent-skills/index.json">/.well-known/agent-skills/index.json</a> · <a href="/llms.txt">/llms.txt</a></p>'
    );
  }
  parts.push('</main>');
  return parts.join('');
}

function buildRobotsTxt(origin) {
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /settings/',
    'Disallow: /recent/',
    'Disallow: /favorites/',
    '',
    'User-agent: Googlebot',
    'Allow: /',
    '',
    'User-agent: OAI-SearchBot',
    'Allow: /',
    '',
    'User-agent: ChatGPT-User',
    'Allow: /',
    '',
    'User-agent: Claude-SearchBot',
    'Allow: /',
    '',
    'User-agent: Claude-User',
    'Allow: /',
    '',
    'User-agent: PerplexityBot',
    'Allow: /',
    '',
    'User-agent: Applebot',
    'Allow: /',
    '',
    ...(origin ? [`Sitemap: ${origin}/sitemap.xml`] : []),
    ''
  ].join('\n');
}

function redirectPage(targetPath, origin) {
  const canonical = fullUrl(origin, targetPath);
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex,follow"><meta http-equiv="refresh" content="0;url=${esc(targetPath)}"><title>Redirecting — vipervoid</title>${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}</head><body><p>Moved to <a href="${esc(targetPath)}">${esc(targetPath)}</a>.</p><script>location.replace(${safeJson(targetPath)});</script></body></html>`;
}

function renderHtml(template, state, tools, named, categories, origin) {
  return template
    .replace(/<title>[\s\S]*?<\/title>/i, () => head(state, named, origin))
    .replace('<div id="app"></div>', () => `<div id="app">${body(state, tools, named, categories)}</div>`);
}

function writeOut(dir, pathname, html) {
  const clean = pathname.replace(/^\/+/, '');
  const target = clean ? path.join(dir, clean, 'index.html') : path.join(dir, 'index.html');
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, html);
}

function httpRoutes(req, res, next, templateFn) {
  const accept = req.headers.accept || '';
  if (!['GET', 'HEAD'].includes(req.method) || (accept && !accept.includes('text/html') && !accept.includes('*/*'))) return next();
  const url = new URL(req.url, 'http://local');
  if (
    url.pathname.startsWith('/@') ||
    url.pathname.startsWith('/src/') ||
    url.pathname.startsWith('/node_modules/') ||
    url.pathname.startsWith('/integrations/') ||
    url.pathname.startsWith('/api') ||
    url.pathname.startsWith('/assets/') ||
    url.pathname.startsWith('/fonts/') ||
    url.pathname.startsWith('/licenses/') ||
    url.pathname.startsWith('/.well-known/')
  ) {
    return next();
  }
  const bareToolMatch = url.pathname.match(/^\/tools\/([^/]+)\/?$/);
  if (bareToolMatch && toolAliases[bareToolMatch[1]]) {
    const dest = routePath('tool', toolAliases[bareToolMatch[1]]) + url.search;
    res.writeHead(308, { Location: dest });
    res.end();
    return;
  }
  const { tools, named, categories } = buildNamedMap();
  const state = readRoute(url, named);
  if (state.view === 'not-found') {
    if (url.pathname.includes('.') && !url.pathname.endsWith('.missing') && !url.pathname.endsWith('.html')) return next();
    res.statusCode = 404;
    templateFn().then(tpl => {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(renderHtml(tpl, state, tools, named, categories, ''));
    }).catch(next);
    return;
  }
  const canonical = canonicalPath(state);
  if (url.pathname !== canonical && !url.pathname.startsWith('/integrations/')) {
    const redirUrl = new URL(canonical, 'http://local');
    for (const [k, v] of url.searchParams) {
      if (!['tool', 'view', 'category', 'recipe'].includes(k)) redirUrl.searchParams.set(k, v);
    }
    res.writeHead(308, { Location: redirUrl.pathname + redirUrl.search });
    res.end();
    return;
  }
  if (state.view === 'tool' && state.id) {
    templateFn().then(tpl => {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.end(renderHtml(tpl, state, tools, named, categories, ''));
    }).catch(next);
    return;
  }
  next();
}

export function searchPages(origin) {
  let config;
  return {
    name: 'vipervoid-search-pages',
    configureServer(server) {
      server.middlewares.use((req, res, next) =>
        httpRoutes(req, res, next, () => server.transformIndexHtml(req.url, fs.readFileSync(path.join(server.config.root, 'index.html'), 'utf8')))
      );
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) =>
        httpRoutes(req, res, next, async () => fs.readFileSync(path.join(server.config.outDir || 'dist', 'index.html'), 'utf8'))
      );
    },
    configResolved(c) { config = c; },
    closeBundle() {
      const outDir = path.resolve(config.root, config.build.outDir);
      const indexFile = path.join(outDir, 'index.html');
      if (!fs.existsSync(indexFile)) return;
      const tpl = fs.readFileSync(indexFile, 'utf8');
      const { tools, named, categories } = buildNamedMap();

      const states = [
        { view: 'home' },
        { view: 'tools' },
        ...categories.map(c => ({ view: 'tools', category: c })),
        ...tools.map(t => ({ view: 'tool', id: t.id })),
        ...Object.entries(recipes).map(([id, r]) => ({ view: 'tool', id: r.steps[0], recipe: id, step: 0 })),
        ...['settings', 'recent', 'favorites', 'agents'].map(v => ({ view: v }))
      ];

      const sitemapUrls = [];
      for (const s of states) {
        const pathname = canonicalPath(s);
        writeOut(outDir, pathname, renderHtml(tpl, s, tools, named, categories, origin));
        const info = pageInfo(s, named);
        if (info.index && origin) {
          sitemapUrls.push(`${origin}${pathname}`);
        }
      }

      // Emit redirect pages for the 4 deduplicated legacy alias routes
      for (const [aliasId, canonicalId] of Object.entries(toolAliases)) {
        writeOut(outDir, routePath('tool', aliasId), redirectPage(routePath('tool', canonicalId), origin));
      }

      fs.writeFileSync(path.join(outDir, '404.html'), renderHtml(tpl, { view: 'not-found' }, tools, named, categories, origin));
      fs.writeFileSync(path.join(outDir, 'robots.txt'), buildRobotsTxt(origin));
      if (origin) {
        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemapUrls.map(u => `  <url><loc>${esc(u)}</loc></url>`).join('\n')}\n</urlset>\n`;
        fs.writeFileSync(path.join(outDir, 'sitemap.xml'), xml);
      } else if (fs.existsSync(path.join(outDir, 'sitemap.xml'))) {
        fs.unlinkSync(path.join(outDir, 'sitemap.xml'));
      }
    }
  };
}
