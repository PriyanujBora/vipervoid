let nextUid = 0;
let activeAudio = null;
let activeAudioUid = '';
let activeAudioApp = null;

const PREVIEWABLE_IMAGE = /^image\/(png|jpe?g|webp|gif|bmp|avif|svg\+xml|x-icon|vnd\.microsoft\.icon)$/i;
const TEXT_EXT = /^(txt|md|markdown|json|csv|tsv|xml|yml|yaml|html|htm|css|js|mjs|cjs|ts|tsx|jsx|sql|log|ini|env|toml|svg)$/i;
const TEXT_MIME = /^(text\/|application\/(json|xml|yaml|x-yaml|javascript|ecmascript|sql))/i;
const EXPAND_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>';
const CHEVRON_LEFT_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg>';
const CHEVRON_RIGHT_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg>';
const PLAY_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 5v14l12-7z"/></svg>';
const PAUSE_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
const CLOSE_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>';
const COPY_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>';
const QUEUE_DRAG_MIME = 'application/x-vipervoid-queue-uid';

export function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '';
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}

export function formatMetadata(entry, formatSize) {
  const parts = [(entry.extension || 'Unknown').toUpperCase(), formatSize(entry.file.size)];
  if (entry.width && entry.height) parts.push(`${entry.width}×${entry.height}`);
  if (Number.isFinite(entry.duration) && entry.duration > 0) parts.push(formatDuration(entry.duration));
  if (entry.pages) parts.push(`${entry.pages} ${entry.pages === 1 ? 'page' : 'pages'}`);
  if (entry.lines) parts.push(`${entry.lines} ${entry.lines === 1 ? 'line' : 'lines'}`);
  if (entry.zipCount !== undefined) parts.push(`${entry.zipCount} ${entry.zipCount === 1 ? 'file' : 'files'}`);
  return parts.join(' · ');
}

function classifyPreview(entry) {
  if (PREVIEWABLE_IMAGE.test(entry.mime)) return 'image';
  if (entry.mime === 'application/pdf') return 'pdf';
  if (entry.mime.startsWith('video/')) return 'video';
  if (entry.mime.startsWith('audio/')) return 'audio';
  if (entry.mime === 'application/zip' || entry.extension === 'zip') return 'zip';
  if (TEXT_MIME.test(entry.mime) || TEXT_EXT.test(entry.extension || '')) return 'text';
  return '';
}

function blobFromCanvas(canvas, type = 'image/webp', quality = 0.78) {
  return new Promise(resolve => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else canvas.toBlob(png => resolve(png), 'image/png');
    }, type, quality);
  });
}

async function probePdfThumb(entry, onThumb) {
  if (entry.file.size > 32 * 1024 * 1024 || entry.revoked) return;
  let task;
  try {
    const [pdfjs, worker, assets] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
      import('./filetools/pdf-assets.js'),
    ]);
    if (entry.revoked) return;
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    const rawBuf = await (entry._ab ??= entry.file.arrayBuffer());
    if (entry.revoked) return;
    const data = new Uint8Array(rawBuf.slice(0));
    if (entry.revoked) return;
    task = pdfjs.getDocument({ data, isEvalSupported: false, ...assets.pdfAssets });
    const doc = await task.promise;
    if (entry.revoked) return;
    const page = await doc.getPage(1);
    const base = page.getViewport({ scale: 1 });
    const scale = Math.min(180 / Math.max(base.width, 1), 180 / Math.max(base.height, 1), 2);
    const vp = page.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(vp.width));
    canvas.height = Math.max(1, Math.round(vp.height));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport: vp }).promise;
    const blob = await blobFromCanvas(canvas);
    if (!blob || entry.revoked) return;
    entry.thumbUrl = URL.createObjectURL(blob);
    onThumb?.(entry);
  } catch (err) {
    if (err?.name === 'PasswordException') entry.pdfProtected = true;
  } finally {
    if (entry.pages !== undefined || entry.file.size >= 16 * 1024 * 1024) entry._ab = null;
    try { await task?.destroy(); } catch { /* ignore cleanup errors */ }
  }
}

