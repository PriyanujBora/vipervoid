import './styles.css';
import './integrated-editors.css';
import './everyday/editors.css';
import { readRoute, routePath, canonicalPath, pageInfo, usageNote } from './search-pages.js';
import { updateSearchHead } from './search-head.js';
import { categoryText, fieldText, languages, loadToolTitles, navigationText, toolTitle } from './locale.js';
import { recipes, samples } from './samples.js';

const paths = {
  home: '<path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
  search: '<circle cx="11" cy="11" r="6"/><path d="m16 16 4 4"/>',
  star: '<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  settings: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  pdf: '<path d="M7 3h7l4 4v14H6V4a1 1 0 0 1 1-1ZM14 3v5h4M9 12h6M9 16h6"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="8" cy="9" r="1.5"/><path d="m3 17 5-4 4 3 4-6 5 5"/>',
  media: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m10 9 5 3-5 3z"/>',
  audio: '<path d="M3 12h2m3-4v8m4-12v16m4-12v8m3-4h2"/>',
  text: '<path d="M5 5h14M12 5v14m-4 0h8"/>',
  data: '<path d="m8 6-6 6 6 6m8-12 6 6-6 6m-3-15-2 18"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v12h14V8m-9 4h4"/>',
  utility: '<path d="M13 2 4 14h7l-1 8 10-12h-7z"/>',
  shield: '<path d="m12 3 7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6z"/><path d="m9 12 2 2 4-4"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4M4 16v4h16v-4"/>',
  paste: '<rect x="8" y="3" width="8" height="4" rx="1"/><path d="M8 5H5v16h14V5h-3M8 12h8m-8 4h8"/>',
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  back: '<path d="M20 12H5m6-6-6 6 6 6"/>',
  up: '<path d="M12 19V5m-6 6 6-6 6 6"/>',
  down: '<path d="M12 5v14m-6-6 6 6 6-6"/>',
  upRight: '<path d="M6 18 18 6M8 6h10v10"/>',
  x: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  download: '<path d="M12 4v12m-4-4 4 4 4-4M4 16v4h16v-4"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 4a1 1 0 0 0-1-1H5a2 2 0 0 0-2 2v10a1 1 0 0 0 1 1"/>',
  link: '<path d="m9 15 6-6m-8 8-1 1a3.5 3.5 0 0 1-5-5l5-5a3.5 3.5 0 0 1 5 0m2 8a3.5 3.5 0 0 0 5 0l5-5a3.5 3.5 0 0 0-5-5l-1 1" transform="translate(1 1) scale(.9)"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M3 12h18m-11 0v2h4v-2"/>',
  design: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  social: '<path d="M20 11a7 7 0 0 1-7 7H9l-5 3 1-5a7 7 0 0 1 5-12h3a7 7 0 0 1 7 7Z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
  terminal: '<polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  sliders: '<line x1="4" y1="21" x2="4" y2="14"/><line x1="4" y1="10" x2="4" y2="3"/><line x1="12" y1="21" x2="12" y2="12"/><line x1="12" y1="8" x2="12" y2="3"/><line x1="20" y1="21" x2="20" y2="12"/><line x1="20" y1="8" x2="20" y2="3"/><line x1="1" y1="14" x2="7" y2="14"/><line x1="9" y1="8" x2="15" y2="8"/><line x1="17" y1="16" x2="23" y2="16"/>',
  collapse: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8"/><path d="M11.5 3a14 14 0 0 0 0 18M12.5 3a14 14 0 0 1 0 18"/>',
  offline: '<path d="M4 4l16 16M2 9a13 13 0 0 1 4-2m4-1c5-.6 9 1 12 3M5 13a10 10 0 0 1 4-2m5 0a10 10 0 0 1 5 2m-12 4a7 7 0 0 1 7-1m-2 4h.01"/>',
};
const icon = (name, size = 18) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] ?? paths.utility}</svg>`;
const escape = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch]);
let tools = [];
let catalogLoaded = false;
let catalogPromise;
const named = new Map();
const liveTools = new Map();
const categories = ['Business', 'Data', 'Design', 'Developer', 'Files', 'Images', 'Media', 'PDF', 'Security', 'Social', 'Text', 'Utilities'];
const canonicalCategory = c => categories.find(name => name.toLowerCase() === String(c ?? '').trim().toLowerCase()) || String(c ?? '').trim();
const memberships = tool => [...new Set([tool?.category, ...(tool?.categories ?? [])].filter(Boolean).map(canonicalCategory))];
const nav = [
  ['home', 'workspace', 'home'], ['tools', 'allTools', 'grid'],
  ['favorites', 'favorites', 'star'], ['recent', 'recent', 'clock'],
];
const categoryIcon = category => {
  if (/pdf|document/i.test(category)) return 'pdf';
  if (/imag/i.test(category)) return 'image';
  if (/audio/i.test(category)) return 'audio';
  if (/video|media/i.test(category)) return 'media';
  if (/archive|zip|^files$/i.test(category)) return 'archive';
  if (/data|dev|code/i.test(category)) return 'data';
  if (/text/i.test(category)) return 'text';
  if (/design/i.test(category)) return 'design';
  if (/business/i.test(category)) return 'briefcase';
  if (/social/i.test(category)) return 'social';
  if (/security/i.test(category)) return 'shield';
  return 'utility';
};

function preferences() {
  try {
    const legacyRaw = !localStorage.getItem('vipervoid.preferences') ? (localStorage.getItem('vise.preferences') || localStorage.getItem('jellykit.preferences')) : null;
    if (legacyRaw) localStorage.setItem('vipervoid.preferences', legacyRaw);
    localStorage.removeItem('vise.preferences');
    localStorage.removeItem('jellykit.preferences');
    const saved = JSON.parse(localStorage.getItem('vipervoid.preferences')) ?? {};
    return {
      theme: ['system', 'light', 'dark'].includes(saved.theme) ? saved.theme : 'dark',
      favorites: Array.isArray(saved.favorites) ? saved.favorites.filter(id => typeof id === 'string') : [],
      recent: Array.isArray(saved.recent) ? saved.recent.filter(id => typeof id === 'string') : [],
      remember: saved.remember !== false,
      locale: Object.hasOwn(languages, saved.locale) ? saved.locale : 'en',
      fileRetention: ['off', 'metadata', 'copies'].includes(saved.fileRetention) ? saved.fileRetention : 'off',
      collapsed: saved.collapsed === true,
    };
  } catch {
    return { theme: 'dark', favorites: [], recent: [], remember: true, locale: 'en', fileRetention: 'off', collapsed: false };
  }
}

const prefs = preferences();
const t = key => navigationText(prefs.locale, key);
const categoryLabel = category => categoryText(prefs.locale, category);
const displayTitle = tool => toolTitle(prefs.locale, tool);
const desktop = window.matchMedia('(min-width: 840px)');
const app = document.querySelector('#app');
const picker = document.createElement('input');
picker.type = 'file';
picker.multiple = true;
picker.hidden = true;
app.after(picker);
const section = document.createElement('div');
section.className = 'toast';
section.setAttribute('role', 'status');
section.hidden = true;
app.after(section);
const supportFab = document.createElement('a');
supportFab.className = 'support-fab';
supportFab.href = 'https://buymeacoffee.com/priyanujbora';
supportFab.target = '_blank';
supportFab.rel = 'noopener noreferrer';
supportFab.setAttribute('aria-label', 'buy me a coffee');
supportFab.innerHTML = '<span class="support-fab-icon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M17 8h1a4 4 0 0 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4Z"/><line x1="6" y1="2" x2="6" y2="4"/><line x1="10" y1="2" x2="10" y2="4"/><line x1="14" y1="2" x2="14" y2="4"/></svg></span><span class="support-fab-label">buy me a coffee :)</span>';
section.after(supportFab);
setTimeout(() => {
  supportFab.classList.add('is-collapsed');
  document.documentElement.classList.add('mobile-brand-collapsed');
}, 3200);
let toastTimeout;
let state = { view: 'home', category: '', id: '' };
let appReady = Promise.resolve();
let files = [];
let input = '';
let output;
let outputUrl;
let previewUrl;
let error = '';
let working = false;
let dragDepth = 0;
let query = '';
let sortOrder = 'default';
let inputFilter = 'all';
let letterFilter = '';
let values = {};
let inlinePaste = false;
let intake = 'files';
let menuOpen = false;
let generation = 0;
let cleanupEditor;
let disposeHero;
let savedFiles = [];
let storageMessage = '';
let pickSavedId;
let storageWrites = Promise.resolve();
let pendingRetention;
let localeGeneration = 0;
let loaderMod;
let offlineMod;
let retentionMod;
let extraPagesMod;
let toolIconsMod;
let spotlightMod;
let fileQueueMod;
let resultEnhanceMod;

const fileExtAliases = [['jpg', 'jpeg'], ['tif', 'tiff'], ['heif', 'heic']];
function acceptsFile(entry, accepts = []) {
  return accepts.some(rule => {
    const value = rule.toLowerCase();
    if (value === '*' || value === '*/*') return true;
    if (value.startsWith('.')) {
      const ext = value.slice(1);
      return entry.extension === ext || fileExtAliases.some(group => group.includes(ext) && group.includes(entry.extension));
    }
    if (value.endsWith('/*')) return entry.mime.startsWith(value.slice(0, -1));
    return entry.mime === value;
  });
}

function detectText(text) {
  const trimmed = text.slice(0, 8192).trim();
  try {
    if (/^[{[]/.test(trimmed) && JSON.parse(trimmed)) return 'json';
  } catch {
    if (/^[{[]/.test(trimmed)) return 'json';
  }
  if (/^https?:\/\/\S+$/i.test(trimmed)) return 'url';
  const rows = trimmed.split(/\r?\n/).filter(Boolean).slice(0, 5);
  if (rows.length > 1) {
    const count = line => line.replace(/"(?:[^"]|"")*"/g, '').split(',').length;
    const columns = count(rows[0]);
    if (columns > 1 && rows.every(row => count(row) === columns)) return 'csv';
  }
  if (/^\s*<\?xml/i.test(trimmed)) return 'xml';
  return 'text';
}

function getBootstrappedTool(id) {
  if (typeof document === 'undefined') return null;
  const el = document.getElementById('vipervoid-bootstrap');
  if (!el) return null;
  try {
    const parsed = JSON.parse(el.textContent || 'null');
    if (parsed && parsed.id === id) return parsed;
  } catch {}
  return null;
}

const loadToolLoader = () => (loaderMod ? Promise.resolve(loaderMod) : import('./tool-loader.js').then(m => (loaderMod = m)));
const loadOffline = () => (offlineMod ? Promise.resolve(offlineMod) : import('./offline.js').then(m => (offlineMod = m)));
const loadRetention = () => (retentionMod ? Promise.resolve(retentionMod) : import('./retention.js').then(m => (retentionMod = m)));
const loadExtraPages = () => (extraPagesMod ? Promise.resolve(extraPagesMod) : import('./extra-pages.js').then(m => (extraPagesMod = m)));
const loadToolIcons = () => (toolIconsMod ? Promise.resolve(toolIconsMod) : import('./tool-icons.js').then(m => (toolIconsMod = m)));
const loadSpotlight = () => (spotlightMod ? Promise.resolve(spotlightMod) : import('./spotlight.js').then(m => (spotlightMod = m)));

async function openSpotlightModal() {
  await ensureCatalog();
  const mod = await loadSpotlight();
  mod.openSpotlight({
    app,
    tools,
    prefs,
    displayTitle,
    categoryLabel,
    canonicalCategory,
    memberships,
    routePath,
    icon,
    escape,
    toolIconSpec: toolIconsMod?.toolIconSpec,
    go,
  });
}

function seedBootstrapped(pathname) {
  const match = pathname.match(/^\/tools\/([^/]+)\/?$/);
  if (!match) return null;
  const meta = getBootstrappedTool(match[1]);
  if (!meta) return null;
  if (!named.has(meta.id)) named.set(meta.id, meta);
  if (!catalogLoaded && !tools.length) tools = [meta];
  return meta;
}

async function ensureCatalog() {
  if (catalogLoaded) return;
  if (!catalogPromise) {
    catalogPromise = Promise.all([
      loadToolLoader().then(m => m.loadCatalog()),
      loadToolIcons().catch(() => null),
    ]).then(([cat]) => {
      tools = cat.tools;
      for (const meta of cat.tools) {
        const existing = liveTools.get(meta.id) || named.get(meta.id);
        named.set(meta.id, existing ? { ...meta, ...existing } : meta);
      }
      prefs.favorites = [...new Set(prefs.favorites.map(id => cat.aliases[id] || id).filter(id => named.has(id)))];
      prefs.recent = [...new Set(prefs.recent.map(id => cat.aliases[id] || id).filter(id => named.has(id)))];
      catalogLoaded = true;
      import('./webmcp.js').then(w => w.initWebMcp({ loadCatalog: loaderMod.loadCatalog, loadTool: loaderMod.loadTool })).catch(() => {});
    });
  }
  await catalogPromise;
}

async function ensureLiveTool(id) {
  if (liveTools.has(id)) return liveTools.get(id);
  const meta = named.get(id) || seedBootstrapped(location.pathname);
  const { loadTool } = await loadToolLoader();
  const loaded = await loadTool(meta || id);
  if (loaded) {
    liveTools.set(loaded.id, loaded);
    named.set(loaded.id, loaded);
  }
  return loaded;
}

async function sanitizeHtml(html) {
  const { default: DOMPurify } = await import('dompurify');
  return DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ['iframe', 'style', 'form'],
    FORBID_ATTR: ['href', 'srcset', 'action', 'formaction', 'target']
  });
}

function applyPreferences() {
  document.documentElement.dataset.theme = prefs.theme;
  document.documentElement.lang = prefs.locale;
  document.documentElement.dir = prefs.locale === 'ar' ? 'rtl' : 'ltr';
  document.documentElement.classList.toggle('sidebar-collapsed', prefs.collapsed);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', effectiveTheme() === 'dark' ? '#090c0a' : '#fafafa');
}

async function changeLocale(locale) {
  const revision = ++localeGeneration;
  try {
    await loadToolTitles(locale);
  } catch {
    toast('Translated tool titles are temporarily unavailable.');
  }
  if (revision !== localeGeneration) return;
  prefs.locale = locale;
  save();
  if (settingsDialog()) refreshSettings();
  else render({ keepEditor: state.view === 'tool' });
}

function save() {
  try {
    localStorage.setItem('vipervoid.preferences', JSON.stringify(prefs));
  } catch {
    // Browser storage can be disabled. Preferences work for this session.
  }
  applyPreferences();
}

async function refreshFileHistory(renderAfter = false) {
  try {
    await storageWrites;
    if (prefs.fileRetention === 'off') {
      savedFiles = [];
    } else {
      const { recentFiles } = await loadRetention();
      savedFiles = await recentFiles();
    }
    storageMessage = '';
  } catch {
    storageMessage = 'File history storage is unavailable in this browser.';
  }
  if (renderAfter && (state.view === 'recent' || state.view === 'settings' || settingsDialog())) refreshSettings();
}

function writeFileHistory(write) {
  const operation = storageWrites.then(write);
  storageWrites = operation.catch(() => {});
  return operation;
}

async function changeFileRetention(next) {
  const previous = prefs.fileRetention;
  if (next === previous || pendingRetention) return;
  pendingRetention = next;
  app.querySelector('#file-retention').disabled = true;
  try {
    if (next === 'off') {
      const { clearFiles } = await loadRetention();
      await writeFileHistory(clearFiles);
    } else if (next === 'metadata' && previous === 'copies') {
      const { discardCopies } = await loadRetention();
      await writeFileHistory(discardCopies);
    }
    prefs.fileRetention = next;
    save();
    await refreshFileHistory();
  } catch {
    storageMessage = 'Could not change recent file storage.';
  } finally {
    pendingRetention = undefined;
    if (state.view === 'settings' || state.view === 'recent' || settingsDialog()) refreshSettings();
  }
}

function toast(message) {
  section.textContent = message;
  section.hidden = false;
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(() => { section.hidden = true; }, 3200);
}

function route() {
  return readRoute(new URL(location.href), named);
}

function urlFor(view, id, option) {
  const url = new URL(routePath(view,id), location.origin);
  if (view === 'recipe' && recipes[id]?.steps.includes(option)) url.searchParams.set('step',option);
  if (view === 'tool' && option && samples[id]?.id === option) url.searchParams.set('preset',option);
  return url;
}

function clearOutput() {
  resultEnhanceMod?.cleanupResultEnhancements?.();
  if (outputUrl) URL.revokeObjectURL(outputUrl);
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  output = outputUrl = previewUrl = undefined;
}

function enhanceActiveResult() {
  const node = app.querySelector('#result');
  if (!output || !node) return;
  import('./result-enhance.js').then(m => {
    resultEnhanceMod = m;
    m.enhanceResult({ root: node, output, outputUrl, previewUrl, files, formatSize, icon });
  }).catch(() => {});
}

async function applyRoute(focus = false, preserveInput = false) {
  for (const dialog of app.querySelectorAll('dialog[open]')) dialog.close();
  const urlObj = new URL(location.href);
  const seeded = !catalogLoaded ? seedBootstrapped(urlObj.pathname) : null;
  if (!catalogLoaded && !seeded) await ensureCatalog();
  const next = route();
  if (['tools', 'favorites', 'recent', 'settings', 'agents'].includes(next.view) && !extraPagesMod) {
    await loadExtraPages();
  }
  const inputRouteChanged = state?.id !== next.id || state?.preset !== next.preset || state?.recipe !== next.recipe;
  if (inputRouteChanged) {
    clearOutput();
    values = {};
    error = '';
    working = false;
    generation++;
  }
  if (inputRouteChanged && !preserveInput && (next.preset || next.recipe)) {
    input = next.recipe ? recipes[next.recipe].samples[next.step] : samples[next.id].text;
    values = next.preset ? { ...samples[next.id].values } : {};
    intake = 'text';
  }
  state = next;
  if (state.view !== 'not-found' && location.pathname !== canonicalPath(state)) {
    const normalized = state.recipe ? urlFor('recipe',state.recipe,state.step ? state.id : undefined) : urlFor(state.view,state.id || state.category,state.preset);
    history.replaceState(null,'',normalized);
  }
  updateSearchHead(state,named,__PUBLIC_ORIGIN__);
  query = '';
  letterFilter = '';
  menuOpen = false;
  render();
  if (state.view === 'tool' && state.id && !liveTools.has(state.id)) {
    ensureLiveTool(state.id).then(loaded => {
      if (loaded && state?.view === 'tool' && state.id === loaded.id && !loaded.editor && !loaded.mount) {
        updateSearchHead(state, named, __PUBLIC_ORIGIN__);
      }
    }).catch(() => {});
  }
  if (!catalogLoaded) {
    ensureCatalog().then(() => {
      if (state?.view && state.view !== 'tool') render({ keepEditor: true });
    }).catch(() => {});
  }
  if (state.view === 'settings' || state.view === 'agents') await loadExtraPages();
  if (state.view === 'recent' || state.view === 'settings') refreshFileHistory(true);
  if (state.view === 'settings') loadOffline().then(m => m.inspectOffline()).catch(() => {});
  if (focus) {
    window.scrollTo(0, 0);
    app.querySelector('h1')?.focus({ preventScroll: true });
  }
}

function go(view, id, focus = true) {
  const url = urlFor(view, id);
  if (url.href !== location.href) history.pushState(null, '', url);
  applyRoute(focus);
}

function openSample() {
  const tool = named.get(state.id);
  const sample = samples[tool.id];
  if (!sample) {
    input = tool.example;
    intake = 'text';
    render();
  } else {
    const url = urlFor('tool', tool.id, sample.id);
    if (location.href !== url.href) history.pushState(null, '', url);
    else state.preset = undefined;
    applyRoute();
  }
  app.querySelector('#text-input')?.focus();
}

function nextRecipeStep() {
  const steps = recipes[state.recipe].steps;
  const next = steps[state.step + 1];
  if (!next || typeof output?.text !== 'string') return;
  input = output.text;
  intake = 'text';
  history.pushState(null, '', urlFor('recipe', state.recipe, next));
  applyRoute(true, true);
}

function navLink(view, label, glyph, key = '') {
  const current = state.view === view && (view !== 'tools' || (state.category ?? '') === key);
  const count = view === 'tools' && catalogLoaded ? (key ? tools.filter(tool => memberships(tool).includes(key)).length : tools.length) : 0;
  const tip = count ? `${label} · ${count} tools` : `Open ${label}`;
  return `<a class="nav-link" href="${escape(routePath(view,key))}" data-nav="${view}" data-id="${escape(key)}" aria-label="${escape(label)}" data-tooltip="${escape(tip)}" data-tooltip-collapsed="${escape(tip)}" ${current ? 'aria-current="page"' : ''}>${icon(glyph, 17)}<span>${escape(label)}</span></a>`;
}

function changeMenu(open) {
  menuOpen = open;
  app.querySelector('.sidebar')?.classList.toggle('menu-open', open);
  const button = app.querySelector('.mobile-menu');
  if (button) {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', t(open ? 'closeMenu' : 'menu'));
    button.dataset.tooltip = open ? 'Close navigation' : 'Open navigation';
    button.innerHTML = icon(open ? 'x' : 'menu');
  }
  const main = app.querySelector('main');
  if (main) main.inert = open && !desktop.matches;
}

function brand() {
  return `<a class="brand" href="${escape(routePath('home'))}" data-nav="home" aria-label="vipervoid" data-tooltip="Go to Workspace"><span class="brand-full">vipervoid</span><img class="brand-short" src="/workbench.svg" width="26" height="26" alt="" aria-hidden="true"></a>`;
}

function privacy() {
  const offline = !navigator.onLine;
  return `<span class="privacy" data-tooltip="${escape(t('private'))}">${icon(offline ? 'offline' : 'shield', 16)} <span>${escape(t(offline ? 'offline' : 'private'))}</span></span>`;
}

function effectiveTheme() {
  if (prefs.theme === 'system') return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  return prefs.theme === 'dark' ? 'dark' : 'light';
}

function syncThemeToggleButton() {
  const btn = app.querySelector('[data-action="toggle-theme"]');
  if (!btn) return;
  const dark = effectiveTheme() === 'dark';
  const nextLabel = `Switch to ${dark ? 'light' : 'dark'} theme`;
  btn.setAttribute('aria-label', nextLabel);
  btn.dataset.tooltip = nextLabel;
  btn.innerHTML = icon(dark ? 'sun' : 'moon', 18);
}

function chrome() {
  const dark = effectiveTheme() === 'dark';
  const themeLabel = `Switch to ${dark ? 'light' : 'dark'} theme`;
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/i.test(navigator.platform || navigator.userAgent);
  const shortcutLabel = isMac ? '⌘K' : 'Ctrl K';
  return `<aside class="sidebar${menuOpen ? ' menu-open' : ''}" id="side-navigation">
    ${brand()}
    <nav aria-label="Main navigation">
      <div class="navigation">${nav.map(([view, title, glyph]) => navLink(view, t(title), glyph)).join('')}</div>
      <div class="navigation categories"><div class="nav-heading">${escape(t('categories'))}</div>${categories.map(category => navLink('tools', categoryLabel(category), categoryIcon(category), category)).join('')}</div>
    </nav>
    <div class="sidebar-footer"><div class="navigation">${navLink('settings', t('settings'), 'settings')}${navLink('agents', t('agents'), 'terminal')}</div>${privacy()}</div>
  </aside>
  <header class="topbar">
    <div class="mobile-brand">${brand()}</div>
    <button class="icon-button sidebar-toggle" data-action="collapse" aria-controls="side-navigation" aria-expanded="${!prefs.collapsed}" aria-label="${escape(t('categories'))}" data-tooltip="${prefs.collapsed ? 'Expand' : 'Collapse'} sidebar" data-tooltip-side="bottom">${icon('collapse')}</button>
    <div class="breadcrumbs"><span>${escape(state.view === 'tool' ? categoryLabel(canonicalCategory(named.get(state.id)?.category)) : state.category ? categoryLabel(state.category) : t(nav.find(row => row[0] === state.view)?.[1] || state.view))}</span></div>
    <button class="search-launch" data-action="spotlight" data-tooltip="Quick search tools" data-tooltip-kbd="${shortcutLabel}" data-tooltip-side="bottom">${icon('search', 17)}<span>${escape(t('find'))}</span><kbd aria-hidden="true">${shortcutLabel}</kbd></button>
    <button type="button" class="icon-button lang-toggle" data-action="lang-menu" aria-haspopup="listbox" aria-expanded="false" aria-label="${escape(t('language'))}: ${escape(languages[prefs.locale])}" data-tooltip="${escape(t('language'))} · ${escape(languages[prefs.locale])}" data-tooltip-side="bottom">${icon('globe', 18)}</button>
    <button type="button" class="icon-button theme-toggle" data-action="toggle-theme" aria-label="${themeLabel}" data-tooltip="${themeLabel}" data-tooltip-side="bottom">${icon(dark ? 'sun' : 'moon', 18)}</button>
    <button class="icon-button mobile-menu" data-action="menu" aria-controls="side-navigation" aria-expanded="${menuOpen}" aria-label="${escape(t(menuOpen ? 'closeMenu' : 'menu'))}" data-tooltip="${menuOpen ? 'Close navigation' : 'Open navigation'}" data-tooltip-side="bottom">${icon(menuOpen ? 'x' : 'menu')}</button>
  </header>`;
}

function title(heading, subtitle, toolId) {
  return `<header class="page-title"><h1 tabindex="-1" ${toolId ? `data-tool-id="${escape(toolId)}"` : ''}>${escape(heading)}</h1>${subtitle ? `<p lang="en" dir="ltr">${escape(subtitle)}</p>` : ''}</header>`;
}

function tile(tool) {
  const name = displayTitle(tool);
  const locale = name === tool.title ? 'en' : prefs.locale;
  const summary = tool.shortDescription || tool.description;
  const spec = toolIconsMod ? toolIconsMod.toolIconSpec(tool, 20) : null;
  const iconCls = spec ? `tone-${spec.tone}` : categoryIcon(tool.category);
  const iconSvg = spec ? spec.svg : icon(categoryIcon(tool.category), 20);
  return `<a class="tool-card" href="${escape(routePath('tool', tool.id))}" data-nav="tool" data-id="${escape(tool.id)}" data-tooltip="${escape(name)} · ${escape(categoryLabel(canonicalCategory(tool.category)))}"><span class="tool-icon ${iconCls}">${iconSvg}</span><span class="tool-card-copy"><strong lang="${locale}" dir="auto">${escape(name)}</strong><span lang="en" dir="ltr">${escape(summary)}</span></span><span class="tool-arrow">${icon('upRight', 15)}</span></a>`;
}

const formatSize = bytes => bytes < 1024 ? `${bytes} B` : bytes < 1048576 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / 1048576).toFixed(1)} MB`;
const fileList = (list = files, reorder = false) => fileQueueMod ? fileQueueMod.renderFileList({
  list, files, reorder, prefs, t, icon, categoryIcon, formatSize, escape,
}) : '';

