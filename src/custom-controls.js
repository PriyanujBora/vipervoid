const enhancedColors = new WeakSet();
const enhancedRanges = new WeakSet();
let closeActiveColor = null;

const QUICK_SWATCHES = [
  '#1d6f49', '#2bd06d', '#0ea5e9', '#3b82f6',
  '#6366f1', '#ec4899', '#ef4444', '#f59e0b',
  '#090c0a', '#374151', '#9ca3af', '#ffffff',
  '#14532d', '#164e63', '#312e81', '#7c2d12',
];

const valueDescriptor = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function normalizeHex(raw) {
  const s = String(raw ?? '').trim().replace(/^#?/, '');
  if (/^[0-9a-f]{3}$/i.test(s)) {
    return `#${s[0]}${s[0]}${s[1]}${s[1]}${s[2]}${s[2]}`.toLowerCase();
  }
  if (/^[0-9a-f]{6}$/i.test(s)) return `#${s}`.toLowerCase();
  return null;
}

function hexToRgb(hex) {
  const norm = normalizeHex(hex) || '#000000';
  return [
    parseInt(norm.slice(1, 3), 16),
    parseInt(norm.slice(3, 5), 16),
    parseInt(norm.slice(5, 7), 16),
  ];
}

function rgbToHex(r, g, b) {
  const to2 = v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0');
  return `#${to2(r)}${to2(g)}${to2(b)}`;
}

function rgbToHsv(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return [h, s, max];
}

function hsvToRgb(h, s, v) {
  h = ((h % 360) + 360) % 360;
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0, g = 0, b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [(r + m) * 255, (g + m) * 255, (b + m) * 255];
}

function labelTextFor(input) {
  const explicit = input.getAttribute('aria-label');
  if (explicit) return explicit.trim();
  if (input.id) {
    const linked = document.querySelector(`label[for="${CSS.escape(input.id)}"]`);
    if (linked) return linked.textContent.trim();
  }
  const label = input.closest('label');
  if (label) {
    const parts = [];
    for (const node of label.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) parts.push(node.textContent);
      else if (node.nodeType === Node.ELEMENT_NODE && !node.classList.contains('jk-color') && node.tagName !== 'INPUT') {
        parts.push(node.textContent);
      }
    }
    const text = parts.join(' ').replace(/\s+/g, ' ').trim();
    if (text) return text;
  }
  return input.name || 'Color';
}

function enhanceRange(range) {
  if (!(range instanceof HTMLInputElement) || range.type !== 'range' || enhancedRanges.has(range)) return;
  enhancedRanges.add(range);

  function sync() {
    const min = range.min === '' ? 0 : Number(range.min);
    const max = range.max === '' ? 100 : Number(range.max);
    const val = Number(valueDescriptor.get.call(range));
    const span = max - min;
    const pct = span > 0 ? clamp(((val - min) / span) * 100, 0, 100) : 0;
    range.style.setProperty('--range-pct', `${pct.toFixed(2)}%`);
  }

  Object.defineProperty(range, 'value', {
    configurable: true,
    get() { return valueDescriptor.get.call(range); },
    set(next) {
      valueDescriptor.set.call(range, next);
      sync();
    },
  });

  range.addEventListener('input', sync);
  range.addEventListener('change', sync);
  sync();
}

