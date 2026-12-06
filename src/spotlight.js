const alphabet = ['#', ...Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i))];
const INITIAL_SEARCH_CAP = 90;
let activeDialog = null;

function initialOf(title) {
  const clean = String(title ?? '').trim().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const ch = clean[0] ?? '';
  return /^[A-Za-z]$/.test(ch) ? ch.toUpperCase() : '#';
}

function scoreEntry(entry, phrase, terms) {
  if (!terms.every(term => entry.haystack.includes(term))) return 0;
  let termHits = 0;
  for (let i = 0; i < terms.length; i++) {
    if (entry.titleLower.includes(terms[i])) termHits++;
  }
  return 1
    + (entry.titleLower === phrase ? 8 : 0)
    + (entry.titleLower.startsWith(phrase) ? 4 : 0)
    + termHits * 2;
}

export function isSpotlightOpen() {
  return Boolean(activeDialog?.isConnected && activeDialog.open);
}

export function closeSpotlight() {
  activeDialog?.close();
}

export function openSpotlight(ctx) {
  if (isSpotlightOpen()) {
    closeSpotlight();
    return;
  }

  const {
    app, tools, prefs, displayTitle, categoryLabel, canonicalCategory,
    memberships, routePath, icon, escape, toolIconSpec, go,
  } = ctx;

  const opener = document.activeElement;
  const dialog = document.createElement('dialog');
  dialog.className = 'spotlight-dialog';
  dialog.setAttribute('aria-label', 'Tool spotlight search');
  activeDialog = dialog;

  // Pre-index and pre-render card HTML once for zero-jank search & instant view switches
  const entries = tools.map(tool => {
    const title = displayTitle(tool);
    const titleLower = title.toLowerCase();
    const initial = initialOf(title);
    const cats = memberships(tool);
    const cat = categoryLabel(canonicalCategory(tool.category));
    const haystack = [
      titleLower,
      (tool.title || '').toLowerCase(),
      tool.id.toLowerCase(),
      ...cats.map(c => c.toLowerCase()),
      ...cats.map(c => categoryLabel(c).toLowerCase()),
      (tool.shortDescription || '').toLowerCase(),
      (tool.description || '').toLowerCase(),
      ...(tool.accept ?? []).map(a => a.toLowerCase()),
      (tool.keywords || '').toLowerCase(),
    ].join(' ');
    const spec = toolIconSpec ? toolIconSpec(tool, 18) : null;
    const iconCls = spec ? `tone-${spec.tone}` : 'tone-emerald';
    const iconSvg = spec ? spec.svg : icon('utility', 18);
    const cardInner = `<span class="tool-icon ${iconCls}">${iconSvg}</span><span class="spotlight-item-copy"><strong dir="auto">${escape(title)}</strong><span>${escape(cat)}</span></span>`;
    return { tool, id: tool.id, href: routePath('tool', tool.id), title, titleLower, initial, haystack, cardInner };
  });

  const sortedAsc = [...entries].sort((a, b) => a.title.localeCompare(b.title, prefs.locale));
  const sortedDesc = [...sortedAsc].reverse();

  let query = '';
  let letterFilter = '';
  let sortAsc = true;
  let activeIndex = 0;
  let navigated = false;
  let showAllSearchMatches = false;
  let currentSpyLetter = sortedAsc[0]?.initial || 'A';

  dialog.innerHTML = `
    <header class="spotlight-header">
      ${icon('search', 18)}
      <input type="search" class="spotlight-input" placeholder="Search ${tools.length} tools…" aria-label="Search tools" autocomplete="off" spellcheck="false">
      <div class="spotlight-meta">
        <span class="spotlight-count" aria-live="polite"></span>
        <button type="button" class="spotlight-sort-btn" data-spot-sort aria-label="Toggle alphabetical sort">A → Z</button>
        <button type="button" class="icon-button spotlight-close" data-spot-close aria-label="Close spotlight" data-tooltip="Close" data-tooltip-kbd="Esc" data-tooltip-side="bottom">${icon('x', 16)}</button>
      </div>
    </header>
    <div class="spotlight-alpha" role="group" aria-label="Browse tools by letter"></div>
    <div class="spotlight-body">
      <div class="spotlight-view-all"></div>
      <div class="spotlight-view-search" hidden></div>
    </div>
    <footer class="spotlight-footer">
      <a class="spotlight-all-link" href="/tools/" data-spot-all>Open full catalog →</a>
    </footer>`;

  const inputEl = dialog.querySelector('.spotlight-input');
  const countEl = dialog.querySelector('.spotlight-count');
  const sortBtn = dialog.querySelector('[data-spot-sort]');
  const closeBtn = dialog.querySelector('[data-spot-close]');
  const alphaEl = dialog.querySelector('.spotlight-alpha');
  const bodyEl = dialog.querySelector('.spotlight-body');
  const allViewEl = dialog.querySelector('.spotlight-view-all');
  const searchViewEl = dialog.querySelector('.spotlight-view-search');
  const allLink = dialog.querySelector('[data-spot-all]');

  // Build alphabet pill buttons once and reuse in-place (zero churn during typing/scroll)
  const letterButtons = new Map();
  const buildAlphaStrip = () => {
    const frag = document.createDocumentFragment();
    const allBtn = document.createElement('button');
    allBtn.type = 'button';
    allBtn.className = 'spotlight-letter';
    allBtn.dataset.spotLetter = '';
    allBtn.textContent = 'All';
    letterButtons.set('', allBtn);
    frag.append(allBtn);

    for (const ch of alphabet) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'spotlight-letter';
      btn.dataset.spotLetter = ch;
      btn.textContent = ch;
      letterButtons.set(ch, btn);
      frag.append(btn);
    }
    alphaEl.append(frag);
  };
  buildAlphaStrip();

  function activeList() {
    return sortAsc ? sortedAsc : sortedDesc;
  }

  function cardHtml(entry, idx) {
    return `<a class="spotlight-item" href="${escape(entry.href)}" data-tool-id="${escape(entry.id)}" data-idx="${idx}" data-active="${idx === activeIndex ? 'true' : 'false'}">${entry.cardInner}</a>`;
  }

  function renderAllView() {
    const list = activeList();
    const groups = [];
    for (const entry of list) {
      if (!groups.length || groups.at(-1)[0] !== entry.initial) groups.push([entry.initial, []]);
      groups.at(-1)[1].push(entry);
    }
    let idx = 0;
    allViewEl.innerHTML = groups.map(([ch, groupEntries]) => {
      const cards = groupEntries.map(e => cardHtml(e, idx++)).join('');
      return `<section class="spotlight-group" data-group-letter="${escape(ch)}" aria-label="Letter ${escape(ch)}">
        <div class="spotlight-group-head"><span>${escape(ch)}</span><span>${groupEntries.length}</span></div>
        <div class="spotlight-grid">${cards}</div>
      </section>`;
    }).join('');
    currentSpyLetter = groups[0]?.[0] || '';
  }

  function syncAlphaHighlights(countsMap, highlightedLetter, mode) {
    for (const [ch, btn] of letterButtons) {
      if (ch === '') {
        btn.disabled = false;
        const pressed = mode === 'search' ? !letterFilter : false;
        btn.setAttribute('aria-pressed', String(pressed));
        btn.dataset.current = 'false';
      } else {
        const count = countsMap.get(ch) ?? 0;
        btn.disabled = count === 0;
        if (mode === 'search') {
          btn.setAttribute('aria-pressed', String(letterFilter === ch));
          btn.dataset.current = 'false';
        } else {
          const isCurrent = highlightedLetter === ch;
          btn.setAttribute('aria-pressed', String(isCurrent));
          btn.dataset.current = String(isCurrent);
        }
      }
    }
  }

  const allCounts = new Map();
  for (const e of sortedAsc) allCounts.set(e.initial, (allCounts.get(e.initial) ?? 0) + 1);

  function updateScrollSpy() {
    if (query.trim()) return;
    const sections = allViewEl.querySelectorAll('.spotlight-group');
    if (!sections.length) return;
    const cutoff = bodyEl.scrollTop + 44;
    let current = sections[0].dataset.groupLetter || '';
    for (let i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= cutoff) current = sections[i].dataset.groupLetter || current;
      else break;
    }
    if (current !== currentSpyLetter) {
      currentSpyLetter = current;
      syncAlphaHighlights(allCounts, currentSpyLetter, 'scroll');
      const activeBtn = letterButtons.get(currentSpyLetter);
      if (activeBtn && alphaEl.scrollWidth > alphaEl.clientWidth) {
        activeBtn.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    }
  }

  let spyRaf = 0;
  bodyEl.addEventListener('scroll', () => {
    if (spyRaf || query.trim()) return;
    spyRaf = requestAnimationFrame(() => {
      spyRaf = 0;
      updateScrollSpy();
    });
  }, { passive: true });

  function currentContainer() {
    return query.trim() ? searchViewEl : allViewEl;
  }

  function setActiveIndex(nextIdx) {
    const items = currentContainer().querySelectorAll('.spotlight-item');
    if (!items.length) return;
    activeIndex = Math.max(0, Math.min(items.length - 1, nextIdx));
    for (let i = 0; i < items.length; i++) {
      items[i].dataset.active = i === activeIndex ? 'true' : 'false';
    }
    items[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }

  function renderView() {
    const phrase = query.trim().toLowerCase();
    sortBtn.textContent = sortAsc ? 'A → Z' : 'Z → A';

    if (!phrase) {
      allViewEl.hidden = false;
      searchViewEl.hidden = true;
      searchViewEl.replaceChildren();
      countEl.textContent = `${entries.length} tools`;
      syncAlphaHighlights(allCounts, currentSpyLetter, 'scroll');
      return;
    }

    allViewEl.hidden = true;
    searchViewEl.hidden = false;

    const terms = phrase.split(/\s+/);
    const ranked = [];
    for (const entry of activeList()) {
      const rank = scoreEntry(entry, phrase, terms);
      if (rank > 0) ranked.push({ entry, rank });
    }
    ranked.sort((a, b) => b.rank - a.rank);

    const searchCounts = new Map();
    for (let i = 0; i < ranked.length; i++) {
      const ch = ranked[i].entry.initial;
      searchCounts.set(ch, (searchCounts.get(ch) ?? 0) + 1);
    }

    if (letterFilter && !searchCounts.has(letterFilter)) letterFilter = '';
    const filtered = letterFilter
      ? ranked.filter(item => item.entry.initial === letterFilter).map(item => item.entry)
      : ranked.map(item => item.entry);

    syncAlphaHighlights(searchCounts, '', 'search');
    countEl.textContent = `${filtered.length} ${filtered.length === 1 ? 'tool' : 'tools'}`;

    if (!filtered.length) {
      activeIndex = -1;
      searchViewEl.innerHTML = `<p class="empty">No tools match “${escape(query)}”.</p>`;
      return;
    }

    activeIndex = 0;
    const limit = showAllSearchMatches ? filtered.length : Math.min(filtered.length, INITIAL_SEARCH_CAP);
    const visible = filtered.slice(0, limit);
    const moreCount = filtered.length - visible.length;

    searchViewEl.innerHTML = `<div class="spotlight-grid">${visible.map((e, i) => cardHtml(e, i)).join('')}</div>${moreCount > 0 ? `<div class="spotlight-more-row"><button type="button" class="button spotlight-more-btn" data-spot-more>Show all ${filtered.length} matches</button></div>` : ''}`;
    bodyEl.scrollTop = 0;
  }

  function gridColumnCount() {
    const grid = currentContainer().querySelector('.spotlight-grid');
    if (!grid) return 3;
    return Math.max(1, getComputedStyle(grid).gridTemplateColumns.split(/\s+/).length);
  }

  function openSelected(id) {
    if (!id) return;
    navigated = true;
    dialog.close();
    go('tool', id);
  }

  inputEl.addEventListener('input', () => {
    query = inputEl.value;
    letterFilter = '';
    showAllSearchMatches = false;
    activeIndex = 0;
    renderView();
  });

  sortBtn.addEventListener('click', () => {
    sortAsc = !sortAsc;
    activeIndex = 0;
    renderAllView();
    if (!query.trim()) bodyEl.scrollTop = 0;
    renderView();
    if (!query.trim()) updateScrollSpy();
  });

  closeBtn.addEventListener('click', () => dialog.close());

  alphaEl.addEventListener('click', event => {
    const btn = event.target.closest('[data-spot-letter]');
    if (!btn || btn.disabled) return;
    const ch = btn.dataset.spotLetter || '';
    if (!query.trim()) {
      if (ch === '') {
        bodyEl.scrollTo({ top: 0, behavior: 'smooth' });
        currentSpyLetter = sortedAsc[0]?.initial || 'A';
        syncAlphaHighlights(allCounts, currentSpyLetter, 'scroll');
      } else {
        const target = allViewEl.querySelector(`.spotlight-group[data-group-letter="${CSS.escape(ch)}"]`);
        if (target) {
          bodyEl.scrollTo({ top: Math.max(0, target.offsetTop - 8), behavior: 'smooth' });
          currentSpyLetter = ch;
          syncAlphaHighlights(allCounts, ch, 'scroll');
        }
      }
      inputEl.focus({ preventScroll: true });
      return;
    }
    letterFilter = letterFilter === ch ? '' : ch;
    showAllSearchMatches = false;
    activeIndex = 0;
    renderView();
    inputEl.focus({ preventScroll: true });
  });

  bodyEl.addEventListener('click', event => {
    const more = event.target.closest('[data-spot-more]');
    if (more) {
      showAllSearchMatches = true;
      renderView();
      return;
    }
    const item = event.target.closest('.spotlight-item');
    if (!item || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    openSelected(item.dataset.toolId);
  });

  allLink.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigated = true;
    dialog.close();
    go('tools', '');
  });

  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });

  dialog.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      dialog.close();
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      event.stopPropagation();
      dialog.close();
      return;
    }
    if (event.key === 'Tab') {
      const stops = [...dialog.querySelectorAll('button:not(:disabled), input:not(:disabled), a[href]')].filter(n => n.getClientRects().length);
      if (stops.length) {
        const first = stops[0];
        const last = stops.at(-1);
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
      return;
    }
    const items = currentContainer().querySelectorAll('.spotlight-item');
    if (!items.length) return;
    if (document.activeElement?.closest('.spotlight-alpha')) return;

    const cols = gridColumnCount();
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveIndex(activeIndex + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveIndex(activeIndex - 1);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex(activeIndex + cols);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex(activeIndex - cols);
    } else if (event.key === 'Enter' && (document.activeElement === inputEl || document.activeElement === bodyEl || document.activeElement?.classList.contains('spotlight-item'))) {
      const chosen = items[activeIndex];
      if (chosen) {
        event.preventDefault();
        openSelected(chosen.dataset.toolId);
      }
    }
  });

  dialog.addEventListener('close', () => {
    if (spyRaf) cancelAnimationFrame(spyRaf);
    if (activeDialog === dialog) activeDialog = null;
    dialog.remove();
    if (!navigated && opener?.isConnected && opener.getClientRects().length) {
      opener.focus({ preventScroll: true });
    }
  }, { once: true });

  renderAllView();
  renderView();
  app.append(dialog);
  dialog.showModal();
  inputEl.focus();
}
