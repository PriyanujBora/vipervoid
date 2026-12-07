const MCP_SNIPPET = JSON.stringify({
  mcpServers: {
    vipervoid: {
      command: 'npx',
      args: ['-y', 'vipervoid', 'mcp']
    }
  }
}, null, 2);

export function settingsTemplate({
  inDialog,
  prefs,
  languages,
  savedFiles,
  storageMessage,
  files,
  input,
  output,
  offlineHtml,
  t,
  title,
  icon,
  escape
}) {
  const heading = inDialog
    ? `<header class="settings-dialog-header"><h2 tabindex="-1" id="settings-dialog-title">${escape(t('settings'))}</h2><button class="icon-button" data-action="close-settings" aria-label="Close settings" data-tooltip="Close settings" data-tooltip-kbd="Esc" data-tooltip-side="bottom">${icon('x')}</button></header>`
    : title(t('settings'), 'Manage appearance, local AI agent connections, offline caching, and device storage.');

  return `<div class="page settings-page">${heading}
    <div class="settings-grid">
      <section class="settings-panel">
        <div class="panel-head"><h2>Appearance &amp; Language</h2><span class="panel-tag">Interface</span></div>
        <label class="input-label">${escape(t('settingsTheme'))}<select id="theme">${[['light', 'light'], ['dark', 'dark'], ['system', 'system']].map(([key, label]) => `<option value="${key}" ${prefs.theme === key ? 'selected' : ''}>${escape(t(label))}</option>`).join('')}</select></label>
        <label class="input-label">${escape(t('language'))}<select id="language">${Object.entries(languages).map(([locale, label]) => `<option value="${locale}" lang="${locale}" ${prefs.locale === locale ? 'selected' : ''}>${label}</option>`).join('')}</select></label>
        <p lang="en">Tool titles and common actions are localized across 8 languages. Detailed technical docs remain in English.</p>
      </section>
      <section class="settings-panel">
        <div class="panel-head"><h2>Agents &amp; CLI</h2><span class="panel-tag">MCP + Node</span></div>
        <p>Connect Claude Desktop, Cursor, OpenCode, or Gemini CLI directly to the 4-tool vipervoid local MCP server (~770 tokens upfront, zero cloud uploads).</p>
        <div class="cli-row"><code>npx vipervoid mcp</code><button type="button" class="button" data-action="copy-text" data-copy="npx vipervoid mcp" data-tooltip="Copy MCP command">${icon('copy', 15)} Copy</button></div>
        <a class="back-link" href="/agents/" data-nav="agents" data-tooltip="Open full MCP &amp; CLI setup guide">Open full agent setup guide ${icon('arrow', 14)}</a>
      </section>
      <section class="settings-panel">
        <div class="panel-head"><h2>Workspace &amp; History</h2><span class="panel-tag">Browser</span></div>
        <label class="check-label"><input id="remember" type="checkbox" ${prefs.remember ? 'checked' : ''}> Remember recently used tools</label>
        <button class="button" data-action="clear-recent" data-tooltip="Erase recent tool list" ${prefs.recent.length ? '' : 'disabled'}>Clear recent tools</button>
        <label class="input-label">Save recent files<select id="file-retention"><option value="off" ${prefs.fileRetention === 'off' ? 'selected' : ''}>Off</option><option value="metadata" ${prefs.fileRetention === 'metadata' ? 'selected' : ''}>Names, formats and sizes</option><option value="copies" ${prefs.fileRetention === 'copies' ? 'selected' : ''}>Names and reopenable copies</option></select></label>
        <p>Stores up to 12 recent files locally (copies capped at 32 MiB). Larger files retain metadata only.</p>
        <button class="button" data-action="clear-files" data-tooltip="Erase locally stored file history" ${savedFiles.length ? '' : 'disabled'}>Clear recent files</button>${storageMessage ? `<p role="status">${escape(storageMessage)}</p>` : ''}
      </section>
      <section class="settings-panel">
        <div class="panel-head"><h2>Offline &amp; Device</h2><span class="panel-tag">${navigator.onLine ? 'Online' : 'Offline'}</span></div>
        <p>${navigator.onLine ? 'Connected' : 'Offline'} · ${window.isSecureContext ? 'Secure context ready' : 'Limited clipboard and device APIs on insecure HTTP'}</p>
        <div class="offline-device">${offlineHtml}</div>
      </section>
      <section class="settings-panel settings-panel-wide">
        <div class="panel-head"><h2>Privacy &amp; Data</h2><span class="panel-tag">100% On-device</span></div>
        <p>Files, text, invoices, and PDFs never leave your device. The shared queue clears on reload. Invoice Maker saves drafts/templates locally and PDF Editor stores recovery data locally until erased.</p>
        <div class="button-row"><button class="button" data-action="clear-input" data-tooltip="Reset active files, text and result" ${files.length || input || output ? '' : 'disabled'}>Clear current input and result</button><button class="button" data-action="clear-local" data-tooltip="Wipe all saved local vipervoid data">Clear all local data</button></div>
      </section>
    </div></div>`;
}