function probeVideo(entry, onUpdate, onThumb) {
  if (!entry.mediaUrl || entry.revoked) return;
  const video = document.createElement('video');
  video.preload = 'metadata';
  video.muted = true;
  video.playsInline = true;
  let settled = false;
  const done = () => {
    if (settled) return;
    settled = true;
    video.removeAttribute('src');
    video.load();
  };
  video.addEventListener('loadedmetadata', () => {
    if (entry.revoked) { done(); return; }
    if (Number.isFinite(video.duration)) entry.duration = video.duration;
    if (video.videoWidth && video.videoHeight) {
      entry.width = video.videoWidth;
      entry.height = video.videoHeight;
    }
    onUpdate?.(entry);
    try {
      video.currentTime = Math.min(0.25, (video.duration || 0) * 0.1);
    } catch {
      done();
    }
  }, { once: true });
  video.addEventListener('seeked', async () => {
    if (entry.revoked || !video.videoWidth || !video.videoHeight) { done(); return; }
    try {
      const scale = Math.min(160 / video.videoWidth, 160 / video.videoHeight, 1);
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(video.videoWidth * scale));
      canvas.height = Math.max(1, Math.round(video.videoHeight * scale));
      canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
      const blob = await blobFromCanvas(canvas);
      if (blob && !entry.revoked) {
        entry.thumbUrl = URL.createObjectURL(blob);
        onThumb?.(entry);
      }
    } catch { /* ignore frame capture errors */ }
    done();
  }, { once: true });
  video.addEventListener('error', done, { once: true });
  video.src = entry.mediaUrl;
}

function probeAudio(entry, onUpdate) {
  if (!entry.mediaUrl || entry.revoked) return;
  const audio = document.createElement('audio');
  audio.preload = 'metadata';
  const done = () => {
    audio.removeAttribute('src');
    audio.load();
  };
  audio.addEventListener('loadedmetadata', () => {
    if (!entry.revoked && Number.isFinite(audio.duration)) {
      entry.duration = audio.duration;
      onUpdate?.(entry);
    }
    done();
  }, { once: true });
  audio.addEventListener('error', done, { once: true });
  audio.src = entry.mediaUrl;
}

async function probeText(entry, onUpdate) {
  if (entry.file.size > 2 * 1024 * 1024 || entry.revoked) return;
  try {
    const sample = await entry.file.slice(0, 262144).text();
    if (entry.revoked) return;
    const count = sample ? sample.split(/\r?\n/).length : 0;
    entry.lines = entry.file.size > 262144 ? `${count}+` : count;
    onUpdate?.(entry);
  } catch { /* ignore */ }
}

async function listZipEntries(blob) {
  const { unzip } = await import('fflate');
  const buf = new Uint8Array(await blob.arrayBuffer());
  const list = [];
  await new Promise((resolve, reject) => {
    unzip(buf, {
      filter(file) {
        if (!file.name.endsWith('/')) {
          list.push({ name: file.name, size: file.size, originalSize: file.originalSize });
        }
        return false;
      },
    }, err => (err ? reject(err) : resolve()));
  });
  return list;
}

async function probeZip(entry, onUpdate) {
  if (entry.file.size > 64 * 1024 * 1024 || entry.revoked) return;
  try {
    const list = await listZipEntries(entry.file);
    if (entry.revoked) return;
    entry.zipEntries = list;
    entry.zipCount = list.length;
    onUpdate?.(entry);
  } catch { /* ignore invalid zip */ }
}

export function prepareEntries(entries, callbacks = {}) {
  const onUpdate = typeof callbacks === 'function' ? callbacks : callbacks.onUpdate;
  const onThumb = typeof callbacks === 'function' ? undefined : callbacks.onThumb;

  for (const entry of entries) {
    entry.uid = ++nextUid;
    entry.revoked = false;
    entry.previewKind = classifyPreview(entry);

    if (entry.previewKind === 'image') {
      try {
        entry.previewUrl = URL.createObjectURL(entry.file);
      } catch {
        continue;
      }
      const probe = new Image();
      probe.onload = () => {
        if (!entry.revoked && probe.naturalWidth && probe.naturalHeight) {
          entry.width = probe.naturalWidth;
          entry.height = probe.naturalHeight;
          onUpdate?.(entry);
        }
      };
      probe.src = entry.previewUrl;
    } else if (entry.previewKind === 'pdf') {
      probePdfThumb(entry, onThumb);
    } else if (entry.previewKind === 'video') {
      try {
        entry.mediaUrl = URL.createObjectURL(entry.file);
        probeVideo(entry, onUpdate, onThumb);
      } catch { /* ignore */ }
    } else if (entry.previewKind === 'audio') {
      try {
        entry.mediaUrl = URL.createObjectURL(entry.file);
        probeAudio(entry, onUpdate);
      } catch { /* ignore */ }
    } else if (entry.previewKind === 'text') {
      probeText(entry, onUpdate);
    } else if (entry.previewKind === 'zip') {
      probeZip(entry, onUpdate);
    }
  }
}

export function patchThumb(app, entry) {
  if (!app || !entry?.thumbUrl || entry.revoked) return;
  const slot = app.querySelector(`[data-file-thumb="${entry.uid}"]`);
  if (!slot) return;
  let img = slot.querySelector('img.file-thumb');
  if (!img) {
    slot.querySelector('svg')?.remove();
    slot.classList.remove('is-icon-thumb');
    img = document.createElement('img');
    img.className = 'file-thumb';
    img.alt = '';
    img.decoding = 'async';
    slot.prepend(img);
  }
  img.src = entry.thumbUrl;
}