function enhanceColor(input) {
  if (!(input instanceof HTMLInputElement) || input.type !== 'color' || enhancedColors.has(input) || input.closest('.jk-color')) {
    return;
  }
  enhancedColors.add(input);

  const label = labelTextFor(input);
  if (!input.hasAttribute('aria-label')) input.setAttribute('aria-label', label);

  const wrap = document.createElement('span');
  wrap.className = 'jk-color';

  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'jk-color-trigger';
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-expanded', 'false');

  const swatch = document.createElement('span');
  swatch.className = 'jk-color-swatch';
  const hexSpan = document.createElement('span');
  hexSpan.className = 'jk-color-hex';
  const caret = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  caret.setAttribute('class', 'jk-color-caret');
  caret.setAttribute('width', '14');
  caret.setAttribute('height', '14');
  caret.setAttribute('viewBox', '0 0 24 24');
  caret.setAttribute('fill', 'none');
  caret.setAttribute('stroke', 'currentColor');
  caret.setAttribute('stroke-width', '1.8');
  caret.setAttribute('stroke-linecap', 'round');
  caret.setAttribute('stroke-linejoin', 'round');
  caret.setAttribute('aria-hidden', 'true');
  caret.innerHTML = '<path d="m6 9 6 6 6-6"/>';

  trigger.append(swatch, hexSpan, caret);
  input.parentNode.insertBefore(wrap, input);
  wrap.append(input, trigger);
  input.tabIndex = -1;

  let popover = null;
  let cleanup = null;
  let hsv = rgbToHsv(...hexToRgb(valueDescriptor.get.call(input)));

  function currentHex() {
    return normalizeHex(valueDescriptor.get.call(input)) || '#000000';
  }

  let syncPopoverUI = null;

  function syncTrigger() {
    const hex = currentHex();
    swatch.style.background = hex;
    hexSpan.textContent = hex.toUpperCase();
    trigger.setAttribute('aria-label', `${labelTextFor(input)}: ${hex.toUpperCase()}`);
    trigger.disabled = input.disabled;
    syncPopoverUI?.();
  }

  Object.defineProperty(input, 'value', {
    configurable: true,
    get() { return valueDescriptor.get.call(input); },
    set(next) {
      const normalized = normalizeHex(next);
      valueDescriptor.set.call(input, normalized ?? next);
      hsv = rgbToHsv(...hexToRgb(currentHex()));
      syncTrigger();
    },
  });

  function commitHex(hex, fireChange = false) {
    const norm = normalizeHex(hex);
    if (!norm) return;
    valueDescriptor.set.call(input, norm);
    syncTrigger();
    input.dispatchEvent(new Event('input', { bubbles: true }));
    if (fireChange) input.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function closePopover(restoreFocus = false) {
    if (!popover) return;
    cleanup?.();
    cleanup = null;
    syncPopoverUI = null;
    popover.remove();
    popover = null;
    trigger.setAttribute('aria-expanded', 'false');
    if (closeActiveColor === closePopover) closeActiveColor = null;
    if (restoreFocus && trigger.isConnected) trigger.focus({ preventScroll: true });
  }

  function positionPopover() {
    if (!popover || !trigger.isConnected) return closePopover(false);
    const rect = trigger.getBoundingClientRect();
    const popRect = popover.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const openUp = spaceBelow < popRect.height && rect.top > popRect.height + 12;
    const top = openUp
      ? Math.max(8, rect.top - 6 - popRect.height)
      : Math.min(window.innerHeight - popRect.height - 8, rect.bottom + 6);
    const left = clamp(rect.left, 8, Math.max(8, window.innerWidth - popRect.width - 8));
    popover.style.top = `${Math.round(top)}px`;
    popover.style.left = `${Math.round(left)}px`;
  }

  function openPopover() {
    if (input.disabled) return;
    if (popover) {
      closePopover(true);
      return;
    }
    closeActiveColor?.(false);
    closeActiveColor = closePopover;

    hsv = rgbToHsv(...hexToRgb(currentHex()));

    popover = document.createElement('div');
    popover.className = 'jk-color-popover';
    popover.setAttribute('role', 'dialog');
    popover.setAttribute('aria-label', `${labelTextFor(input)} picker`);

    const pad = document.createElement('div');
    pad.className = 'jk-color-pad';
    pad.tabIndex = 0;
    pad.setAttribute('role', 'slider');
    pad.setAttribute('aria-label', 'Color saturation and brightness');
    const loupe = document.createElement('span');
    loupe.className = 'jk-color-loupe';
    pad.append(loupe);

    const hue = document.createElement('div');
    hue.className = 'jk-color-hue';
    hue.tabIndex = 0;
    hue.setAttribute('role', 'slider');
    hue.setAttribute('aria-label', 'Hue');
    hue.setAttribute('aria-valuemin', '0');
    hue.setAttribute('aria-valuemax', '360');
    const hueThumb = document.createElement('span');
    hueThumb.className = 'jk-color-hue-thumb';
    hue.append(hueThumb);

    const inputsRow = document.createElement('div');
    inputsRow.className = 'jk-color-inputs';

    const makeField = (name, type = 'number', extra = {}) => {
      const lbl = document.createElement('label');
      lbl.className = 'jk-color-field';
      const title = document.createElement('span');
      title.textContent = name;
      const fld = document.createElement('input');
      fld.type = type;
      fld.setAttribute('aria-label', name);
      Object.assign(fld, extra);
      lbl.append(fld, title);
      inputsRow.append(lbl);
      return fld;
    };

    const hexFld = makeField('HEX', 'text', { maxLength: 7, spellcheck: false });
    const rFld = makeField('R', 'number', { min: 0, max: 255 });
    const gFld = makeField('G', 'number', { min: 0, max: 255 });
    const bFld = makeField('B', 'number', { min: 0, max: 255 });

    const swatchesEl = document.createElement('div');
    swatchesEl.className = 'jk-color-swatches';
    for (const sw of QUICK_SWATCHES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'jk-color-dot';
      btn.style.background = sw;
      btn.setAttribute('aria-label', `Select color ${sw}`);
      btn.addEventListener('click', () => {
        hsv = rgbToHsv(...hexToRgb(sw));
        commitHex(sw, true);
      });
      swatchesEl.append(btn);
    }

    const actionsEl = document.createElement('div');
    actionsEl.className = 'jk-color-actions';
    if ('EyeDropper' in window) {
      const dropBtn = document.createElement('button');
      dropBtn.type = 'button';
      dropBtn.className = 'jk-color-mini-btn';
      dropBtn.textContent = 'Eyedropper';
      dropBtn.addEventListener('click', async () => {
        try {
          const picked = await new window.EyeDropper().open();
          if (picked?.sRGBHex) {
            hsv = rgbToHsv(...hexToRgb(picked.sRGBHex));
            commitHex(picked.sRGBHex, true);
          }
        } catch {}
      });
      actionsEl.append(dropBtn);
    }

    const copyBtn = document.createElement('button');
    copyBtn.type = 'button';
    copyBtn.className = 'jk-color-mini-btn';
    copyBtn.textContent = 'Copy HEX';
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(currentHex().toUpperCase());
        copyBtn.textContent = 'Copied';
        setTimeout(() => { if (copyBtn.isConnected) copyBtn.textContent = 'Copy HEX'; }, 1200);
      } catch {}
    });

    const doneBtn = document.createElement('button');
    doneBtn.type = 'button';
    doneBtn.className = 'jk-color-mini-btn';
    doneBtn.textContent = 'Done';
    doneBtn.addEventListener('click', () => closePopover(true));
    actionsEl.append(copyBtn, doneBtn);

    popover.append(pad, hue, inputsRow, swatchesEl, actionsEl);

    syncPopoverUI = () => {
      if (!popover) return;
      const [h, s, v] = hsv;
      const pureRgb = hsvToRgb(h, 1, 1);
      pad.style.background = `rgb(${Math.round(pureRgb[0])}, ${Math.round(pureRgb[1])}, ${Math.round(pureRgb[2])})`;
      loupe.style.left = `${(s * 100).toFixed(2)}%`;
      loupe.style.top = `${((1 - v) * 100).toFixed(2)}%`;
      hueThumb.style.left = `${((h / 360) * 100).toFixed(2)}%`;
      hue.setAttribute('aria-valuenow', String(Math.round(h)));
      const hex = currentHex();
      pad.setAttribute('aria-valuetext', `${hex.toUpperCase()}, saturation ${Math.round(s * 100)}%, brightness ${Math.round(v * 100)}%`);
      const [r, g, b] = hexToRgb(hex);
      if (document.activeElement !== hexFld) hexFld.value = hex.toUpperCase();
      if (document.activeElement !== rFld) rFld.value = String(r);
      if (document.activeElement !== gFld) gFld.value = String(g);
      if (document.activeElement !== bFld) bFld.value = String(b);
    };

    const bindDrag = (target, onMove) => {
      target.addEventListener('pointerdown', event => {
        if (event.button !== 0) return;
        event.preventDefault();
        target.setPointerCapture?.(event.pointerId);
        onMove(event, false);
        const move = e => onMove(e, false);
        const up = e => {
          target.removeEventListener('pointermove', move);
          target.removeEventListener('pointerup', up);
          target.removeEventListener('pointercancel', up);
          onMove(e, true);
        };
        target.addEventListener('pointermove', move);
        target.addEventListener('pointerup', up);
        target.addEventListener('pointercancel', up);
      });
    };

    bindDrag(pad, (event, commit) => {
      const rect = pad.getBoundingClientRect();
      const s = clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1);
      const v = clamp(1 - (event.clientY - rect.top) / Math.max(1, rect.height), 0, 1);
      hsv = [hsv[0], s, v];
      const [r, g, b] = hsvToRgb(...hsv);
      commitHex(rgbToHex(r, g, b), commit);
    });

    bindDrag(hue, (event, commit) => {
      const rect = hue.getBoundingClientRect();
      const h = clamp((event.clientX - rect.left) / Math.max(1, rect.width), 0, 1) * 360;
      hsv = [h, hsv[1], hsv[2]];
      const [r, g, b] = hsvToRgb(...hsv);
      commitHex(rgbToHex(r, g, b), commit);
    });

    pad.addEventListener('keydown', event => {
      const step = event.shiftKey ? 0.1 : 0.03;
      let [h, s, v] = hsv;
      if (event.key === 'ArrowRight') s = clamp(s + step, 0, 1);
      else if (event.key === 'ArrowLeft') s = clamp(s - step, 0, 1);
      else if (event.key === 'ArrowUp') v = clamp(v + step, 0, 1);
      else if (event.key === 'ArrowDown') v = clamp(v - step, 0, 1);
      else return;
      event.preventDefault();
      hsv = [h, s, v];
      const [r, g, b] = hsvToRgb(...hsv);
      commitHex(rgbToHex(r, g, b), true);
    });

    hue.addEventListener('keydown', event => {
      const step = event.shiftKey ? 15 : 3;
      let h = hsv[0];
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') h = (h + step) % 360;
      else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') h = (h - step + 360) % 360;
      else return;
      event.preventDefault();
      hsv = [h, hsv[1], hsv[2]];
      const [r, g, b] = hsvToRgb(...hsv);
      commitHex(rgbToHex(r, g, b), true);
    });

    hexFld.addEventListener('input', () => {
      const norm = normalizeHex(hexFld.value);
      if (norm) {
        hsv = rgbToHsv(...hexToRgb(norm));
        commitHex(norm, false);
      }
    });
    hexFld.addEventListener('change', () => {
      const norm = normalizeHex(hexFld.value);
      if (norm) {
        hsv = rgbToHsv(...hexToRgb(norm));
        commitHex(norm, true);
      } else {
        hexFld.value = currentHex().toUpperCase();
      }
    });

    const onRgbInput = (fireChange) => {
      const r = clamp(Number(rFld.value) || 0, 0, 255);
      const g = clamp(Number(gFld.value) || 0, 0, 255);
      const b = clamp(Number(bFld.value) || 0, 0, 255);
      hsv = rgbToHsv(r, g, b);
      commitHex(rgbToHex(r, g, b), fireChange);
    };
    for (const fld of [rFld, gFld, bFld]) {
      fld.addEventListener('input', () => onRgbInput(false));
      fld.addEventListener('change', () => onRgbInput(true));
    }

    const host = trigger.closest('dialog[open]') ?? document.body;
    host.append(popover);
    trigger.setAttribute('aria-expanded', 'true');
    syncPopoverUI();
    positionPopover();

    const onPointerDown = event => {
      if (popover?.contains(event.target) || trigger.contains(event.target)) return;
      closePopover(false);
    };
    const onKeyDown = event => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closePopover(true);
      }
    };
    const onResize = () => positionPopover();

    document.addEventListener('pointerdown', onPointerDown, true);
    popover.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);

    cleanup = () => {
      document.removeEventListener('pointerdown', onPointerDown, true);
      popover?.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }

  trigger.addEventListener('click', event => {
    event.preventDefault();
    openPopover();
  });

  input.addEventListener('input', () => {
    hsv = rgbToHsv(...hexToRgb(currentHex()));
    syncTrigger();
  });
  input.addEventListener('change', syncTrigger);
  const observer = new MutationObserver(syncTrigger);
  observer.observe(input, { attributes: true, attributeFilter: ['disabled', 'value'] });
  syncTrigger();
}

export function initCustomControls(root = document.body) {
  const scan = node => {
    if (!(node instanceof Element)) return;
    if (node.tagName === 'INPUT') {
      if (node.type === 'color') enhanceColor(node);
      else if (node.type === 'range') enhanceRange(node);
    }
    for (const el of node.querySelectorAll('input[type="color"]')) enhanceColor(el);
    for (const el of node.querySelectorAll('input[type="range"]')) enhanceRange(el);
  };
  scan(root);
  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      if (mutation.type === 'attributes') scan(mutation.target);
      else for (const node of mutation.addedNodes) scan(node);
    }
  });
  observer.observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['type'] });
  return () => {
    closeActiveColor?.(false);
    observer.disconnect();
  };
}