export function agentsPageTemplate({ title, icon, escape }) {
  return `<div class="page settings-page agents-page">${title('Agents, MCP & CLI', 'Give coding agents access to all 542 vipervoid local utilities using 4 progressive-disclosure tools (~770 tokens upfront).')}
    <section class="settings-panel">
      <div class="panel-head"><h2>1. Model Context Protocol (4 Tools)</h2><span class="panel-tag">stdio &amp; HTTP</span></div>
      <p>Instead of flooding agent context with 542 separate JSON schemas (~110k+ tokens), vipervoid exposes only <code>find_tools</code>, <code>describe_tools</code>, <code>run_tool</code>, and <code>run_pipeline</code>.</p>
      <pre class="code-card">${escape(MCP_SNIPPET)}</pre>
      <div class="button-row">
        <button type="button" class="button primary" data-action="copy-text" data-copy="${escape(MCP_SNIPPET)}" data-tooltip="Copy MCP configuration JSON">${icon('copy', 15)} Copy MCP JSON</button>
        <button type="button" class="button" data-action="copy-text" data-copy="vipervoid mcp --http --port 4318" data-tooltip="Copy HTTP MCP server command">${icon('terminal', 15)} Copy HTTP server command</button>
      </div>
    </section>
    <section class="settings-panel">
      <div class="panel-head"><h2>2. Local CLI</h2><span class="panel-tag">507 Node tools</span></div>
      <p>Agents with shell access can discover schemas cleanly and write binary artifacts directly to disk without base64 overhead:</p>
      <pre class="code-card">vipervoid find "svg png" --limit 5
vipervoid info svg-to-png --json
vipervoid run svg-to-png --file icon.svg --out icon.png --opt scale=2
echo "Hello vipervoid world" | vipervoid run slug-generator --json</pre>
    </section>
    <section class="settings-panel">
      <div class="panel-head"><h2>3. Discovery Manifests</h2><span class="panel-tag">RFC 8615</span></div>
      <p>Standard discovery endpoints published alongside static pages:</p>
      <div class="button-row">
        <a class="button" href="/.well-known/agent-skills/index.json" target="_blank" rel="noreferrer" data-tooltip="Open Agent Skills JSON index">Agent Skills Index ${icon('upRight', 15)}</a>
        <a class="button" href="/llms.txt" target="_blank" rel="noreferrer" data-tooltip="Open vipervoid llms.txt overview">llms.txt ${icon('upRight', 15)}</a>
      </div>
    </section>
  </div>`;
}

const inputFilterLabels = { all: 'anyInput', files: 'files', text: 'pastedText', none: 'fieldsOnly' };
const sortOrderLabels = { default: 'defaultSort', recent: 'recent', ascending: 'az', descending: 'za' };
const alphabet = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));

function matchesInputFor(tool, filter, { usesFiles, usesText }) {
  if (filter === 'files') return usesFiles(tool);
  if (filter === 'text') return usesText(tool);
  if (filter === 'none') return !usesFiles(tool) && !usesText(tool);
  return true;
}

function sortedTools(list, ctx) {
  const { sortOrder, prefs, displayTitle } = ctx;
  if (sortOrder === 'ascending') return [...list].sort((a, b) => displayTitle(a).localeCompare(displayTitle(b), prefs.locale));
  if (sortOrder === 'descending') return [...list].sort((a, b) => displayTitle(b).localeCompare(displayTitle(a), prefs.locale));
  if (sortOrder === 'recent') {
    const position = new Map(prefs.recent.map((id, index) => [id, index]));
    const unvisited = position.size;
    return [...list].sort((a, b) => (position.get(a.id) ?? unvisited) - (position.get(b.id) ?? unvisited));
  }
  return list;
}