export function revokeEntries(entries) {
  for (const entry of entries || []) {
    if (!entry) continue;
    entry.revoked = true;
    entry._ab = null;
    if (String(entry.uid) === activeAudioUid) stopInlineAudio();
    for (const key of ['previewUrl', 'thumbUrl', 'mediaUrl']) {
      if (!entry[key]) continue;
      try { URL.revokeObjectURL(entry[key]); } catch { /* ignore */ }
      entry[key] = '';
    }
  }
}

function stopInlineAudio() {
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.removeAttribute('src');
    activeAudio.load();
    activeAudio = null;
  }
  if (activeAudioApp && activeAudioUid) {
    const btn = activeAudioApp.querySelector(`.file-item[data-file-uid="${CSS.escape(activeAudioUid)}"] [data-action="toggle-audio"]`);
    if (btn) {
      btn.classList.remove('is-playing');
      btn.innerHTML = PLAY_SVG;
      btn.setAttribute('aria-pressed', 'false');
    }
  }
  activeAudioUid = '';
}

export function toggleInlineAudio({ app, files, index }) {
  const entry = files[index];
  if (!entry?.mediaUrl) return;
  const uid = String(entry.uid);
  if (activeAudio && activeAudioUid === uid) {
    if (activeAudio.paused) {
      activeAudio.play().catch(() => {});
      const btn = app.querySelector(`.file-item[data-file-uid="${CSS.escape(uid)}"] [data-action="toggle-audio"]`);
      if (btn) { btn.classList.add('is-playing'); btn.innerHTML = PAUSE_SVG; btn.setAttribute('aria-pressed', 'true'); }
    } else {
      activeAudio.pause();
      const btn = app.querySelector(`.file-item[data-file-uid="${CSS.escape(uid)}"] [data-action="toggle-audio"]`);
      if (btn) { btn.classList.remove('is-playing'); btn.innerHTML = PLAY_SVG; btn.setAttribute('aria-pressed', 'false'); }
    }
    return;
  }
  stopInlineAudio();
  activeAudio = new Audio(entry.mediaUrl);
  activeAudioUid = uid;
  activeAudioApp = app;
  activeAudio.addEventListener('ended', stopInlineAudio, { once: true });
  activeAudio.play().catch(() => {});
  const btn = app.querySelector(`.file-item[data-file-uid="${CSS.escape(uid)}"] [data-action="toggle-audio"]`);
  if (btn) {
    btn.classList.add('is-playing');
    btn.innerHTML = PAUSE_SVG;
    btn.setAttribute('aria-pressed', 'true');
  }
}

const pillLabel = { image: 'Preview', pdf: 'Inspect', video: 'Play', audio: 'Play', text: 'View', zip: 'Contents' };

export function renderFileList({ list, files, reorder, prefs, t, icon, categoryIcon, formatSize, escape }) {
  if (!list.length) return '';
  const totalBytes = list.reduce((sum, entry) => sum + entry.file.size, 0);
  const queueBar = reorder && list.length > 1
    ? `<div class="file-queue-bar"><span class="file-queue-summary">${list.length} files · ${escape(formatSize(totalBytes))}</span><div class="file-queue-actions"><button type="button" class="queue-chip-btn" data-action="reverse-files" data-tooltip="Reverse file order">Reverse order</button><button type="button" class="queue-chip-btn" data-action="clear-files-queue" data-tooltip="Remove all queued files">Clear all</button></div></div>`
    : '';

  return `${queueBar}<ul class="file-list" aria-label="Selected files">${list.map((entry, index) => {
    const fileIndex = files.indexOf(entry);
    const filename = escape(entry.file.name);
    const meta = escape(formatMetadata(entry, formatSize));
    const kind = entry.previewKind;
    const isPlaying = kind === 'audio' && String(entry.uid) === activeAudioUid && activeAudio && !activeAudio.paused;
    const audioBtn = kind === 'audio'
      ? `<button type="button" class="icon-button file-audio-btn${isPlaying ? ' is-playing' : ''}" data-action="toggle-audio" data-index="${fileIndex}" aria-label="${isPlaying ? 'Pause' : 'Play'} ${filename}" aria-pressed="${isPlaying}" data-tooltip="${isPlaying ? 'Pause audio' : 'Play audio'}">${isPlaying ? PAUSE_SVG : PLAY_SVG}</button>`
      : '';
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
    const dragAttr = reorder && list.length > 1 ? ' draggable="true"' : '';

    if (kind) {
      const thumbSrc = kind === 'image' ? entry.previewUrl : entry.thumbUrl;
      const thumbContent = thumbSrc
        ? `<img class="file-thumb" src="${escape(thumbSrc)}" alt="" decoding="async">`
        : `${icon(categoryIcon(entry.mime || entry.extension), 22)}`;
      const iconFrameClass = thumbSrc ? '' : ' is-icon-thumb';
      const badge = reorder && list.length > 1 ? `<span class="file-page-badge" aria-hidden="true">${index + 1}</span>` : '';
      return `<li class="file-item is-previewable is-${kind}" data-file-uid="${entry.uid}" data-file-index="${fileIndex}"${dragAttr}>
        <button type="button" class="file-card-trigger" data-action="preview-file" data-index="${fileIndex}" aria-label="Preview ${filename}">
          <span class="file-thumb-frame${iconFrameClass}" data-file-thumb="${entry.uid}">
            ${thumbContent}
            ${badge}
            <span class="file-thumb-zoom" aria-hidden="true">${EXPAND_SVG}</span>
          </span>
          <span class="file-card-copy"><strong dir="auto">${filename}</strong><small data-file-metadata="${fileIndex}">${meta}</small></span>
          <span class="file-preview-pill" aria-hidden="true">${pillLabel[kind] || 'Preview'}</span>
        </button>
        <div class="file-buttons">${audioBtn}${order}${removeBtn}</div>
      </li>`;
    }

    return `<li class="file-item" data-file-uid="${entry.uid}" data-file-index="${fileIndex}"${dragAttr}><span class="file-list-icon">${icon(categoryIcon(entry.mime), 17)}</span><div><strong dir="auto">${filename}</strong><small data-file-metadata="${fileIndex}">${meta}</small></div><div class="file-buttons">${order}${removeBtn}</div></li>`;
  }).join('')}</ul>`;
}

