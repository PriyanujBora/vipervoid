let runToken = 0;
let activeUrls = [];
let activePdfTask = null;

const PREVIEW_EXT = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
  bmp: 'image/bmp',
  ico: 'image/x-icon',
};

export function cleanupResultEnhancements() {
  runToken++;
  for (const url of activeUrls) {
    try { URL.revokeObjectURL(url); } catch { /* ignore */ }
  }
  activeUrls = [];
  if (activePdfTask) {
    const t = activePdfTask;
    activePdfTask = null;
    try { t.destroy(); } catch { /* ignore */ }
  }
}

function trackUrl(blob) {
  const url = URL.createObjectURL(blob);
  activeUrls.push(url);
  return url;
}

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename || 'file';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function attachCopyFeedback(root) {
  const btn = root.querySelector('[data-action="copy-result"]');
  if (!btn || btn.dataset.copyBound) return;
  btn.dataset.copyBound = '1';
  const original = btn.innerHTML;
  let timer;
  btn.addEventListener('click', () => {
    clearTimeout(timer);
    btn.classList.add('is-copied');
    const text = btn.lastChild;
    if (text?.nodeType === Node.TEXT_NODE) text.textContent = ' Copied';
    timer = setTimeout(() => {
      if (!btn.isConnected) return;
      btn.classList.remove('is-copied');
      btn.innerHTML = original;
    }, 1400);
  });
}

function attachDeltaBadge(root, output, files) {
  if (!(output.blob instanceof Blob) || !files?.length) return;
  const target = root.querySelector('.result-file');
  if (!target || target.querySelector('.result-delta-badge')) return;
  const inBytes = files.reduce((sum, entry) => sum + (entry?.file?.size || 0), 0);
  if (!inBytes || inBytes === output.blob.size) return;
  const pct = Math.round(((output.blob.size - inBytes) / inBytes) * 100);
  const abs = Math.abs(pct);
  if (abs === 0) return;
  const badge = document.createElement('span');
  badge.className = `result-delta-badge ${pct < 0 ? 'is-smaller' : 'is-larger'}`;
  badge.textContent = pct < 0 ? `−${abs}%` : `+${abs}%`;
  badge.title = pct < 0 ? `${abs}% smaller than input` : `${abs}% larger than input`;
  target.append(' ', badge);
}

function enhanceTextOutput(root, output, icon) {
  const pre = root.querySelector('pre');
  if (!pre || typeof output.text !== 'string' || root.querySelector('.result-text-bar')) return;

  const chars = output.text.length;
  const lines = output.text ? output.text.split(/\r?\n/).length : 0;
  const bar = document.createElement('div');
  bar.className = 'result-text-bar';

  const stats = document.createElement('span');
  stats.className = 'result-text-stats';
  stats.textContent = `${chars.toLocaleString()} chars · ${lines.toLocaleString()} ${lines === 1 ? 'line' : 'lines'}`;

  const actions = document.createElement('div');
  actions.className = 'result-text-actions';

  const wrapBtn = document.createElement('button');
  wrapBtn.type = 'button';
  wrapBtn.className = 'queue-chip-btn';
  wrapBtn.textContent = 'Wrap';
  wrapBtn.setAttribute('aria-pressed', 'true');
  wrapBtn.addEventListener('click', () => {
    const nowrap = pre.classList.toggle('is-nowrap');
    wrapBtn.setAttribute('aria-pressed', String(!nowrap));
  });

  const expandBtn = document.createElement('button');
  expandBtn.type = 'button';
  expandBtn.className = 'queue-chip-btn';
  expandBtn.textContent = 'Expand';
  expandBtn.addEventListener('click', async () => {
    const { openTextLightbox } = await import('./file-queue.js');
    openTextLightbox({
      title: output.filename || 'Output text',
      text: output.text,
      subtitle: stats.textContent,
      icon,
      opener: expandBtn,
    });
  });

  actions.append(wrapBtn, expandBtn);
  bar.append(stats, actions);
  pre.before(bar);
}