function searchTools(list, ctx) {
  const { query, displayTitle, memberships, categoryLabel } = ctx;
  const phrase = query.trim().toLowerCase();
  if (!phrase) return list;
  const terms = phrase.split(/\s+/);
  return list.map(tool => {
    const title = displayTitle(tool).toLowerCase();
    const haystack = [title, tool.title, tool.id, ...memberships(tool), ...memberships(tool).map(categoryLabel), tool.description, ...(tool.accept ?? []), tool.keywords].join(' ').toLowerCase();
    if (!terms.every(term => haystack.includes(term))) return { tool, rank: 0 };
    return { tool, rank: 1 + (title === phrase ? 8 : 0) + (title.startsWith(phrase) ? 4 : 0) + terms.filter(term => title.includes(term)).length * 2 };
  }).filter(entry => entry.rank).sort((a, b) => b.rank - a.rank).map(entry => entry.tool);
}

function toolInitial(tool, displayTitle) {
  const clean = displayTitle(tool).trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const first = clean[0] ?? '';
  return /^[A-Za-z]$/.test(first) ? first.toUpperCase() : '#';
}

function catalogBase(ctx) {
  const { state, prefs, named, tools, memberships, inputFilter } = ctx;
  const favorited = state.view === 'favorites';
  const recent = state.view === 'recent';
  const list = favorited || recent ? (favorited ? prefs.favorites : prefs.recent).map(id => named.get(id)) : tools.filter(tool => !state.category || memberships(tool).includes(state.category));
  return searchTools(list.filter(tool => matchesInputFor(tool, inputFilter, ctx)), ctx);
}

function alphaIndex(scoped, ctx) {
  const { state, letterFilter, displayTitle } = ctx;
  if (state.view !== 'tools') return '';
  const counts = new Map();
  for (const tool of scoped) {
    const initial = toolInitial(tool, displayTitle);
    counts.set(initial, (counts.get(initial) ?? 0) + 1);
  }
  const letters = counts.has('#') ? ['#', ...alphabet] : alphabet;
  return `<div id="alpha-index" class="alpha-index" role="group" aria-label="Browse tools by letter"><button type="button" class="alpha-button alpha-all" data-action="letter" data-letter="" aria-pressed="${!letterFilter}" data-tooltip="All letters · ${scoped.length} ${scoped.length === 1 ? 'tool' : 'tools'}">All</button>${letters.map(letter => {
    const count = counts.get(letter) ?? 0;
    const pressed = letterFilter === letter;
    return `<button type="button" class="alpha-button" data-action="letter" data-letter="${letter}" aria-pressed="${pressed}" ${count ? '' : 'disabled'} data-tooltip="${letter} · ${count} ${count === 1 ? 'tool' : 'tools'}">${letter}</button>`;
  }).join('')}</div>`;
}

function alphaSections(list, ctx) {
  const { displayTitle, escape, tiles } = ctx;
  const groups = [];
  for (const tool of list) {
    const letter = toolInitial(tool, displayTitle);
    if (!groups.length || groups.at(-1)[0] !== letter) groups.push([letter, [tool]]);
    else groups.at(-1)[1].push(tool);
  }
  return groups.map(([letter, entries]) => `<section class="tool-section alpha-section"><div class="section-heading"><h2>${escape(letter)}</h2><span class="alpha-count">${entries.length} ${entries.length === 1 ? 'tool' : 'tools'}</span></div>${tiles(entries, '')}</section>`).join('');
}