export function animateListChange({ app, movedUid = '', commit, after }) {
  const before = new Map();
  for (const el of app.querySelectorAll('.file-list li[data-file-uid]')) {
    before.set(el.dataset.fileUid, el.getBoundingClientRect().top);
  }
  commit();
  after?.();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  for (const el of app.querySelectorAll('.file-list li[data-file-uid]')) {
    const uid = el.dataset.fileUid;
    const oldTop = before.get(uid);
    if (oldTop === undefined) continue;
    const dy = oldTop - el.getBoundingClientRect().top;
    if (Math.abs(dy) < 0.5 || typeof el.animate !== 'function') continue;

    const isMoved = movedUid && uid === String(movedUid);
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

    const anim = el.animate(keyframes, { duration: 280, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
    const cleanup = () => el.classList.remove('is-reordering', 'is-reordered-active');
    anim.onfinish = cleanup;
    anim.oncancel = cleanup;
  }
}

export function animateReorder({ app, files, index, destination, action, commit }) {
  const movedUid = String(files[index]?.uid ?? '');
  animateListChange({
    app,
    movedUid,
    commit: () => {
      [files[index], files[destination]] = [files[destination], files[index]];
      commit();
    },
    after: () => {
      const destinationAction = app.querySelector(`[data-action="${action}"][data-index="${destination}"]:not(:disabled)`)
        ?? app.querySelector(`[data-action="remove"][data-index="${destination}"]`);
      destinationAction?.focus({ preventScroll: true });
    },
  });
}

export function animateReverse({ app, files, commit }) {
  if (files.length < 2) return;
  animateListChange({
    app,
    commit: () => {
      files.reverse();
      commit();
    },
    after: () => {
      app.querySelector('[data-action="reverse-files"]')?.focus({ preventScroll: true });
    },
  });
}

export function bindDragReorder({ app, files, commit }) {
  const ul = app.querySelector('.file-list');
  if (!ul || ul.dataset.dragBound || ul.children.length < 2) return;
  ul.dataset.dragBound = '1';
  let dragUid = '';

  const clearMarkers = () => {
    for (const row of ul.querySelectorAll('li')) row.classList.remove('is-drop-before', 'is-drop-after', 'is-dragging');
  };

  ul.addEventListener('dragstart', event => {
    const li = event.target.closest('li[data-file-uid]');
    if (!li) return;
    dragUid = li.dataset.fileUid;
    li.classList.add('is-dragging');
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData(QUEUE_DRAG_MIME, dragUid);
    }
  });

  ul.addEventListener('dragover', event => {
    if (!dragUid) return;
    event.preventDefault();
    const li = event.target.closest('li[data-file-uid]');
    for (const row of ul.querySelectorAll('li')) row.classList.remove('is-drop-before', 'is-drop-after');
    if (!li || li.dataset.fileUid === dragUid) return;
    const rect = li.getBoundingClientRect();
    const after = event.clientY > rect.top + rect.height / 2;
    li.classList.add(after ? 'is-drop-after' : 'is-drop-before');
  });

  ul.addEventListener('drop', event => {
    if (!dragUid) return;
    event.preventDefault();
    event.stopPropagation();
    const target = event.target.closest('li[data-file-uid]');
    const sourceUid = dragUid;
    dragUid = '';
    clearMarkers();
    if (!target || target.dataset.fileUid === sourceUid) return;
    const from = files.findIndex(item => String(item.uid) === sourceUid);
    const toBase = files.findIndex(item => String(item.uid) === target.dataset.fileUid);
    if (from < 0 || toBase < 0 || from === toBase) return;
    const rect = target.getBoundingClientRect();
    const dropAfter = event.clientY > rect.top + rect.height / 2;
    animateListChange({
      app,
      movedUid: sourceUid,
      commit: () => {
        const [moved] = files.splice(from, 1);
        const adjusted = from < toBase ? toBase - 1 : toBase;
        const insertAt = dropAfter ? adjusted + 1 : adjusted;
        files.splice(Math.max(0, Math.min(files.length, insertAt)), 0, moved);
        commit();
      },
    });
  });

  ul.addEventListener('dragend', () => {
    dragUid = '';
    clearMarkers();
  });
}

function createLightboxShell({ label, multi, closeIcon, extraActionHtml = '' }) {
  document.querySelector('.image-lightbox')?.remove();
  const dialog = document.createElement('dialog');
  dialog.className = 'image-lightbox';
  dialog.setAttribute('aria-label', label);
  dialog.innerHTML = `<div class="image-lightbox-shell">
    <header class="image-lightbox-bar">
      <div class="image-lightbox-meta">
        ${multi ? '<span class="image-lightbox-count"></span>' : ''}
        <strong class="image-lightbox-name" dir="auto"></strong>
        <small class="image-lightbox-sub"></small>
      </div>
      <div class="image-lightbox-tools">
        ${extraActionHtml}
        <button type="button" class="image-lightbox-close" data-lb-close aria-label="Close preview">${closeIcon}</button>
      </div>
    </header>
    <div class="image-lightbox-stage">
      ${multi ? `<button type="button" class="image-lightbox-nav prev" data-lb-nav="-1" aria-label="Previous">${CHEVRON_LEFT_SVG}</button>` : ''}
      <div class="image-lightbox-body"></div>
      ${multi ? `<button type="button" class="image-lightbox-nav next" data-lb-nav="1" aria-label="Next">${CHEVRON_RIGHT_SVG}</button>` : ''}
    </div>
  </div>`;
  return dialog;
}

function attachBackdropClose(dialog, bodyNode) {
  const stageNode = dialog.querySelector('.image-lightbox-stage');
  dialog.addEventListener('click', event => {
    if (event.target.closest('[data-lb-close]')) {
      dialog.close();
      return;
    }
    if (event.target === dialog || event.target === stageNode || event.target === bodyNode) {
      dialog.close();
    }
  });
}

/**
 * Open a blackbox image gallery modal (used by queue cards, result viewer, batch/GIF editors).
 */
export function openGalleryLightbox({ items, startIndex = 0, icon, formatSize, opener }) {
  if (!items?.length) return;
  let current = Math.max(0, Math.min(items.length - 1, startIndex));
  const multi = items.length > 1;
  const dialog = createLightboxShell({ label: 'Image preview', multi, closeIcon: icon ? icon('x', 18) : CLOSE_SVG });

  const countNode = dialog.querySelector('.image-lightbox-count');
  const nameNode = dialog.querySelector('.image-lightbox-name');
  const subNode = dialog.querySelector('.image-lightbox-sub');
  const bodyNode = dialog.querySelector('.image-lightbox-body');
  bodyNode.innerHTML = '<figure class="image-lightbox-figure"><img class="image-lightbox-img" alt=""></figure>';
  const figureNode = bodyNode.querySelector('.image-lightbox-figure');
  const imgNode = bodyNode.querySelector('.image-lightbox-img');

  const update = nextIndex => {
    current = ((nextIndex % items.length) + items.length) % items.length;
    const item = items[current];
    imgNode.src = item.src || item.previewUrl || item.url;
    imgNode.alt = item.name || item.file?.name || 'Preview';
    nameNode.textContent = item.name || item.file?.name || '';
    subNode.textContent = item.subtitle ?? (item.file && formatSize ? formatMetadata(item, formatSize) : '');
    if (countNode) countNode.textContent = `${current + 1} / ${items.length}`;
  };

  attachBackdropClose(dialog, bodyNode);
  dialog.addEventListener('click', event => {
    if (event.target === figureNode) dialog.close();
    const navBtn = event.target.closest('[data-lb-nav]');
    if (navBtn) update(current + Number(navBtn.dataset.lbNav));
  });
  dialog.addEventListener('keydown', event => {
    if (!multi) return;
    if (event.key === 'ArrowLeft') { event.preventDefault(); update(current - 1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); update(current + 1); }
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });

  document.body.append(dialog);
  update(current);
  dialog.showModal();
}

/**
 * Open a multi-page interactive PDF viewer inside the blackbox modal.
 */
export function openPdfLightbox({ blob, filename, icon, formatSize, opener, initialPage = 1 }) {
  if (!blob) return;
  const dialog = createLightboxShell({ label: 'PDF preview', multi: true, closeIcon: icon ? icon('x', 18) : CLOSE_SVG });
  const countNode = dialog.querySelector('.image-lightbox-count');
  const nameNode = dialog.querySelector('.image-lightbox-name');
  const subNode = dialog.querySelector('.image-lightbox-sub');
  const bodyNode = dialog.querySelector('.image-lightbox-body');
  const prevBtn = dialog.querySelector('.image-lightbox-nav.prev');
  const nextBtn = dialog.querySelector('.image-lightbox-nav.next');

  nameNode.textContent = filename || 'document.pdf';
  subNode.textContent = `PDF · ${formatSize(blob.size)}`;
  countNode.textContent = 'Loading…';
  bodyNode.innerHTML = '<canvas class="image-lightbox-canvas"></canvas><p class="image-lightbox-note" hidden></p>';
  const canvas = bodyNode.querySelector('.image-lightbox-canvas');
  const note = bodyNode.querySelector('.image-lightbox-note');

  let doc = null;
  let task = null;
  let current = initialPage;
  let renderSeq = 0;
  let closed = false;

  const showPage = async pageNum => {
    if (!doc || closed) return;
    current = Math.max(1, Math.min(doc.numPages, pageNum));
    const token = ++renderSeq;
    countNode.textContent = `${current} / ${doc.numPages}`;
    prevBtn.disabled = current <= 1;
    nextBtn.disabled = current >= doc.numPages;
    try {
      const page = await doc.getPage(current);
      if (closed || token !== renderSeq) return;
      const base = page.getViewport({ scale: 1 });
      const maxW = Math.min(window.innerWidth * 0.84, 1080);
      const maxH = Math.max(240, window.innerHeight - 135);
      const fitScale = Math.min(maxW / Math.max(base.width, 1), maxH / Math.max(base.height, 1), 2.5);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vp = page.getViewport({ scale: fitScale * dpr });
      canvas.width = Math.max(1, Math.round(vp.width));
      canvas.height = Math.max(1, Math.round(vp.height));
      canvas.style.width = `${Math.round(vp.width / dpr)}px`;
      canvas.style.height = `${Math.round(vp.height / dpr)}px`;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
    } catch { /* ignore cancellation */ }
  };

  attachBackdropClose(dialog, bodyNode);
  dialog.addEventListener('click', event => {
    const navBtn = event.target.closest('[data-lb-nav]');
    if (navBtn && !navBtn.disabled) showPage(current + Number(navBtn.dataset.lbNav));
  });
  dialog.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') { event.preventDefault(); showPage(current - 1); }
    else if (event.key === 'ArrowRight') { event.preventDefault(); showPage(current + 1); }
  });
  dialog.addEventListener('close', async () => {
    closed = true;
    dialog.remove();
    try { await task?.destroy(); } catch { /* ignore */ }
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });

  document.body.append(dialog);
  dialog.showModal();

  (async () => {
    try {
      const [pdfjs, worker, assets] = await Promise.all([
        import('pdfjs-dist'),
        import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
        import('./filetools/pdf-assets.js'),
      ]);
      if (closed) return;
      pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
      const data = new Uint8Array(await blob.arrayBuffer());
      if (closed) return;
      task = pdfjs.getDocument({ data, isEvalSupported: false, ...assets.pdfAssets });
      doc = await task.promise;
      if (closed) return;
      subNode.textContent = `PDF · ${formatSize(blob.size)} · ${doc.numPages} ${doc.numPages === 1 ? 'page' : 'pages'}`;
      if (doc.numPages <= 1) { prevBtn.hidden = true; nextBtn.hidden = true; }
      await showPage(initialPage);
    } catch (err) {
      if (closed) return;
      canvas.hidden = true;
      note.hidden = false;
      note.textContent = err?.name === 'PasswordException'
        ? 'This PDF is password-protected and cannot be previewed without unlocking.'
        : 'Unable to render this PDF preview.';
      countNode.textContent = 'PDF';
      prevBtn.hidden = true;
      nextBtn.hidden = true;
    }
  })();
}

