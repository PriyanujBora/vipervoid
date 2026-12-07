let nextUid = 0;

const PREVIEWABLE_IMAGE = /^image\/(png|jpe?g|webp|gif|bmp|avif|svg\+xml|x-icon|vnd\.microsoft\.icon)$/i;

/**
 * Format metadata summary (extension, size, dimensions, page count) for a queued file entry.
 */
export function formatMetadata(entry, formatSize) {
  const dims = entry.width && entry.height ? ` · ${entry.width}×${entry.height}` : '';
  const pages = entry.pages ? ` · ${entry.pages} ${entry.pages === 1 ? 'page' : 'pages'}` : '';
  return `${(entry.extension || 'Unknown').toUpperCase()} · ${formatSize(entry.file.size)}${dims}${pages}`;
}

/**
 * Assign stable UIDs and create object URLs for previewable images, probing natural dimensions asynchronously.
 */
export function prepareEntries(entries, onDimensions) {
  for (const entry of entries) {
    entry.uid = ++nextUid;
    if (!PREVIEWABLE_IMAGE.test(entry.mime)) continue;
    try {
      entry.previewUrl = URL.createObjectURL(entry.file);
    } catch {
      continue;
    }
    const probe = new Image();
    probe.onload = () => {
      if (probe.naturalWidth && probe.naturalHeight) {
        entry.width = probe.naturalWidth;
        entry.height = probe.naturalHeight;
        onDimensions?.(entry);
      }
    };
    probe.src = entry.previewUrl;
  }
}

/**
 * Revoke preview object URLs for removed or cleared entries.
 */
export function revokeEntries(entries) {
  for (const entry of entries || []) {
    if (!entry?.previewUrl) continue;
    try {
      URL.revokeObjectURL(entry.previewUrl);
    } catch {
      // Ignore already-revoked URLs.
    }
    entry.previewUrl = '';
  }
}

/**
 * Render the selected file list HTML with inline image thumbnails and optional reorder buttons.
 */
export function renderFileList({ list, files, reorder, prefs, t, icon, categoryIcon, formatSize, escape }) {
  if (!list.length) return '';
  return `<ul class="file-list" aria-label="Selected files">${list.map((entry, index) => {
    const fileIndex = files.indexOf(entry);
    const filename = escape(entry.file.name);
    const meta = escape(formatMetadata(entry, formatSize));
    const order = reorder && list.length > 1 ? [
      ['up', index - 1, 'earlier'], ['down', index + 1, 'later'],
    ].map(([direction, destination, position]) => {
      const targetIndex = files.indexOf(list[destination]);
      const label = prefs.locale === 'en'
        ? `Move ${filename} ${position}`
        : `${escape(t(position === 'earlier' ? 'movedEarlier' : 'movedLater'))} ${filename}`;
      return `<button type="button" class="icon-button" data-action="${direction}" data-index="${fileIndex}" data-target-index="${targetIndex}" aria-label="${label}" data-tooltip="Move ${position}" ${list[destination] ? '' : 'disabled'}>${icon(direction, 15)}</button>`;
    }).join('') : '';
    const removeBtn = `<button type="button" class="icon-button" data-action="remove" data-index="${fileIndex}" aria-label="${escape(t('remove'))} ${filename}" data-tooltip="${escape(t('remove'))}">${icon('x', 16)}</button>`;

    if (entry.previewUrl) {
      return `<li class="file-item is-image" data-file-uid="${entry.uid}">
        <button type="button" class="file-card-trigger" data-action="preview-file" data-index="${fileIndex}" aria-label="Preview ${filename}">
          <span class="file-thumb-frame">
            <img class="file-thumb" src="${escape(entry.previewUrl)}" alt="" decoding="async">
            ${reorder && list.length > 1 ? `<span class="file-page-badge" aria-hidden="true">${index + 1}</span>` : ''}
            <span class="file-thumb-zoom" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg></span>
          </span>
          <span class="file-card-copy"><strong dir="auto">${filename}</strong><small data-file-metadata="${fileIndex}">${meta}</small></span>
          <span class="file-preview-pill" aria-hidden="true">Preview</span>
        </button>
        <div class="file-buttons">${order}${removeBtn}</div>
      </li>`;
    }

    return `<li class="file-item" data-file-uid="${entry.uid}"><span class="file-list-icon">${icon(categoryIcon(entry.mime), 17)}</span><div><strong dir="auto">${filename}</strong><small data-file-metadata="${fileIndex}">${meta}</small></div><div class="file-buttons">${order}${removeBtn}</div></li>`;
  }).join('')}</ul>`;
}

/**
 * Swap two entries in the file list and play a smooth FLIP transform animation on their cards.
 */