function enhanceImageOutput({ root, output, previewSrc, files, formatSize, icon }) {
  const img = root.querySelector('img.preview');
  if (!img || !previewSrc || root.querySelector('.result-media-frame')) return;

  const frame = document.createElement('div');
  frame.className = 'result-media-frame';
  img.replaceWith(frame);
  frame.append(img);

  img.style.cursor = 'zoom-in';
  img.title = 'Click to enlarge preview';

  const expandBtn = document.createElement('button');
  expandBtn.type = 'button';
  expandBtn.className = 'queue-chip-btn result-expand-btn';
  expandBtn.textContent = 'Expand';

  const openModal = async opener => {
    const { openGalleryLightbox } = await import('./file-queue.js');
    const dims = img.naturalWidth && img.naturalHeight ? ` · ${img.naturalWidth}×${img.naturalHeight}` : '';
    const size = output.blob instanceof Blob ? ` · ${formatSize(output.blob.size)}` : '';
    openGalleryLightbox({
      items: [{
        src: previewSrc,
        name: output.filename || 'Output image',
        subtitle: `${(output.blob?.type?.split('/')[1] || 'IMAGE').toUpperCase()}${size}${dims}`,
      }],
      startIndex: 0,
      icon,
      formatSize,
      opener,
    });
  };

  img.addEventListener('click', () => openModal(expandBtn));
  expandBtn.addEventListener('click', () => openModal(expandBtn));

  const singleInput = files?.length === 1 && files[0]?.previewUrl;
  const canCompare = singleInput && output.blob instanceof Blob && output.blob.type.startsWith('image/') && output.blob.type !== 'image/svg+xml';

  if (canCompare) {
    const bar = document.createElement('div');
    bar.className = 'result-compare-bar';

    const toggleGroup = document.createElement('div');
    toggleGroup.className = 'result-seg';
    toggleGroup.setAttribute('role', 'group');
    toggleGroup.setAttribute('aria-label', 'Preview mode');

    const resultBtn = document.createElement('button');
    resultBtn.type = 'button';
    resultBtn.className = 'queue-chip-btn is-active';
    resultBtn.textContent = 'Result';
    resultBtn.setAttribute('aria-pressed', 'true');

    const compareBtn = document.createElement('button');
    compareBtn.type = 'button';
    compareBtn.className = 'queue-chip-btn';
    compareBtn.textContent = 'Compare before / after';
    compareBtn.setAttribute('aria-pressed', 'false');

    toggleGroup.append(resultBtn, compareBtn);
    bar.append(toggleGroup, expandBtn);
    frame.before(bar);

    const compareStage = document.createElement('div');
    compareStage.className = 'compare-stage';
    compareStage.hidden = true;
    compareStage.style.setProperty('--split', '50%');

    const afterImg = document.createElement('img');
    afterImg.className = 'compare-img';
    afterImg.src = previewSrc;
    afterImg.alt = 'Processed output';

    const beforeWrap = document.createElement('div');
    beforeWrap.className = 'compare-before-wrap';
    const beforeImg = document.createElement('img');
    beforeImg.className = 'compare-img';
    beforeImg.src = files[0].previewUrl;
    beforeImg.alt = 'Original input';
    beforeWrap.append(beforeImg);

    const divider = document.createElement('div');
    divider.className = 'compare-divider';
    divider.setAttribute('aria-hidden', 'true');

    const beforeTag = document.createElement('span');
    beforeTag.className = 'compare-tag before';
    beforeTag.textContent = 'Before';
    const afterTag = document.createElement('span');
    afterTag.className = 'compare-tag after';
    afterTag.textContent = 'After';

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.className = 'compare-range';
    slider.min = '0';
    slider.max = '100';
    slider.value = '50';
    slider.setAttribute('aria-label', 'Before and after comparison position');
    slider.addEventListener('input', () => {
      compareStage.style.setProperty('--split', `${slider.value}%`);
    });

    compareStage.append(afterImg, beforeWrap, divider, beforeTag, afterTag, slider);
    frame.after(compareStage);

    const setMode = mode => {
      const comparing = mode === 'compare';
      frame.hidden = comparing;
      compareStage.hidden = !comparing;
      resultBtn.classList.toggle('is-active', !comparing);
      resultBtn.setAttribute('aria-pressed', String(!comparing));
      compareBtn.classList.toggle('is-active', comparing);
      compareBtn.setAttribute('aria-pressed', String(comparing));
    };

    resultBtn.addEventListener('click', () => setMode('result'));
    compareBtn.addEventListener('click', () => setMode('compare'));
  } else {
    frame.append(expandBtn);
  }
}