/**
 * Open a monospace code/text viewer inside the blackbox modal with Copy action.
 */
export function openTextLightbox({ title, text, subtitle = '', icon, opener }) {
  const fullText = String(text ?? '');
  const truncated = fullText.length > 65536;
  const viewText = truncated ? fullText.slice(0, 65536) : fullText;
  const copyBtnHtml = `<button type="button" class="image-lightbox-action" data-lb-copy>${COPY_SVG}<span>Copy</span></button>`;
  const dialog = createLightboxShell({ label: title || 'Text preview', multi: false, closeIcon: icon ? icon('x', 18) : CLOSE_SVG, extraActionHtml: copyBtnHtml });
  dialog.querySelector('.image-lightbox-name').textContent = title || 'Text output';
  dialog.querySelector('.image-lightbox-sub').textContent = subtitle;
  const bodyNode = dialog.querySelector('.image-lightbox-body');
  const wrap = document.createElement('div');
  wrap.className = 'image-lightbox-code-wrap';
  const pre = document.createElement('pre');
  pre.className = 'image-lightbox-code';
  pre.textContent = viewText;
  wrap.append(pre);
  if (truncated) {
    const cap = document.createElement('p');
    cap.className = 'image-lightbox-note';
    cap.textContent = `Showing first 64 KB of ${fullText.length.toLocaleString()} characters.`;
    wrap.append(cap);
  }
  bodyNode.append(wrap);

  attachBackdropClose(dialog, bodyNode);
  dialog.addEventListener('click', async event => {
    const copyBtn = event.target.closest('[data-lb-copy]');
    if (!copyBtn) return;
    try {
      await navigator.clipboard.writeText(fullText);
      copyBtn.classList.add('is-copied');
      copyBtn.querySelector('span').textContent = 'Copied';
      setTimeout(() => {
        if (copyBtn.isConnected) {
          copyBtn.classList.remove('is-copied');
          copyBtn.querySelector('span').textContent = 'Copy';
        }
      }, 1400);
    } catch { /* clipboard unavailable */ }
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });

  document.body.append(dialog);
  dialog.showModal();
}