function dropZone(compact = false) {
  return `<section class="drop-zone${compact ? ' compact' : ''}" aria-label="${escape(t('files'))}">
    <div class="drop-content">${compact ? '' : `<div class="drop-art" aria-hidden="true"><span class="art-paper one">${icon('upload', 20)}</span><span class="art-paper two">${icon('upload', 20)}</span><span class="art-paper three">${icon('upload', 27)}</span></div>`}
      ${compact ? '' : `<h1 tabindex="-1">${escape(t('drop'))}</h1>`}
      <div class="button-row"><button type="button" class="button primary" data-action="pick" data-tooltip="Choose files from this device">${icon('upload', 17)} ${escape(t('choose'))}</button>${compact ? '' : `<button type="button" class="button ghost" data-action="paste" data-tooltip="Paste text or clipboard content" data-tooltip-kbd="Ctrl V">${icon('paste', 17)} ${escape(t('paste'))}</button>`}</div>
    </div>
  </section>`;
}

function suggestions() {
  if (files.length && (intake === 'files' || !input)) {
    return tools.filter(tool => tool.accept?.length && files.some(entry => acceptsFile(entry, tool.accept)))
      .sort((a, b) => files.filter(entry => acceptsFile(entry, b.accept)).length - files.filter(entry => acceptsFile(entry, a.accept)).length);
  }
  if (!input) return [];
  const kind = detectText(input);
  const candidates = tools.filter(usesText);
  const terms = { json: /json/i, csv: /csv/i, url: /url|qr/i, xml: /xml/i, text: /text|case|word|line/i };
  return candidates.sort((a, b) => Number(terms[kind].test(b.title)) - Number(terms[kind].test(a.title)));
}