function catalogRows(scoped, ctx) {
  const { state, sortOrder, letterFilter, query, prefs, categories, displayTitle, memberships, categoryLabel, tiles, t } = ctx;
  const favorited = state.view === 'favorites';
  const recent = state.view === 'recent';
  if (state.view === 'tools' && letterFilter) {
    const filtered = scoped.filter(tool => toolInitial(tool, displayTitle) === letterFilter);
    const ordered = sortOrder === 'default'
      ? [...filtered].sort((a, b) => displayTitle(a).localeCompare(displayTitle(b), prefs.locale))
      : sortedTools(filtered, ctx);
    return ordered.length ? alphaSections(ordered, ctx) : tiles([], t('noMatch'));
  }
  const matches = sortedTools(scoped, ctx);
  if (state.view === 'tools' && !favorited && !recent && (sortOrder === 'ascending' || sortOrder === 'descending')) {
    return matches.length ? alphaSections(matches, ctx) : tiles([], query ? t('searchEmpty') : t('noMatch'));
  }
  if (favorited || recent || query.trim() || state.category || sortOrder !== 'default') {
    const message = query ? t('searchEmpty') : favorited ? 'Star a tool to keep it here.' : recent ? 'Tools you run will appear here.' : t('noMatch');
    return tiles(matches, message);
  }
  const groups = categories.map(category => [category, matches.filter(tool => memberships(tool).includes(category))]).filter(([, entries]) => entries.length);
  return groups.length ? groups.map(([category, entries]) => `<section class="tool-section"><div class="section-heading"><h2>${ctx.escape(categoryLabel(category))}</h2></div>${tiles(entries, '')}</section>`).join('') : tiles([], 'No tools accept that input type in this category.');
}

function activeSecondaryFilterCount({ inputFilter, sortOrder, letterFilter }) {
  return (inputFilter !== 'all' ? 1 : 0) + (sortOrder !== 'default' ? 1 : 0) + (letterFilter ? 1 : 0);
}

function activeChipsHtml(ctx) {
  const { inputFilter, sortOrder, letterFilter, t, icon, escape } = ctx;
  const chips = [];
  if (inputFilter !== 'all') {
    chips.push(`<button type="button" class="filter-chip" data-action="clear-input-filter" data-tooltip="Clear input type filter"><span>${escape(t('inputType'))}: ${escape(t(inputFilterLabels[inputFilter]))}</span><span class="chip-x" aria-hidden="true">${icon('x', 13)}</span></button>`);
  }
  if (sortOrder !== 'default') {
    chips.push(`<button type="button" class="filter-chip" data-action="clear-sort" data-tooltip="Reset sort order"><span>${escape(t('sort'))}: ${escape(t(sortOrderLabels[sortOrder]))}</span><span class="chip-x" aria-hidden="true">${icon('x', 13)}</span></button>`);
  }
  if (letterFilter) {
    chips.push(`<button type="button" class="filter-chip" data-action="letter" data-letter="${escape(letterFilter)}" data-tooltip="Show all letters"><span>Starts with ${escape(letterFilter)}</span><span class="chip-x" aria-hidden="true">${icon('x', 13)}</span></button>`);
  }
  if (activeSecondaryFilterCount(ctx) > 1) {
    chips.push(`<button type="button" class="filter-clear-all" data-action="clear-filters" data-tooltip="Clear all active filters">Clear all</button>`);
  }
  return chips.length ? `<div id="active-filters" class="active-filters">${chips.join('')}</div>` : '<div id="active-filters" class="active-filters" hidden></div>';
}

function recentFilePanel({ prefs, savedFiles, storageMessage, categoryIcon, formatSize, t, icon, escape }) {
  if (prefs.fileRetention === 'off') return '';
  const rows = savedFiles.map(file => `<li><span class="file-list-icon">${icon(categoryIcon(file.mime), 17)}</span><div><strong>${escape(file.name)}</strong><small>${formatSize(file.size)} · ${file.hasCopy ? 'Copy saved' : 'Name and size saved'}</small></div><div class="file-buttons"><button class="button" data-action="reopen" data-index="${file.id}" data-tooltip="${file.hasCopy ? 'Open saved local copy' : 'Select file to reopen'}">${file.hasCopy ? 'Reopen' : 'Choose file'}</button><button class="icon-button" data-action="forget" data-index="${file.id}" aria-label="Forget ${escape(file.name)}" data-tooltip="Remove from recent files">${icon('x', 16)}</button></div></li>`).join('');
  return `<section class="tool-section"><div class="section-heading"><h2>${escape(t('recentFiles'))}</h2></div>${storageMessage ? `<p class="inline-error" role="status">${escape(storageMessage)}</p>` : ''}${rows ? `<ul class="file-list">${rows}</ul>` : '<p class="empty">Files you choose will appear here.</p>'}</section>`;
}