function drawWaveform(canvas, buffer, progress = 0) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);
  const channel = buffer.getChannelData(0);
  const bars = Math.max(48, Math.floor(w / 5));
  const step = Math.max(1, Math.floor(channel.length / bars));
  const barW = Math.max(2, w / bars - 1.5);
  for (let i = 0; i < bars; i++) {
    let peak = 0;
    const start = i * step;
    for (let j = 0; j < step && start + j < channel.length; j += Math.max(1, Math.floor(step / 16))) {
      const v = Math.abs(channel[start + j]);
      if (v > peak) peak = v;
    }
    const barH = Math.max(4, peak * (h - 12));
    const x = i * (w / bars);
    const ratio = i / bars;
    ctx.fillStyle = ratio <= progress ? '#3cb37c' : 'rgba(235, 242, 238, 0.25)';
    ctx.beginPath();
    ctx.roundRect(x, (h - barH) / 2, barW, barH, 2);
    ctx.fill();
  }
}

function openMediaLightbox({ entry, icon, formatSize, opener }) {
  const isVideo = entry.previewKind === 'video';
  const dialog = createLightboxShell({ label: isVideo ? 'Video preview' : 'Audio preview', multi: false, closeIcon: icon('x', 18) });
  dialog.querySelector('.image-lightbox-name').textContent = entry.file.name;
  dialog.querySelector('.image-lightbox-sub').textContent = formatMetadata(entry, formatSize);
  const bodyNode = dialog.querySelector('.image-lightbox-body');

  let mediaEl;
  let audioCtx;
  if (isVideo) {
    mediaEl = document.createElement('video');
    mediaEl.className = 'image-lightbox-video';
    mediaEl.controls = true;
    mediaEl.playsInline = true;
    mediaEl.autoplay = true;
    mediaEl.src = entry.mediaUrl;
    bodyNode.append(mediaEl);
  } else {
    stopInlineAudio();
    const wrap = document.createElement('div');
    wrap.className = 'image-lightbox-audio-wrap';
    const canvas = document.createElement('canvas');
    canvas.className = 'image-lightbox-waveform';
    canvas.width = 640;
    canvas.height = 140;
    mediaEl = document.createElement('audio');
    mediaEl.className = 'image-lightbox-audio';
    mediaEl.controls = true;
    mediaEl.autoplay = true;
    mediaEl.src = entry.mediaUrl;
    wrap.append(canvas, mediaEl);
    bodyNode.append(wrap);

    let decoded = null;
    mediaEl.addEventListener('timeupdate', () => {
      if (decoded && Number.isFinite(mediaEl.duration) && mediaEl.duration > 0) {
        drawWaveform(canvas, decoded, mediaEl.currentTime / mediaEl.duration);
      }
    });
    canvas.addEventListener('click', event => {
      if (!Number.isFinite(mediaEl.duration) || mediaEl.duration <= 0) return;
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width));
      mediaEl.currentTime = ratio * mediaEl.duration;
    });

    if (entry.file.size < 25 * 1024 * 1024 && (window.AudioContext || window.webkitAudioContext)) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      audioCtx = new Ctx();
      entry.file.arrayBuffer()
        .then(buf => audioCtx.decodeAudioData(buf))
        .then(audioBuffer => {
          if (!dialog.isConnected) return;
          decoded = audioBuffer;
          drawWaveform(canvas, decoded, 0);
        })
        .catch(() => { canvas.hidden = true; });
    } else {
      canvas.hidden = true;
    }
  }

  attachBackdropClose(dialog, bodyNode);
  dialog.addEventListener('close', () => {
    mediaEl.pause();
    mediaEl.removeAttribute('src');
    mediaEl.load();
    audioCtx?.close?.().catch(() => {});
    dialog.remove();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });

  document.body.append(dialog);
  dialog.showModal();
}