function starters() {
  const ids = ['pdf-editor', 'invoice-generator', 'pdf-merge', 'image-compress', 'json-formatter', 'qr-generator', 'word-counter', 'zip-tool', 'image-resize'];
  const matches = ids.map(id => named.get(id)).filter(Boolean);
  const diverse = categories.map(category => tools.find(tool => tool.category === category)).filter(Boolean);
  return [...new Set([...matches, ...diverse, ...tools])].slice(0, 9);
}

const textKindLabels = { json: 'JSON', csv: 'CSV', url: 'URL', xml: 'XML', text: 'Text' };

function pasteSummary() {
  if (!input.trim()) return 'Paste JSON, CSV, links, or text to find matching tools';
  const kind = textKindLabels[detectText(input)] ?? 'Text';
  return `${kind} · ${new Intl.NumberFormat(prefs.locale).format(input.length)} chars`;
}

function home() {
  const pending = files.length > 0 || Boolean(input);
  const proposed = suggestions();
  return `<div class="page home-page">
    ${dropZone()}
    <div class="mobile-privacy">${privacy()}</div>
    ${inlinePaste || input ? `<section class="paste-card home-paste" aria-label="${escape(t('paste'))}">
      <div class="paste-card-head">
        <div class="paste-card-meta">
          <label for="text-input" class="paste-card-title">${escape(t('paste'))}</label>
          <span id="paste-kind" class="paste-kind${input.trim() ? ' detected' : ''}">${escape(pasteSummary())}</span>
        </div>
        <div class="paste-card-actions">
          <button type="button" class="button paste-clear" data-action="clear-paste" data-tooltip="Clear pasted text" ${input ? '' : 'hidden'}>Clear</button>
          <button type="button" class="icon-button" data-action="close-paste" aria-label="Close paste input" data-tooltip="Close paste box">${icon('x', 16)}</button>
        </div>
      </div>
      <textarea id="text-input" class="paste-textarea" dir="auto" rows="4" placeholder="Paste JSON, CSV, links, code, or plain text…">\n${escape(input)}</textarea>
    </section>` : ''}
    ${fileList()}
    ${error ? `<p class="inline-error" role="alert">${escape(error)}</p>` : ''}
    <section class="tool-section" aria-labelledby="workspace-tools-heading">
      <div class="section-heading"><h2 id="workspace-tools-heading">${escape(t(pending ? 'suggested' : 'quick'))}</h2><a data-nav="tools" href="/tools/" data-tooltip="View all 542 local tools">${escape(t('browse'))} ${icon('arrow', 15)}</a></div>
      <div id="workspace-tools">${tiles(pending ? proposed.slice(0, 8) : starters(), t('noMatch'))}</div>
    </section>
    ${!pending ? recipeShelf() : ''}
  </div>`;
}