export function renderCatalog(ctx) {
  const { state, named, pageInfo, prefs, query, inputFilter, sortOrder, categories, tools, memberships, categoryLabel, categoryIcon, routePath, title, t, icon, escape } = ctx;
  const info = {
    tools: [state.category ? categoryLabel(state.category) : t('allTools'), state.view === 'tools' ? pageInfo(state, named).description : ''],
    favorites: [t('favorites'), ''],
    recent: [t('recent'), prefs.remember ? '' : 'Recent tool history is off in Settings.'],
  }[state.view];
  const scoped = catalogBase(ctx);
  const activeCategory = state.category || '';
  const categoryBar = state.view === 'tools'
    ? `<div class="category-bar" role="navigation" aria-label="${escape(t('categories'))}">${[['', t('allTools'), 'grid'], ...categories.map(category => [category, categoryLabel(category), categoryIcon(category)])].map(([key, label, glyph]) => {
      const catCount = key ? tools.filter(tool => memberships(tool).includes(key)).length : tools.length;
      return `<a class="cat-pill" href="${escape(routePath('tools', key))}" ${activeCategory === key ? 'aria-current="page"' : ''} data-nav="tools" data-id="${escape(key)}" data-tooltip="${escape(label)} · ${catCount} ${catCount === 1 ? 'tool' : 'tools'}" data-tooltip-side="bottom">${icon(glyph, 16)}<span>${escape(label)}</span></a>`;
    }).join('')}</div>`
    : '';
  return `<div class="page catalog-page">${title(...info)}
    <div class="catalog-search-row">
      <label class="search-field">${icon('search', 19)}<input type="search" id="catalog-query" aria-label="${escape(t('find'))}" placeholder="${escape(t('find'))}" value="${escape(query)}"></label>
    </div>
    <div class="catalog-controls">
      <label class="input-label">${escape(t('inputType'))}<select id="input-filter">${[['all','anyInput'],['files','files'],['text','pastedText'],['none','fieldsOnly']].map(([key, label]) => `<option value="${key}" ${key === inputFilter ? 'selected' : ''}>${escape(t(label))}</option>`).join('')}</select></label>
      <label class="input-label">${escape(t('sort'))}<select id="sort-order">${[['default','defaultSort'],['recent','recent'],['ascending','az'],['descending','za']].map(([key, label]) => `<option value="${key}" ${key === sortOrder ? 'selected' : ''}>${escape(t(label))}</option>`).join('')}</select></label>
    </div>
    ${categoryBar}
    ${activeChipsHtml(ctx)}
    ${state.view === 'tools' ? alphaIndex(scoped, ctx) : ''}
    ${state.view === 'recent' ? recentFilePanel(ctx) : ''}<div id="catalog-results">${catalogRows(scoped, ctx)}</div></div>`;
}

export function renderCatalogUpdate(ctx) {
  const { app } = ctx;
  const scoped = catalogBase(ctx);
  const alpha = app.querySelector('#alpha-index');
  if (alpha) alpha.outerHTML = alphaIndex(scoped, ctx);
  const chipWrap = app.querySelector('#active-filters');
  if (chipWrap) chipWrap.outerHTML = activeChipsHtml(ctx);
  const results = app.querySelector('#catalog-results');
  if (results) results.innerHTML = catalogRows(scoped, ctx);
}

export async function runClearLocalData({
  clearEditor, prefs, preferences, hasSavedFiles, clearSavedFiles,
  loadRetention, writeFileHistory, clearWorkspace, applyPreferences, render, refreshSettings, toast,
}) {
  if (!window.confirm('Clear saved settings, favorites, history, invoice templates and drafts, PDF recovery data and signatures, and workspace inputs from this device?')) return;
  try {
    clearEditor();
    const [{ clearInvoiceWorkspace }, { clearPdfEditorStorage }] = await Promise.all([
      import('../integrations/invoice/workspace.js'),
      import('../integrations/pdf/clear-storage.js'),
    ]);
    await Promise.all([clearInvoiceWorkspace(), clearPdfEditorStorage()]);
    if (prefs.fileRetention !== 'off' || hasSavedFiles()) {
      const { clearFiles } = await loadRetention();
      await writeFileHistory(clearFiles);
    }
    try {
      localStorage.removeItem('vipervoid.preferences');
      localStorage.removeItem('vise.preferences');
      localStorage.removeItem('jellykit.preferences');
    } catch { /* Preferences remain in memory only. */ }
    Object.assign(prefs, preferences());
    clearSavedFiles();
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