function openZipLightbox({ entry, icon, formatSize, escape, opener }) {
  const dialog = createLightboxShell({ label: 'Archive contents', multi: false, closeIcon: icon('x', 18) });
  dialog.querySelector('.image-lightbox-name').textContent = entry.file.name;
  dialog.querySelector('.image-lightbox-sub').textContent = formatMetadata(entry, formatSize);
  const bodyNode = dialog.querySelector('.image-lightbox-body');
  const wrap = document.createElement('div');
  wrap.className = 'image-lightbox-zip-wrap';
  wrap.innerHTML = '<p class="image-lightbox-note">Reading archive index…</p>';
  bodyNode.append(wrap);

  attachBackdropClose(dialog, bodyNode);
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  });
  document.body.append(dialog);
  dialog.showModal();

  (async () => {
    try {
      const entries = entry.zipEntries || (entry.zipEntries = await listZipEntries(entry.file));
      if (!dialog.isConnected) return;
      const cap = 500;
      const renderRows = (filter = '') => {
        const needle = filter.trim().toLowerCase();
        const filtered = (needle ? entries.filter(e => e.name.toLowerCase().includes(needle)) : entries).slice(0, cap);
        if (!filtered.length) return '<p class="image-lightbox-note">No matching entries.</p>';
        return `<table class="image-lightbox-zip-table"><thead><tr><th>Path</th><th>Original</th><th>Compressed</th></tr></thead><tbody>${filtered.map(item => `<tr><td dir="auto">${escape(item.name)}</td><td>${escape(formatSize(item.originalSize))}</td><td>${escape(formatSize(item.size))}</td></tr>`).join('')}</tbody></table>`;
      };
      wrap.innerHTML = `${entries.length > 10 ? '<input type="search" class="image-lightbox-zip-search" placeholder="Filter archive paths…" aria-label="Filter archive paths">' : ''}<div class="image-lightbox-zip-scroll">${renderRows()}</div>${entries.length > cap ? `<p class="image-lightbox-note">Showing first ${cap} of ${entries.length} files.</p>` : ''}`;
      const search = wrap.querySelector('.image-lightbox-zip-search');
      const scroll = wrap.querySelector('.image-lightbox-zip-scroll');
      search?.addEventListener('input', () => { scroll.innerHTML = renderRows(search.value); });
    } catch {
      if (dialog.isConnected) wrap.innerHTML = '<p class="image-lightbox-note">Unable to inspect ZIP archive.</p>';
    }
  })();
}