function recipeShelf() {
  const available = Object.entries(recipes).filter(([, recipe]) => recipe.steps.every(id => named.has(id)));
  if (!available.length) return '';
  return `<section class="tool-section" id="recipe-shelf"><div class="section-heading"><h2>${escape(t('recipes'))}</h2></div><div class="tool-grid">${available.map(([id, recipe]) => {
    const spec = toolIconsMod ? toolIconsMod.recipeIconSpec(id, 20) : null;
    const iconCls = spec ? `tone-${spec.tone}` : 'data';
    const iconSvg = spec ? spec.svg : icon('data', 20);
    return `<a class="tool-card" href="${escape(routePath('recipe', id))}" data-nav="recipe" data-id="${escape(id)}" data-tooltip="${escape(recipe.title)} · ${recipe.steps.length} steps"><span class="tool-icon ${iconCls}">${iconSvg}</span><span class="tool-card-copy" lang="en" dir="ltr"><strong>${escape(recipe.title)}</strong><span>${recipe.steps.length} steps</span></span><span class="tool-arrow">${icon('upRight', 15)}</span></a>`;
  }).join('')}</div></section>`;
}

function tiles(list, empty) {
  return list.length ? `<div class="tool-grid">${list.map(tile).join('')}</div>` : `<p class="empty">${escape(empty)}</p>`;
}

function usesFiles(tool) {
  return Boolean(tool.accept?.length);
}

function catalogCtx(extra = {}) {
  return {
    app, state, prefs, query, inputFilter, sortOrder, letterFilter, categories, named, tools,
    savedFiles, storageMessage, usesFiles, usesText, memberships, displayTitle, categoryLabel,
    categoryIcon, routePath, pageInfo, formatSize, tiles, title, t, icon, escape, ...extra
  };
}

function updateCatalogResults() {
  if (!extraPagesMod) {
    loadExtraPages().then(() => {
      if (['tools', 'favorites', 'recent'].includes(state?.view)) render();
    }).catch(() => {});
    return;
  }
  extraPagesMod.renderCatalogUpdate(catalogCtx());
}

function catalog() {
  if (!extraPagesMod) {
    loadExtraPages().then(() => {
      if (['tools', 'favorites', 'recent'].includes(state?.view)) render();
    }).catch(() => {});
    return `<div class="page catalog-page"><p class="empty">${escape(t('loadingTools'))}</p></div>`;
  }
  return extraPagesMod.renderCatalog(catalogCtx());
}

function usesText(tool) {
  if (tool.input) return ['text', 'both'].includes(tool.input);
  return !tool.accept?.length;
}

function fieldControl(field) {
  const key = escape(field.key);
  const labelText = escape(fieldText(prefs.locale, field.label));
  const current = values[field.key] ?? field.value ?? '';
  if (field.type === 'select') {
    return `<label class="input-label">${labelText}<select name="${key}" data-field>${(field.options ?? []).map(option => {
      const { value, label } = typeof option === 'object' ? option : { value: option, label: option };
      return `<option value="${escape(value)}" ${String(value) === String(current) ? 'selected' : ''}>${escape(label)}</option>`;
    }).join('')}</select></label>`;
  }
  if (field.type === 'checkbox') return `<label class="check-label"><input name="${key}" type="checkbox" data-field ${current ? 'checked' : ''}>${labelText}</label>`;
  if (field.type === 'textarea') return `<label class="input-label">${labelText}<textarea name="${key}" data-field rows="3" placeholder="${escape(field.placeholder)}">\n${escape(current)}</textarea></label>`;
  return `<label class="input-label">${labelText}<input name="${key}" data-field type="${escape(field.type || 'text')}" value="${escape(current)}" placeholder="${escape(field.placeholder)}" ${['min', 'max', 'step'].filter(attr => field[attr] !== undefined).map(attr => `${attr}="${escape(field[attr])}"`).join(' ')}></label>`;
}