async function enhancePdfOutput({ token, root, output, formatSize, icon }) {
  if (!(output.blob instanceof Blob) || output.blob.type !== 'application/pdf') return;
  if (output.blob.size > 64 * 1024 * 1024 || root.querySelector('.result-pdf-preview')) return;

  const box = document.createElement('div');
  box.className = 'result-pdf-preview';
  box.innerHTML = `<div class="result-pdf-bar">
    <span class="result-pdf-status">Rendering PDF preview…</span>
    <div class="result-pdf-actions">
      <button type="button" class="queue-chip-btn" data-pdf-prev disabled>Prev</button>
      <button type="button" class="queue-chip-btn" data-pdf-next disabled>Next</button>
      <button type="button" class="queue-chip-btn" data-pdf-expand>Expand</button>
    </div>
  </div>
  <div class="result-pdf-stage"><canvas class="result-pdf-canvas" title="Click to open fullscreen PDF viewer"></canvas></div>`;

  const anchor = root.querySelector('.result-file');
  if (anchor) anchor.before(box);
  else root.append(box);

  const statusNode = box.querySelector('.result-pdf-status');
  const prevBtn = box.querySelector('[data-pdf-prev]');
  const nextBtn = box.querySelector('[data-pdf-next]');
  const expandBtn = box.querySelector('[data-pdf-expand]');
  const canvas = box.querySelector('.result-pdf-canvas');
  const stage = box.querySelector('.result-pdf-stage');

  let doc = null;
  let current = 1;
  let pageRenderSeq = 0;

  const openModal = async () => {
    const { openPdfLightbox } = await import('./file-queue.js');
    openPdfLightbox({ blob: output.blob, filename: output.filename || 'result.pdf', icon, formatSize, opener: expandBtn, initialPage: current });
  };

  expandBtn.addEventListener('click', openModal);
  canvas.addEventListener('click', openModal);

  const drawPage = async pageNum => {
    if (!doc || token !== runToken || !box.isConnected) return;
    current = Math.max(1, Math.min(doc.numPages, pageNum));
    const seq = ++pageRenderSeq;
    statusNode.textContent = `Page ${current} of ${doc.numPages}`;
    prevBtn.disabled = current <= 1;
    nextBtn.disabled = current >= doc.numPages;
    try {
      const page = await doc.getPage(current);
      if (token !== runToken || seq !== pageRenderSeq || !box.isConnected) return;
      const base = page.getViewport({ scale: 1 });
      const fitW = Math.min(stage.clientWidth - 20 || 640, 740);
      const fitScale = Math.min(fitW / Math.max(base.width, 1), 460 / Math.max(base.height, 1), 2);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const vp = page.getViewport({ scale: Math.max(0.25, fitScale) * dpr });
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

  prevBtn.addEventListener('click', () => drawPage(current - 1));
  nextBtn.addEventListener('click', () => drawPage(current + 1));

  try {
    const [pdfjs, worker, assets] = await Promise.all([
      import('pdfjs-dist'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
      import('./filetools/pdf-assets.js'),
    ]);
    if (token !== runToken || !box.isConnected) return;
    pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
    const data = new Uint8Array(await output.blob.arrayBuffer());
    if (token !== runToken || !box.isConnected) return;
    const task = pdfjs.getDocument({ data, isEvalSupported: false, ...assets.pdfAssets });
    activePdfTask = task;
    doc = await task.promise;
    if (token !== runToken || !box.isConnected) return;
    if (doc.numPages <= 1) { prevBtn.hidden = true; nextBtn.hidden = true; }
    await drawPage(1);
  } catch (err) {
    if (token !== runToken || !box.isConnected) return;
    stage.remove();
    prevBtn.hidden = true;
    nextBtn.hidden = true;
    statusNode.textContent = err?.name === 'PasswordException'
      ? 'Encrypted PDF · unlock with password to preview pages'
      : 'PDF ready to download';
  }
}

async function enhanceZipOutput({ token, root, output, formatSize, icon }) {
  if (!(output.blob instanceof Blob)) return;
  const isZip = output.blob.type === 'application/zip' || /\.zip$/i.test(output.filename || '');
  if (!isZip || output.blob.size > 96 * 1024 * 1024 || root.querySelector('.result-zip-panel')) return;

  try {
    const { unzipSync } = await import('fflate');
    if (token !== runToken || !root.isConnected) return;
    const bytes = new Uint8Array(await output.blob.arrayBuffer());
    if (token !== runToken || !root.isConnected) return;

    const entriesMeta = [];
    const unpacked = unzipSync(bytes, {
      filter(file) {
        if (!file.name.endsWith('/')) {
          entriesMeta.push({ name: file.name, size: file.originalSize || file.size });
        }
        return !file.name.endsWith('/') && file.originalSize <= 32 * 1024 * 1024 && entriesMeta.length <= 60;
      },
    });
    if (!entriesMeta.length || token !== runToken || !root.isConnected) return;

    const panel = document.createElement('div');
    panel.className = 'result-zip-panel';
    const head = document.createElement('div');
    head.className = 'result-zip-head';
    head.textContent = `Archive contents · ${entriesMeta.length} ${entriesMeta.length === 1 ? 'file' : 'files'}`;
    panel.append(head);

    const imageEntries = [];
    let totalPreviewBytes = 0;
    for (const meta of entriesMeta.slice(0, 60)) {
      const ext = meta.name.split('.').pop()?.toLowerCase() || '';
      const data = unpacked[meta.name];
      if (data && PREVIEW_EXT[ext] && totalPreviewBytes + data.byteLength <= 32 * 1024 * 1024) {
        totalPreviewBytes += data.byteLength;
        const blob = new Blob([data], { type: PREVIEW_EXT[ext] });
        imageEntries.push({
          name: meta.name,
          blob,
          src: trackUrl(blob),
          subtitle: `${ext.toUpperCase()} · ${formatSize(data.byteLength)}`,
        });
      }
    }

    if (imageEntries.length === Math.min(entriesMeta.length, 60) && imageEntries.length > 0) {
      const grid = document.createElement('div');
      grid.className = 'result-zip-grid';
      imageEntries.forEach((item, idx) => {
        const card = document.createElement('div');
        card.className = 'result-zip-card';

        const previewBtn = document.createElement('button');
        previewBtn.type = 'button';
        previewBtn.className = 'result-zip-thumb-btn';
        previewBtn.setAttribute('aria-label', `Preview ${item.name}`);
        const thumb = document.createElement('img');
        thumb.src = item.src;
        thumb.alt = '';
        thumb.decoding = 'async';
        previewBtn.append(thumb);
        previewBtn.addEventListener('click', async () => {
          const { openGalleryLightbox } = await import('./file-queue.js');
          openGalleryLightbox({ items: imageEntries, startIndex: idx, icon, formatSize, opener: previewBtn });
        });

        const footer = document.createElement('div');
        footer.className = 'result-zip-card-foot';
        const nameSpan = document.createElement('span');
        nameSpan.textContent = item.name.split('/').pop();
        nameSpan.title = item.name;
        const dlBtn = document.createElement('button');
        dlBtn.type = 'button';
        dlBtn.className = 'zip-dl-btn';
        dlBtn.textContent = 'Save';
        dlBtn.dataset.zipDownload = '1';
        dlBtn.setAttribute('aria-label', `Download ${item.name}`);
        dlBtn.addEventListener('click', () => triggerDownload(item.blob, item.name.split('/').pop()));

        footer.append(nameSpan, dlBtn);
        card.append(previewBtn, footer);
        grid.append(card);
      });
      panel.append(grid);
    } else {
      const list = document.createElement('ul');
      list.className = 'result-zip-list';
      for (const meta of entriesMeta.slice(0, 60)) {
        const row = document.createElement('li');
        const label = document.createElement('span');
        label.textContent = meta.name;
        label.dir = 'auto';
        const right = document.createElement('div');
        right.className = 'result-zip-row-actions';
        const sz = document.createElement('small');
        sz.textContent = formatSize(meta.size);
        right.append(sz);

        const data = unpacked[meta.name];
        if (data) {
          const dlBtn = document.createElement('button');
          dlBtn.type = 'button';
          dlBtn.className = 'zip-dl-btn';
          dlBtn.textContent = 'Save';
          dlBtn.dataset.zipDownload = '1';
          dlBtn.setAttribute('aria-label', `Download ${meta.name}`);
          dlBtn.addEventListener('click', () => {
            const ext = meta.name.split('.').pop()?.toLowerCase() || '';
            triggerDownload(new Blob([data], { type: PREVIEW_EXT[ext] || 'application/octet-stream' }), meta.name.split('/').pop());
          });
          right.append(dlBtn);
        }
        row.append(label, right);
        list.append(row);
      }
      panel.append(list);
    }

    const anchor = root.querySelector('.result-file');
    if (anchor) anchor.before(panel);
    else root.append(panel);
  } catch { /* ignore invalid zip blobs */ }
}

/**
 * Enhance a newly rendered #result panel with size deltas, live PDF preview, before/after compare, ZIP inspection, and text controls.
 */
export function enhanceResult({ root, output, outputUrl, previewUrl, files, formatSize, icon }) {
  if (!root || !output) return;
  cleanupResultEnhancements();
  const token = runToken;
  root.classList.add('result-enhanced');

  attachCopyFeedback(root);
  attachDeltaBadge(root, output, files);
  enhanceTextOutput(root, output, icon);
  enhanceImageOutput({ root, output, previewSrc: previewUrl || outputUrl, files, formatSize, icon });
  enhancePdfOutput({ token, root, output, formatSize, icon });
  enhanceZipOutput({ token, root, output, formatSize, icon });
}