export function animateReorder({ app, files, index, destination, action, commit }) {
  const before = new Map();
  for (const el of app.querySelectorAll('.file-list li[data-file-uid]')) {
    before.set(el.dataset.fileUid, el.getBoundingClientRect().top);
  }
  const movedUid = String(files[index]?.uid ?? '');

  [files[index], files[destination]] = [files[destination], files[index]];
  commit();

  const destinationAction = app.querySelector(`[data-action="${action}"][data-index="${destination}"]:not(:disabled)`)
    ?? app.querySelector(`[data-action="remove"][data-index="${destination}"]`);
  destinationAction?.focus({ preventScroll: true });

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  for (const el of app.querySelectorAll('.file-list li[data-file-uid]')) {
    const uid = el.dataset.fileUid;
    const oldTop = before.get(uid);
    if (oldTop === undefined) continue;
    const dy = oldTop - el.getBoundingClientRect().top;
    if (Math.abs(dy) < 0.5 || typeof el.animate !== 'function') continue;

    const isMoved = uid === movedUid;
    el.classList.add('is-reordering');
    if (isMoved) el.classList.add('is-reordered-active');

    const keyframes = isMoved
      ? [
          { transform: `translateY(${dy}px) scale(1.015)`, boxShadow: '0 12px 28px rgba(0, 0, 0, 0.28)' },
          { transform: 'translateY(0) scale(1)', boxShadow: '0 0 0 rgba(0, 0, 0, 0)' },
        ]
      : [
          { transform: `translateY(${dy}px)` },
          { transform: 'translateY(0)' },
        ];

    const anim = el.animate(keyframes, {
      duration: 280,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
    const cleanup = () => el.classList.remove('is-reordering', 'is-reordered-active');
    anim.onfinish = cleanup;
    anim.oncancel = cleanup;
  }
}

/**
 * Open a dark blackbox lightbox modal for previewable images in the queue.
 */
export function openFileLightbox({ files, index, icon, escape, formatSize, opener }) {
  const items = files.filter(entry => entry.previewUrl);
  if (!items.length) return;
  let current = Math.max(0, items.indexOf(files[index]));

  document.querySelector('.image-lightbox')?.remove();

  const dialog = document.createElement('dialog');
  dialog.className = 'image-lightbox';
  dialog.setAttribute('aria-label', 'Image preview');
  const multi = items.length > 1;

  dialog.innerHTML = `<div class="image-lightbox-shell">
    <header class="image-lightbox-bar">
      <div class="image-lightbox-meta">
        ${multi ? '<span class="image-lightbox-count"></span>' : ''}
        <strong class="image-lightbox-name" dir="auto"></strong>
        <small class="image-lightbox-sub"></small>
      </div>
      <button type="button" class="image-lightbox-close" data-lb-close aria-label="Close preview">${icon('x', 18)}</button>
    </header>
    <div class="image-lightbox-stage">
      ${multi ? '<button type="button" class="image-lightbox-nav prev" data-lb-nav="-1" aria-label="Previous image"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>' : ''}
      <figure class="image-lightbox-figure"><img class="image-lightbox-img" alt=""></figure>
      ${multi ? '<button type="button" class="image-lightbox-nav next" data-lb-nav="1" aria-label="Next image"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>' : ''}
    </div>
  </div>`;

  const countNode = dialog.querySelector('.image-lightbox-count');
  const nameNode = dialog.querySelector('.image-lightbox-name');
  const subNode = dialog.querySelector('.image-lightbox-sub');
  const imgNode = dialog.querySelector('.image-lightbox-img');
  const stageNode = dialog.querySelector('.image-lightbox-stage');
  const figureNode = dialog.querySelector('.image-lightbox-figure');

  const update = nextIndex => {
    current = ((nextIndex % items.length) + items.length) % items.length;
    const item = items[current];
    imgNode.src = item.previewUrl;
    imgNode.alt = item.file.name;
    nameNode.textContent = item.file.name;
    subNode.textContent = formatMetadata(item, formatSize);
    if (countNode) countNode.textContent = `${current + 1} / ${items.length}`;
  };

  dialog.addEventListener('click', event => {
    const closeBtn = event.target.closest('[data-lb-close]');
    if (closeBtn) {
      dialog.close();
      return;
    }
    const navBtn = event.target.closest('[data-lb-nav]');
    if (navBtn) {
      update(current + Number(navBtn.dataset.lbNav));
      return;
    }
    if (event.target === dialog || event.target === stageNode || event.target === figureNode) {
      dialog.close();
    }
  });

  dialog.addEventListener('keydown', event => {
    if (!multi) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      update(current - 1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      update(current + 1);
    }
  });

  dialog.addEventListener('close', () => {
    dialog.remove();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });

  document.body.append(dialog);
  update(current);
  dialog.showModal();
}