function outputPanel() {
  if (!output) return '';
  const hasText = typeof output.text === 'string';
  const canShare = canShareResult(output);
  const hasNext = state.recipe && recipes[state.recipe].steps[state.step + 1] && hasText;
  const mime = output.blob?.type || '';
  const media = mime.startsWith('video/') ? 'video' : mime.startsWith('audio/') ? 'audio' : '';
  const preview = previewUrl || (outputUrl && /^image\/(png|jpeg|webp|gif|avif|bmp|x-icon)$/.test(mime) ? outputUrl : '');
  const previewCss = typeof output.css === 'string' ? output.css.replace(/<\/style/gi, '\\3c /style') : '';
  const htmlPreview = typeof output.html === 'string' ? `<iframe title="HTML result preview" sandbox="" srcdoc="${escape(`<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; style-src 'unsafe-inline'"><style>body{font:16px/1.5 system-ui;margin:1rem;overflow-wrap:anywhere}img{max-width:100%}table{border-collapse:collapse}td,th{border:1px solid #aaa;padding:.4rem}pre{white-space:pre-wrap}${previewCss}</style>${output.safeHtml ?? escape(output.html)}`)}"></iframe>` : '';
  return `<section id="result" class="result" tabindex="-1" aria-label="${escape(t('result'))}"><div class="section-heading"><h2>${icon('check', 17)} ${escape(t('result'))}</h2><div class="button-row">
    ${hasText ? `<button class="button" data-action="copy-result" data-tooltip="Copy result text to clipboard">${icon('copy', 16)} ${escape(t('copy'))}</button>` : ''}
    ${outputUrl ? `<a href="${escape(outputUrl)}" class="button primary" download="${escape(output.filename || 'vipervoid-result')}" data-tooltip="Save result file to device">${icon('download', 16)} ${escape(t('download'))}</a>` : ''}${canShare ? `<button class="button" data-action="share-result" data-tooltip="Share result file">${icon('upRight', 16)} ${escape(t('shareFile'))}</button>` : ''}${hasNext ? `<button class="button" data-action="next-recipe" data-tooltip="Continue to next recipe step">${icon('arrow', 16)} ${escape(displayTitle(named.get(recipes[state.recipe].steps[state.step + 1])))}</button>` : outputUrl || hasText ? `<button class="button" data-action="reuse" data-tooltip="Send output into another tool">${icon('arrow', 16)} ${escape(t('reuse'))}</button>` : ''}</div></div>
    ${preview ? `<img class="preview" alt="Output preview" src="${escape(preview)}">` : ''}
    ${htmlPreview}
    ${media && outputUrl ? `<${media} class="preview" controls src="${escape(outputUrl)}"></${media}>` : ''}
    ${hasText ? `<pre>\n${escape(output.text)}</pre>` : output.filename ? `<p class="result-file">${escape(output.filename)}${output.blob ? ` · ${formatSize(output.blob.size)}` : ''}</p>` : ''}
  </section>`;
}

function resultFile(result) {
  return new File([result.blob], result.filename || 'vipervoid-result', { type: result.blob.type });
}

function canShareResult(result) {
  if (!(result.blob instanceof Blob) || typeof navigator.canShare !== 'function' || typeof navigator.share !== 'function') return false;
  try {
    return navigator.canShare({ files: [resultFile(result)] });
  } catch {
    return false;
  }
}

async function shareResult() {
  if (!output || !canShareResult(output)) return;
  try {
    await navigator.share({ files: [resultFile(output)] });
  } catch (problem) {
    if (problem.name !== 'AbortError') toast('Sharing is unavailable. Use Download to save the file.');
  }
}

function relatedTools(tool) {
  const related = tools.filter(candidate => candidate !== tool && candidate.category === tool.category && usesText(candidate) === usesText(tool));
  return related.length ? `<section class="tool-section" aria-labelledby="related-tools"><div class="section-heading"><h2 id="related-tools">${escape(t('related'))}</h2></div>${tiles(related.slice(0, 3), '')}</section>` : '';
}

function recipePanel(tool) {
  if (state.recipe) {
    const recipe = recipes[state.recipe];
    return `<section class="recipe-bar"><span>${escape(recipe.title)} · Step ${state.step + 1} of ${recipe.steps.length}</span><button class="button" data-action="share-recipe" data-tooltip="Copy shareable recipe link">${icon('link', 16)} Copy recipe link</button></section>`;
  }
  const recipe = Object.entries(recipes).find(([, item]) => item.steps[0] === tool.id && item.steps.every(id => named.has(id)));
  return recipe ? `<section class="recipe-bar"><span>Recipe</span><a class="button" href="${escape(routePath('recipe', recipe[0]))}" data-nav="recipe" data-id="${escape(recipe[0])}" data-tooltip="Start step-by-step recipe">${escape(recipe[1].title)} ${icon('arrow', 16)}</a></section>` : '';
}

function agentDisclosure(tool) {
  if (!tool || tool.runtime === 'browser' || !tool.cliExample) return '';
  return `<details class="agent-disclosure"><summary>${icon('terminal', 15)}<span>Run locally via CLI or MCP</span></summary><div class="agent-disclosure-body"><p>Run this tool on local files from your terminal or any MCP client without uploading data.</p><div class="cli-row"><code>${escape(tool.cliExample)}</code><button type="button" class="button" data-action="copy-text" data-copy="${escape(tool.cliExample)}" data-tooltip="Copy CLI command">${icon('copy', 15)} Copy CLI</button></div><a class="back-link" href="/agents/" data-nav="agents">Connect Claude, Cursor, OpenCode, or Gemini CLI ${icon('arrow', 14)}</a></div></details>`;
}

function toolPage(tool) {
  if (!tool) return `<div class="page tool-page"><p class="empty">Loading tool...</p></div>`;
  const text = usesText(tool);
  const accepted = tool.accept ?? [];
  const matches = files.filter(entry => acceptsFile(entry, accepted));
  const favorite = prefs.favorites.includes(tool.id);
  const hasCustomEditor = Boolean(tool.editor || typeof tool.mount === 'function');
  if (tool.workspace) return `<div class="integrated-page"><header class="workspace-heading"><a class="back-link" href="/tools/" data-nav="tools" data-tooltip="Browse all tools">${icon('back', 16)} ${escape(t('allTools'))}</a><h1 tabindex="-1" data-tool-id="${escape(tool.id)}">${escape(displayTitle(tool))}</h1><div class="button-row"><button class="icon-button favorite" type="button" aria-label="${escape(t('favorite'))}" aria-pressed="${favorite}" data-tooltip="${favorite ? 'Remove from favorites' : 'Add to favorites'}" data-action="favorite">${icon('star', 18)}</button><button class="icon-button" type="button" aria-label="${escape(t('copyToolLink'))}" data-tooltip="${escape(t('copyToolLink'))}" data-action="share">${icon('link', 18)}</button></div></header><div id="custom-editor" class="workspace-frame" data-editor-tool="${escape(tool.id)}"></div><div id="editor-error" role="status"></div><div id="editor-result"></div></div>`;
  const navCat = canonicalCategory(tool.categories?.[0] || tool.category);
  return `<div class="page tool-page"><nav class="tool-breadcrumb" aria-label="Breadcrumb"><a class="back-link" href="/tools/" data-nav="tools" data-tooltip="Browse all tools">${icon('back', 17)}<span>${escape(t('allTools'))}</span></a><span class="breadcrumb-sep" aria-hidden="true">·</span><a class="back-link" href="${routePath('tools', navCat)}" data-nav="tools" data-id="${escape(navCat)}" data-tooltip="View ${escape(categoryLabel(navCat))} tools">${escape(categoryLabel(navCat))}</a></nav>
    <div class="tool-title-row">${title(displayTitle(tool), tool.description, tool.id)}<div class="button-row"><button class="icon-button favorite" type="button" aria-label="${escape(t('favorite'))}" aria-pressed="${favorite}" data-tooltip="${favorite ? 'Remove from favorites' : 'Add to favorites'}" data-action="favorite">${icon('star', 20)}</button><button class="icon-button" type="button" aria-label="${escape(t('copyToolLink'))}" data-tooltip="${escape(t('copyToolLink'))}" data-action="share">${icon('link', 20)}</button></div></div>
    ${recipePanel(tool)}
    ${hasCustomEditor ? `${samples[tool.id] ? `<div class="button-row custom-example"><button class="button" type="button" data-action="share-sample" data-tooltip="Copy shareable example link">${icon('link', 16)} ${escape(t('copyExampleLink'))}</button></div>` : ''}<div id="custom-editor" class="tool-form" data-editor-tool="${escape(tool.id)}"></div><div id="editor-error" role="status"></div><div id="editor-result"></div>` : `<form id="tool-form" class="tool-form" toolname="${escape(tool.id)}" tooldescription="${escape(tool.shortDescription || tool.description)}">
      ${accepted.length ? `<div class="file-controls">${dropZone(true)}${fileList(matches, true)}${matches.length !== files.length ? `<p class="compatibility">${files.length - matches.length} ${files.length - matches.length === 1 ? 'queued file has' : 'queued files have'} an incompatible format and will be skipped.</p>` : ''}</div>` : ''}
      ${text ? `<div class="text-controls"><label class="input-label">${escape(t('input'))}<textarea id="text-input" dir="auto" rows="8" placeholder="${escape(t('paste'))}">\n${escape(input)}</textarea></label>${samples[tool.id] || typeof tool.example === 'string' && tool.example ? `<div class="button-row"><button class="button" type="button" data-action="example" data-tooltip="Populate sample input">${escape(t('loadExample'))}</button>${samples[tool.id] ? `<button class="button" type="button" data-action="share-sample" data-tooltip="Copy shareable example link">${icon('link', 16)} ${escape(t('copyExampleLink'))}</button>` : ''}</div>` : ''}</div>` : ''}
      ${text && matches.length ? `<p class="compatibility" id="input-priority" aria-live="polite">${input ? `Using ${intake === 'files' ? 'selected files. Edit the text to use it instead.' : 'pasted text. Choose a file to switch to files.'}` : ''}</p>` : ''}
      ${tool.fields?.length ? `<div class="field-grid">${tool.fields.map(fieldControl).join('')}</div>` : ''}
      ${error ? `<p class="inline-error" id="tool-error" role="alert" tabindex="-1">${escape(error)}</p>` : ''}
      <div class="run-bar"><button class="button primary" id="run-tool" type="submit" data-tooltip="Execute locally on device" ${working ? 'disabled' : ''}>${icon('arrow', 16)} ${escape(working ? t('working') : tool.action || t('run'))}</button>${privacy()}</div>
    </form>${outputPanel()}`}${agentDisclosure(tool)}${(tool.usageNote || usageNote(tool)) ? `<p class="tool-guidance">${escape(tool.usageNote || usageNote(tool))}</p>` : ''}${relatedTools(tool)}</div>`;
}

function offlineDetails() {
  const { supported, reduced, ready, installing, remaining, error } = offlineMod?.offlineStatus() ?? { supported: false, ready: false, installing: false };
  if (!supported) return '<p>Offline installation is available in supported browsers on the production build.</p>';
  if (ready) return '<p>Offline cache is active.</p>';
  const rawSize = remaining === undefined ? '' : formatSize(remaining).replace(/ KB$/, ' KiB').replace(/ MB$/, ' MiB');
  const size = rawSize ? ` · ${rawSize} remaining` : '';
  const status = installing ? `Saving offline tools${size}` : error ? `Offline download paused${size}` : reduced ? `Data saving is enabled${size}` : `Offline tools are available to download${size}`;
  return `<p role="status">${status}</p><button class="button" data-action="install-offline" data-tooltip="Cache app &amp; engines for offline use" ${installing || !navigator.onLine ? 'disabled' : ''}>${error ? 'Retry offline download' : 'Download offline tools'}</button>`;
}

function settings(inDialog = false) {
  if (!extraPagesMod) {
    loadExtraPages().then(() => {
      if (state?.view === 'settings' || settingsDialog()) refreshSettings();
    }).catch(() => {});
    return `<div class="page settings-page"><p class="empty">Loading settings...</p></div>`;
  }
  return extraPagesMod.settingsTemplate({
    inDialog,
    prefs,
    languages,
    savedFiles,
    storageMessage,
    files,
    input,
    output,
    offlineHtml: offlineDetails(),
    t,
    title,
    icon,
    escape
  });
}

function settingsDialog() {
  return app.querySelector('.settings-dialog[open]');
}

function refreshSettings() {
  const dialog = settingsDialog();
  if (!dialog) {
    if (state?.view === 'settings' || state?.view === 'recent') render();
    return;
  }
  const active = document.activeElement;
  const key = active.id ? `#${CSS.escape(active.id)}` : active.dataset.selectFor ? `[data-select-for="${CSS.escape(active.dataset.selectFor)}"]` : active.dataset.action ? `[data-action="${CSS.escape(active.dataset.action)}"]` : '';
  const scroll = dialog.scrollTop;
  dialog.innerHTML = settings(true);
  const replacement = key ? dialog.querySelector(key) : null;
  const target = replacement && !replacement.disabled ? replacement : dialog.querySelector('[data-action="close-settings"]');
  target?.focus({ preventScroll: true });
  dialog.scrollTop = scroll;
}

function showDialog(dialog, opener, initial) {
  const openingView = state;
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const stops = [...dialog.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')].filter(node => !node.disabled && node.tabIndex >= 0 && node.getClientRects().length);
    const first = stops[0];
    const last = stops.at(-1);
    if (!first) return;
    const active = document.activeElement;
    if (event.shiftKey && (active === first || !stops.includes(active))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || !stops.includes(active))) {
      event.preventDefault();
      first.focus();
    }
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (state !== openingView) return;
    if (opener?.isConnected && opener.getClientRects().length) opener.focus({ preventScroll: true });
    else app.querySelector('.mobile-menu, .sidebar-toggle')?.focus({ preventScroll: true });
  }, { once: true });
  app.append(dialog);
  dialog.showModal();
  initial?.focus();
}