/**
 * Open the unified blackbox modal for any queued file based on its detected type.
 */
export function openFileLightbox({ files, index, icon, escape, formatSize, opener }) {
  const entry = files[index];
  if (!entry) return;
  const kind = entry.previewKind || classifyPreview(entry);

  if (kind === 'image' && entry.previewUrl) {
    const items = files.filter(item => item.previewUrl);
    openGalleryLightbox({
      items: items.map(item => ({ src: item.previewUrl, file: item, name: item.file.name })),
      startIndex: Math.max(0, items.indexOf(entry)),
      icon,
      formatSize,
      opener,
    });
    return;
  }
  if (kind === 'pdf') {
    openPdfLightbox({ blob: entry.file, filename: entry.file.name, icon, formatSize, opener });
    return;
  }
  if (kind === 'video' || kind === 'audio') {
    if (entry.mediaUrl) openMediaLightbox({ entry, icon, formatSize, opener });
    return;
  }
  if (kind === 'text') {
    entry.file.slice(0, 65536).text().then(text => {
      openTextLightbox({ title: entry.file.name, text, subtitle: formatMetadata(entry, formatSize), icon, opener });
    }).catch(() => {});
    return;
  }
  if (kind === 'zip') {
    openZipLightbox({ entry, icon, formatSize, escape, opener });
  }
}