async function openSettings(opener) {
  await loadExtraPages();
  const dialog = document.createElement('dialog');
  dialog.className = 'settings-dialog';
  dialog.setAttribute('aria-labelledby', 'settings-dialog-title');
  dialog.innerHTML = settings(true);
  const locale = prefs.locale;
  const view = state;
  showDialog(dialog, opener, dialog.querySelector('#settings-dialog-title'));
  dialog.addEventListener('close', () => {
    if (locale !== prefs.locale && state === view) render({ keepEditor: true });
  }, { once: true });
  refreshFileHistory(true);
  loadOffline().then(m => m.inspectOffline()).catch(() => {});
}

function agentsPage() {
  if (!extraPagesMod) {
    loadExtraPages().then(() => {
      if (state?.view === 'agents') render();
    }).catch(() => {});
    return `<div class="page settings-page"><p class="empty">Loading guide...</p></div>`;
  }
  return extraPagesMod.agentsPageTemplate({ title, icon, escape });
}

function render({ keepEditor = false, resetWorkspace = false } = {}) {
  const prevView = app.dataset.view;
  const active = document.activeElement;
  const focusSelector = active?.id ? `#${CSS.escape(active.id)}` : active?.dataset.selectFor ? `[data-select-for="${CSS.escape(active.dataset.selectFor)}"]` : active?.dataset.action ? `[data-action="${CSS.escape(active.dataset.action)}"]` : active?.matches('[data-field]') ? `[data-field][name="${CSS.escape(active.name)}"]` : active?.dataset.nav ? `[data-nav="${CSS.escape(active.dataset.nav)}"][data-id="${escape(active.dataset.id ?? '')}"]` : '';
  const selection = typeof active?.selectionStart === 'number' ? [active.selectionStart, active.selectionEnd, active.selectionDirection] : null;
  const editorParts = keepEditor ? [...app.querySelectorAll('#custom-editor, #editor-error, #editor-result')] : [];
  const liveWorkspace = !resetWorkspace && state.view === 'tool' && named.get(state.id)?.workspace && app.querySelector('.workspace-frame')?.dataset.editorTool === state.id;
  if (!editorParts.length && !liveWorkspace) {
    if (typeof cleanupEditor === 'function') cleanupEditor();
    cleanupEditor = undefined;
  }
  if (state.view !== 'home') {
    disposeHero?.();
    disposeHero = undefined;
  }
  app.dataset.view = state.view;
  const page = state.view === 'not-found' ? '<div class="page"><h1>Page not found</h1><a href="/tools/" data-nav="tools">Browse all tools</a></div>' : state.view === 'home' ? home() : state.view === 'tool' ? toolPage(named.get(state.id)) : state.view === 'settings' ? settings() : state.view === 'agents' ? agentsPage() : catalog();
  const template = document.createElement('template');
  template.innerHTML = `<a class="skip-link" href="#main">Skip to workspace</a>${chrome()}<main id="main" tabindex="-1" ${menuOpen && !desktop.matches ? 'inert' : ''}>${page}</main>`;
  if (!liveWorkspace) for (const part of editorParts) template.content.querySelector(`#${part.id}`)?.replaceWith(part);
  if (app.querySelector(':scope > [data-search-entry]')) app.replaceChildren();
  for (const element of [...template.content.children]) {
    const selector = element.id ? `#${element.id}` : `.${element.classList[0]}`;
    const previous = app.querySelector(`:scope > ${selector}`);
    if (liveWorkspace && element.id === 'main') {
      previous.inert = element.inert;
      previous.querySelector('.workspace-heading').replaceWith(element.querySelector('.workspace-heading'));
    } else if (previous) previous.replaceWith(element);
    else app.append(element);
  }
  const editor = app.querySelector('#custom-editor');
  if (editor && !editorParts.length && !liveWorkspace) mountEditor(named.get(state.id), editor);
  if (focusSelector && !active?.isConnected) {
    const control = app.querySelector(focusSelector);
    control?.focus({ preventScroll: true });
    if (selection && typeof control?.selectionStart === 'number') control.setSelectionRange(...selection);
  }
  if (prefs.locale !== 'en' && state.view === 'tool' && !state.recipe) document.title = displayTitle(named.get(state.id)) + ' | vipervoid';
  if (state.view === 'home') {
    import('./hero-webgl.js').then(m => {
      const zone = app.querySelector('.home-page .drop-zone:not(.compact)');
      if (zone && !zone.querySelector('.hero-webgl-canvas')) {
        disposeHero?.();
        disposeHero = m.mountDropHero(zone);
      }
    }).catch(() => {});
  }
  if (['home', 'tools', 'favorites', 'recent'].includes(state.view)) {
    if (state.view === 'tools') {
      app.querySelector('.category-bar .cat-pill[aria-current="page"]')?.scrollIntoView({ inline: 'nearest', block: 'nearest' });
    }
    import('./motion.js').then(m => {
      m.bindCardSpotlight(app);
      if (prevView !== state.view) m.animateGrid(app.querySelector('main'));
    }).catch(() => {});
  }
  if (files.length && fileQueueMod && app.querySelector('.file-list')) {
    fileQueueMod.bindDragReorder({ app, files, commit: () => { clearOutput(); generation++; working = false; render(); } });
  }
  if (output) enhanceActiveResult();
}

function storeResult(result) {
  clearOutput();
  if (!result || (typeof result.text !== 'string' && !(result.blob instanceof Blob) && !result.preview && typeof result.html !== 'string')) throw new Error(t('invalidOutput'));
  output = result;
  if (output.blob instanceof Blob) outputUrl = URL.createObjectURL(output.blob);
  if (output.preview instanceof Blob) previewUrl = URL.createObjectURL(output.preview);
  else if (typeof output.preview === 'string' && /^(blob:|data:image\/(?:png|jpe?g|gif|webp|svg\+xml);)/i.test(output.preview)) previewUrl = output.preview;
}

function remember(tool) {
  if (prefs.remember) prefs.recent = [tool.id, ...prefs.recent.filter(id => id !== tool.id)].slice(0, 20);
  save();
}

function pickFiles(tool) {
  const rules = tool?.accept ?? [];
  picker.accept = rules.some(rule => rule === '*' || rule === '*/*') ? '' : rules.join(',');
  picker.click();
}

async function mountEditor(toolMeta, editor) {
  const errorNode = app.querySelector('#editor-error');
  const resultNode = app.querySelector('#editor-result');
  function setError(message) {
    if (!editor.isConnected) return;
    errorNode.classList.toggle('inline-error', Boolean(message));
    errorNode.textContent = message || '';
  }
  setError(error);
  resultNode.innerHTML = outputPanel();
  try {
    const tool = typeof toolMeta.mount === 'function' ? toolMeta : await ensureLiveTool(toolMeta.id);
    if (!editor.isConnected || !tool || typeof tool.mount !== 'function') return;
    const preferText = intake === 'text' && usesText(tool);
    const availableFiles = preferText ? [] : files.filter(entry => acceptsFile(entry, tool.accept)).map(entry => entry.file);
    cleanupEditor = await tool.mount(editor, {
      files: availableFiles,
      text: availableFiles.length && usesText(tool) ? '' : input,
      intake: availableFiles.length ? 'files' : 'text',
      values,
      pickFiles: () => pickFiles(tool),
      setFileOrder(ordered) {
        if (!editor.isConnected) return;
        const pool = files.filter(entry => acceptsFile(entry, tool.accept));
        const queue = [];
        for (const file of ordered) {
          const index = pool.findIndex(entry => entry.file === file);
          if (index < 0) return;
          queue.push(pool.splice(index, 1)[0]);
        }
        const reordered = [];
        let cursor = 0;
        for (const entry of files) {
          if (!acceptsFile(entry, tool.accept)) reordered.push(entry);
          else if (cursor < queue.length) reordered.push(queue[cursor++]);
        }
        files = reordered;
      },
      setText(text) {
        if (!editor.isConnected || typeof text !== 'string') return;
        input = text;
        intake = 'text';
      },
      async setResult(result) {
        if (!editor.isConnected) return;
        try {
          if (typeof result?.html === 'string' && !result.safeHtml) {
            result = { ...result, safeHtml: await sanitizeHtml(result.html) };
          }
          storeResult(result);
          setError('');
          resultNode.innerHTML = outputPanel();
          enhanceActiveResult();
          if (!tool.workspace) resultNode.querySelector('#result')?.focus();
        } catch (problem) {
          setError(problem.message);
        }
      },
      setError,
      remember: () => remember(tool),
      toast,
    });
  } catch (problem) {
    setError(problem.message || 'Could not start this tool.');
  }
}

async function addFiles(incoming, rememberInput = true) {
  if (!incoming.length) return;
  try {
    await appReady;
    await ensureCatalog();
    const [{ detectFile }, fq] = await Promise.all([import('./detect.js'), import('./file-queue.js')]);
    fileQueueMod = fq;
    const kinds = await Promise.all(incoming.map(detectFile));
    fq.prepareEntries(kinds, {
      onUpdate: entry => {
        const idx = files.indexOf(entry);
        const meta = idx < 0 ? null : app.querySelector(`[data-file-metadata="${idx}"]`);
        if (meta) meta.textContent = fq.formatMetadata(entry, formatSize);
      },
      onThumb: entry => fq.patchThumb(app, entry),
    });
    for (const entry of kinds) files.push(entry);
    intake = 'files';
    error = '';
    clearOutput();
    generation++;
    working = false;
    const tool = named.get(state.id);
    if (state.view !== 'home' && (!tool || !kinds.some(entry => acceptsFile(entry, tool.accept)))) go('home');
    else if (tool?.workspace && app.querySelector('.workspace-frame')) {
      app.querySelector('#editor-result').replaceChildren();
      app.querySelector('.workspace-frame').dispatchEvent(new CustomEvent('workspace-files', { detail: kinds.filter(entry => acceptsFile(entry, tool.accept)).map(entry => entry.file) }));
    } else render();
    toast(`${t('filesAdded')} (${new Intl.NumberFormat(prefs.locale).format(kinds.length)})`);
    if (rememberInput && prefs.fileRetention !== 'off') {
      writeFileHistory(async () => {
        const mode = pendingRetention || prefs.fileRetention;
        if (mode !== 'off') {
          const { rememberFiles } = await loadRetention();
          return rememberFiles(kinds, mode);
        }
      }).then(() => refreshFileHistory(true)).catch(() => {
        storageMessage = 'Could not save recent files. Browser storage may be full or disabled.';
        toast(storageMessage);
      });
    }
    for (const entry of kinds.filter(entry => entry.mime === 'application/pdf' && entry.file.size < 16 * 1024 * 1024)) {
      try {
        const { PDFDocument } = await import('pdf-lib');
        const pdf = await PDFDocument.load(await entry.file.arrayBuffer(), { updateMetadata: false });
        entry.pages = pdf.getPageCount();
        const index = files.indexOf(entry);
        const metadata = index < 0 ? null : app.querySelector(`[data-file-metadata="${index}"]`);
        if (metadata) metadata.textContent = fq.formatMetadata(entry, formatSize);
      } catch {
        // Extraction and conversion tools handle password and format errors when run.
      }
    }
  } catch {
    error = t('readError');
    render();
  }
}

function reuseResult() {
  if (!output) return;
  const result = output;
  fileQueueMod?.revokeEntries(files);
  files = [];
  input = '';
  inlinePaste = false;
  go('home');
  if (result.blob instanceof Blob) {
    addFiles([new File([result.blob], result.filename || 'vipervoid-result', { type: result.blob.type })], false);
  } else if (typeof result.text === 'string') {
    input = result.text;
    intake = 'text';
    openPaste();
  }
}

function clearWorkspace() {
  fileQueueMod?.revokeEntries(files);
  files = [];
  input = '';
  inlinePaste = false;
  error = '';
  working = false;
  values = {};
  generation++;
  clearOutput();
}

async function clearLocalData() {
  if (!window.confirm('Clear saved settings, favorites, history, invoice templates and drafts, PDF recovery data and signatures, and workspace inputs from this device?')) return;
  try {
    if (app.querySelector('.workspace-frame')) {
      cleanupEditor?.();
      cleanupEditor = undefined;
      app.querySelector('.workspace-frame').remove();
    }
    const [{ clearInvoiceWorkspace }, { clearPdfEditorStorage }] = await Promise.all([import('../integrations/invoice/workspace.js'), import('../integrations/pdf/clear-storage.js')]);
    await Promise.all([clearInvoiceWorkspace(), clearPdfEditorStorage()]);
    if (prefs.fileRetention !== 'off' || savedFiles.length) {
      const { clearFiles } = await loadRetention();
      await writeFileHistory(clearFiles);
    }
    try {
      localStorage.removeItem('vipervoid.preferences');
      localStorage.removeItem('vise.preferences');
      localStorage.removeItem('jellykit.preferences');
    } catch { /* Preferences remain in memory only. */ }
    Object.assign(prefs, preferences());
    savedFiles = [];
    clearWorkspace();
    applyPreferences();
    render();
    refreshSettings();
    toast('Local data cleared');
  } catch {
    render();
    toast('Browser storage could not be cleared.');
  }
}

async function openRemembered(id) {
  const item = savedFiles.find(file => file.id === id);
  if (!item) return;
  if (!item.hasCopy) {
    pickSavedId = id;
    pickFiles();
    return;
  }
  try {
    const { reopenFile } = await loadRetention();
    const file = await reopenFile(id);
    if (!file) throw new Error('Saved copy is missing');
    const opened = file instanceof File ? file : new File([file], item.name, { type: item.mime });
    await addFiles([opened], false);
  } catch {
    toast('Could not reopen the file. Choose it from your device.');
  }
}

function openPaste() {
  if (state.view !== 'home') go('home', null, false);
  inlinePaste = true;
  render();
  app.querySelector('#text-input')?.focus();
}

async function copyText(text, message) {
  const opener = document.activeElement;
  try {
    await navigator.clipboard.writeText(text);
    toast(message);
  } catch {
    const dialog = document.createElement('dialog');
    dialog.className = 'copy-dialog';
    dialog.setAttribute('aria-labelledby', 'copy-dialog-title');
    const label = document.createElement('label');
    label.className = 'input-label';
    const heading = document.createElement('span');
    heading.id = 'copy-dialog-title';
    heading.textContent = 'Select and copy';
    const field = document.createElement('textarea');
    field.readOnly = true;
    field.value = text;
    field.dir = 'auto';
    label.append(heading, field);
    const button = document.createElement('button');
    button.className = 'button';
    button.textContent = 'Close';
    button.addEventListener('click', () => dialog.close());
    dialog.append(label, button);
    showDialog(dialog, opener, field);
    field.select();
  }
}

async function run(event) {
  if (event.target.id !== 'tool-form') return;
  event.preventDefault();
  if (working) return;
  const tool = named.get(state.id);
  const usePasted = intake === 'text' && Boolean(input) && usesText(tool);
  const compatible = usePasted ? [] : files.filter(entry => acceptsFile(entry, tool.accept)).map(entry => entry.file);
  values = Object.fromEntries([...event.target.querySelectorAll('[data-field]')].map(control => [control.name, control.type === 'checkbox' ? control.checked : control.value]));
  if (tool.accept?.length && !tool.filesOptional && !compatible.length && !(usesText(tool) && input)) error = t('filesRequired');
  else if (usesText(tool) && !compatible.length && !input && !tool.filesOptional) error = t('textRequired');
  else error = '';
  clearOutput();
  if (error) {
    render();
    app.querySelector('#tool-error')?.focus();
    return;
  }
  working = true;
  const task = ++generation;
  render();
  try {
    await new Promise(resolve => setTimeout(resolve, 0));
    if (task !== generation) return;
    const live = await ensureLiveTool(tool.id);
    if (task !== generation) return;
    let result = await live.run({ files: compatible, text: usesText(tool) ? input : '', values });
    if (typeof result?.html === 'string' && !result.safeHtml) {
      result = { ...result, safeHtml: await sanitizeHtml(result.html) };
    }
    if (task !== generation) return;
    storeResult(result);
    remember(tool);
  } catch (problem) {
    if (task !== generation) return;
    error = problem instanceof Error ? problem.message : t('fileError');
  } finally {
    if (task === generation) {
      working = false;
      render();
      if (output) app.querySelector('#result')?.focus();
      else if (error) app.querySelector('#tool-error')?.focus();
    }
  }
}

app.addEventListener('click', event => {
  const button = event.target.closest('[data-nav], [data-action]');
  if (!button) {
    const zone = event.target.closest('.drop-zone');
    if (zone && event.button === 0 && !event.target.closest('button, a, input, textarea, select, label') && !window.getSelection()?.toString()) {
      event.preventDefault();
      pickFiles(named.get(state.id));
    }
    return;
  }
  if (event.button !== 0 || event.altKey || event.metaKey || event.ctrlKey || event.shiftKey) return;
  if (button.dataset.nav) {
    event.preventDefault();
    if (button.dataset.nav === 'settings' && state.view === 'tool') {
      const opener = menuOpen ? app.querySelector('.mobile-menu') : button;
      if (menuOpen) changeMenu(false);
      openSettings(opener);
      return;
    }
    go(button.dataset.nav, button.dataset.id);
    return;
  }
  event.preventDefault();
  switch (button.dataset.action) {
    case 'toggle-theme':
      prefs.theme = effectiveTheme() === 'dark' ? 'light' : 'dark';
      save();
      syncThemeToggleButton();
      if (settingsDialog()) refreshSettings();
      break;
    case 'lang-menu':
      import('./custom-select.js').then(({ openOptionMenu }) => {
        openOptionMenu({
          trigger: button,
          label: t('language'),
          value: prefs.locale,
          minWidth: 175,
          options: Object.entries(languages).map(([code, name]) => ({ value: code, label: name, lang: code })),
          onSelect: code => changeLocale(code),
        });
      }).catch(() => {});
      break;
    case 'clear-input-filter':
      inputFilter = 'all';
      render();
      break;
    case 'clear-sort':
      sortOrder = 'default';
      render();
      break;
    case 'clear-filters':
      inputFilter = 'all';
      sortOrder = 'default';
      letterFilter = '';
      if (state.view === 'tools' && state.category) go('tools', '');
      else render();
      break;
    case 'install-offline': loadOffline().then(m => m.installOffline()).catch(() => {}); break;
    case 'close-settings': settingsDialog()?.close(); break;
    case 'search':
      if (state.view !== 'tools' || state.category) go('tools', '', false);
      app.querySelector('#catalog-query')?.focus();
      break;
    case 'spotlight':
      openSpotlightModal();
      break;
    case 'letter': {
      const next = button.dataset.letter || '';
      letterFilter = letterFilter === next ? '' : next;
      updateCatalogResults();
      app.querySelector(`#alpha-index [data-letter="${CSS.escape(letterFilter)}"]`)?.focus();
      break;
    }
    case 'menu':
      changeMenu(!menuOpen);
      if (menuOpen) app.querySelector('.sidebar .nav-link')?.focus();
      break;
    case 'collapse':
      prefs.collapsed = !prefs.collapsed;
      save();
      button.setAttribute('aria-expanded', String(!prefs.collapsed));
      button.dataset.tooltip = `${prefs.collapsed ? 'Expand' : 'Collapse'} sidebar`;
      break;
    case 'pick': pickFiles(named.get(state.id)); break;
    case 'paste': openPaste(); break;
    case 'clear-paste':
      input = '';
      clearOutput();
      render();
      app.querySelector('#text-input')?.focus();
      break;
    case 'close-paste':
      input = '';
      inlinePaste = false;
      clearOutput();
      render();
      app.querySelector('[data-action="paste"]')?.focus();
      break;
    case 'remove': fileQueueMod?.revokeEntries(files.splice(Number(button.dataset.index), 1)); clearOutput(); generation++; working = false; render(); break;
    case 'preview-file':
      fileQueueMod?.openFileLightbox({ files, index: Number(button.dataset.index), icon, escape, formatSize, opener: button });
      break;
    case 'toggle-audio':
      fileQueueMod?.toggleInlineAudio({ app, files, index: Number(button.dataset.index) });
      break;
    case 'reverse-files':
      fileQueueMod?.animateReverse({ app, files, commit: () => { clearOutput(); generation++; working = false; render(); } });
      break;
    case 'clear-files-queue':
      fileQueueMod?.revokeEntries(files);
      files = [];
      clearOutput();
      generation++;
      working = false;
      render();
      break;
    case 'up':
    case 'down':
      fileQueueMod?.animateReorder({
        app,
        files,
        index: Number(button.dataset.index),
        destination: Number(button.dataset.targetIndex),
        action: button.dataset.action,
        commit: () => { clearOutput(); generation++; working = false; render(); },
      });
      break;
    case 'favorite': {
      const id = state.id;
      prefs.favorites = prefs.favorites.includes(id) ? prefs.favorites.filter(item => item !== id) : [id, ...prefs.favorites];
      save();
      const pressed = prefs.favorites.includes(id);
      button.setAttribute('aria-pressed', String(pressed));
      button.dataset.tooltip = pressed ? 'Remove from favorites' : 'Add to favorites';
      break;
    }
    case 'share': copyText(urlFor('tool', state.id).href, t('toolLinkCopied')); break;
    case 'share-result': shareResult(); break;
    case 'share-sample': copyText(urlFor('tool', state.id, samples[state.id].id).href, t('exampleLinkCopied')); break;
    case 'share-recipe': copyText(urlFor('recipe', state.recipe).href, t('recipeLinkCopied')); break;
    case 'next-recipe': nextRecipeStep(); break;
    case 'copy-result': if (output) copyText(output.text, t('resultCopied')); break;
    case 'reuse': reuseResult(); break;
    case 'example': openSample(); break;
    case 'clear-recent': prefs.recent = []; save(); refreshSettings(); toast(t('recentCleared')); break;
    case 'reopen': openRemembered(Number(button.dataset.index)); break;
    case 'forget': writeFileHistory(async () => (await loadRetention()).forgetFile(Number(button.dataset.index))).then(() => refreshFileHistory(true)).catch(() => toast('Could not remove the saved file.')); break;
    case 'clear-files': writeFileHistory(async () => (await loadRetention()).clearFiles()).then(() => refreshFileHistory(true)).catch(() => toast('Could not clear file history.')); break;
    case 'clear-local': clearLocalData(); break;
    case 'copy-text': copyText(button.dataset.copy || '', 'Copied'); break;
    case 'clear-input':
      clearWorkspace(); render({ resetWorkspace: true }); refreshSettings(); toast(t('workspaceCleared'));
      break;
  }
});

app.addEventListener('input', event => {
  const target = event.target;
  if (target.id === 'catalog-query') {
    query = target.value;
    letterFilter = '';
    updateCatalogResults();
  } else if (target.id === 'text-input') {
    input = target.value;
    intake = 'text';
    if (state.view === 'home') {
      const pending = files.length > 0 || Boolean(input);
      const kindBadge = app.querySelector('#paste-kind');
      if (kindBadge) {
        kindBadge.textContent = pasteSummary();
        kindBadge.classList.toggle('detected', Boolean(input.trim()));
      }
      const clearPasteBtn = app.querySelector('[data-action="clear-paste"]');
      if (clearPasteBtn) clearPasteBtn.hidden = !input;
      app.querySelector('#workspace-tools-heading').textContent = t(pending ? 'suggested' : 'quick');
      app.querySelector('#workspace-tools').innerHTML = tiles(pending ? suggestions().slice(0, 8) : starters(), t('noMatch'));
      const shelf = app.querySelector('#recipe-shelf');
      if (shelf) shelf.hidden = pending;
      else if (!pending) app.querySelector('.home-page').insertAdjacentHTML('beforeend', recipeShelf());
    } else {
      const hint = app.querySelector('#input-priority');
      if (hint) hint.textContent = input ? 'Using pasted text. Choose a file to switch to files.' : '';
    }
  } else if (target.matches('[data-field]')) {
    values[target.name] = target.type === 'checkbox' ? target.checked : target.value;
  }
});

app.addEventListener('change', event => {
  if (event.target.id === 'theme') { prefs.theme = event.target.value; save(); }
  if (event.target.id === 'language') changeLocale(event.target.value);
  if (event.target.id === 'file-retention') changeFileRetention(event.target.value);
  if (event.target.id === 'input-filter' || event.target.id === 'sort-order') {
    if (event.target.id === 'input-filter') inputFilter = event.target.value;
    else sortOrder = event.target.value;
    updateCatalogResults();
  }
  if (event.target.id === 'remember') {
    prefs.remember = event.target.checked;
    if (!prefs.remember) prefs.recent = [];
    save();
    refreshSettings();
  }
});

app.addEventListener('submit', run);
picker.addEventListener('change', () => {
  const remembered = savedFiles.find(entry => entry.id === pickSavedId);
  const incoming = Array.from(picker.files);
  pickSavedId = undefined;
  picker.value = '';
  if (remembered && (incoming.length !== 1 || incoming[0].name !== remembered.name || incoming[0].size !== remembered.size)) toast('The selected file differs from the history entry.');
  addFiles(incoming, !remembered);
});
picker.addEventListener('cancel', () => { pickSavedId = undefined; });
window.addEventListener('popstate', () => applyRoute(true));
for (const connection of ['online', 'offline']) {
  window.addEventListener(connection, () => {
    if (state?.view === 'settings' || settingsDialog()) refreshSettings();
    else for (const item of app.querySelectorAll('.privacy')) item.outerHTML = privacy();
  });
}
window.addEventListener('vipervoid-offline-change', () => {
  const panel = app.querySelector('.offline-device');
  if (!panel) return;
  const active = panel.contains(document.activeElement);
  panel.innerHTML = offlineDetails();
  if (!active) return;
  const target = panel.querySelector('button:not(:disabled)') || panel.querySelector('p');
  target.tabIndex = target.tagName === 'P' ? -1 : 0;
  target.focus({ preventScroll: true });
});
window.addEventListener('vipervoid-open-spotlight', () => { if (state) openSpotlightModal(); });
desktop.addEventListener('change', () => {
  if (menuOpen) changeMenu(false);
});
window.addEventListener('keydown', event => {
  if (!state) return;
  const openDialogs = [...app.querySelectorAll('dialog[open]')];
  if (openDialogs.length) {
    if (openDialogs.some(d => d.classList.contains('spotlight-dialog')) && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      openSpotlightModal();
    }
    return;
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    openSpotlightModal();
  } else if (event.key === 'Escape' && menuOpen) {
    changeMenu(false);
    app.querySelector('.mobile-menu')?.focus();
  }
});

function isTransfer(event) {
  return Array.from(event.dataTransfer?.types ?? []).some(type => ['Files', 'text/plain', 'text/uri-list'].includes(type));
}

window.addEventListener('dragenter', event => {
  if (!isTransfer(event)) return;
  event.preventDefault();
  dragDepth++;
  document.body.classList.add('dragging');
});
window.addEventListener('dragover', event => {
  if (!isTransfer(event)) return;
  event.preventDefault();
  event.dataTransfer.dropEffect = 'copy';
});
window.addEventListener('dragleave', () => {
  dragDepth = Math.max(0, dragDepth - 1);
  if (!dragDepth) document.body.classList.remove('dragging');
});
window.addEventListener('drop', event => {
  dragDepth = 0;
  document.body.classList.remove('dragging');
  if (!isTransfer(event)) return;
  event.preventDefault();
  if (!state || app.querySelector('dialog[open]')) return;
  const incoming = Array.from(event.dataTransfer.files);
  if (incoming.length) addFiles(incoming);
  else {
    const dropped = event.dataTransfer.getData('text/plain') || event.dataTransfer.getData('text/uri-list').split(/\r?\n/).find(line => line && !line.startsWith('#'));
    if (!dropped) return toast(t('awaitFiles'));
    input = dropped;
    intake = 'text';
    if (state.view === 'tool' && usesText(named.get(state.id))) render();
    else openPaste();
  }
});
window.addEventListener('paste', event => {
  if (!state || app.querySelector('dialog[open]')) return;
  const incoming = Array.from(event.clipboardData?.files ?? []);
  if (incoming.length) { event.preventDefault(); addFiles(incoming); return; }
  if (event.target.closest?.('input, textarea, [contenteditable]')) return;
  const pasted = event.clipboardData?.getData('text/plain');
  if (pasted) {
    event.preventDefault();
    input = pasted;
    intake = 'text';
    if (state.view === 'tool' && usesText(named.get(state.id))) {
      render();
      app.querySelector('#text-input')?.focus();
    } else openPaste();
  }
});

applyPreferences();
import('./custom-select.js').then(m => m.initCustomSelects(app)).catch(() => {});
import('./custom-controls.js').then(m => m.initCustomControls(app)).catch(() => {});
import('./tooltip.js').then(m => m.initTooltips()).catch(() => {});
loadOffline().then(m => m.startOffline()).catch(() => {});
appReady = prefs.locale === 'en'
  ? applyRoute()
  : loadToolTitles(prefs.locale).catch(() => {}).then(() => applyRoute());
