const WARMUP_DELAY = 1150;
const WARM_WINDOW = 600;
const GAP = 8;
const EDGE = 8;

let initialized = false;
let tooltipEl = null;
let textEl = null;
let kbdEl = null;
let activeTrigger = null;
let pendingTrigger = null;
let openTimer = 0;
let warmUntil = 0;

function ensureTooltipEl(host) {
  if (!tooltipEl) {
    tooltipEl = document.createElement('div');
    tooltipEl.id = 'vipervoid-tooltip';
    tooltipEl.className = 'vipervoid-tooltip';
    tooltipEl.setAttribute('role', 'tooltip');
    tooltipEl.setAttribute('aria-hidden', 'true');
    textEl = document.createElement('span');
    textEl.className = 'vipervoid-tooltip-label';
    kbdEl = document.createElement('kbd');
    kbdEl.className = 'vipervoid-tooltip-kbd';
    kbdEl.hidden = true;
    tooltipEl.append(textEl, kbdEl);
  }
  const targetHost = host || document.body;
  if (tooltipEl.parentElement !== targetHost) {
    targetHost.append(tooltipEl);
  }
  return tooltipEl;
}

function resolveTrigger(node) {
  if (!(node instanceof Element)) return null;
  return node.closest('[data-tooltip], [data-tooltip-collapsed], [title]:not(iframe)');
}

function readTooltipMeta(trigger) {
  if (!trigger || !trigger.isConnected) return null;
  if (trigger.matches(':disabled, [aria-disabled="true"]')) return null;

  const nativeTitle = trigger.getAttribute('title');
  if (nativeTitle && trigger.tagName !== 'IFRAME') {
    trigger.dataset.tooltip = nativeTitle;
    trigger.removeAttribute('title');
  }

  const collapsed = document.documentElement.classList.contains('sidebar-collapsed');
  let label = trigger.dataset.tooltip || '';
  let side = trigger.dataset.tooltipSide || '';

  if (trigger.dataset.tooltipCollapsed && collapsed) {
    label = trigger.dataset.tooltipCollapsed;
    if (!side) side = 'right';
  }

  if (!label) return null;
  return {
    label,
    kbd: trigger.dataset.tooltipKbd || '',
    side: side || 'top'
  };
}

function clearTimer() {
  if (openTimer) {
    clearTimeout(openTimer);
    openTimer = 0;
  }
  pendingTrigger = null;
}

function hideTooltip(keepWarm = true) {
  clearTimer();
  if (activeTrigger) {
    if (activeTrigger.getAttribute('aria-describedby') === 'vipervoid-tooltip') {
      activeTrigger.removeAttribute('aria-describedby');
    }
    activeTrigger = null;
  }
  if (tooltipEl) {
    tooltipEl.classList.remove('open');
    tooltipEl.setAttribute('aria-hidden', 'true');
  }
  if (keepWarm) {
    warmUntil = performance.now() + WARM_WINDOW;
  } else {
    warmUntil = 0;
  }
}

function positionTooltip(trigger, preferredSide) {
  const el = tooltipEl;
  if (!el) return;
  const rect = trigger.getBoundingClientRect();
  const tipRect = el.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  let side = preferredSide;
  if (side === 'top' && rect.top - tipRect.height - GAP < EDGE) side = 'bottom';
  else if (side === 'bottom' && rect.bottom + tipRect.height + GAP > vh - EDGE) side = 'top';
  else if (side === 'right' && rect.right + tipRect.width + GAP > vw - EDGE) side = 'top';

  let left = 0;
  let top = 0;

  if (side === 'right') {
    left = rect.right + GAP;
    top = rect.top + (rect.height - tipRect.height) / 2;
  } else {
    left = rect.left + (rect.width - tipRect.width) / 2;
    top = side === 'bottom' ? rect.bottom + GAP : rect.top - tipRect.height - GAP;
  }

  left = Math.max(EDGE, Math.min(left, vw - tipRect.width - EDGE));
  top = Math.max(EDGE, Math.min(top, vh - tipRect.height - EDGE));

  el.dataset.side = side;
  el.style.left = `${Math.round(left)}px`;
  el.style.top = `${Math.round(top)}px`;
}

function showTooltip(trigger, meta, instant) {
  if (!trigger.isConnected) return;
  const host = trigger.closest('dialog[open]') || document.body;
  const el = ensureTooltipEl(host);

  if (activeTrigger && activeTrigger !== trigger && activeTrigger.getAttribute('aria-describedby') === 'vipervoid-tooltip') {
    activeTrigger.removeAttribute('aria-describedby');
  }

  activeTrigger = trigger;
  textEl.textContent = meta.label;
  if (meta.kbd) {
    kbdEl.textContent = meta.kbd;
    kbdEl.hidden = false;
  } else {
    kbdEl.textContent = '';
    kbdEl.hidden = true;
  }

  el.dataset.instant = instant ? 'true' : 'false';
  el.setAttribute('aria-hidden', 'false');
  el.classList.remove('open');
  positionTooltip(trigger, meta.side);
  trigger.setAttribute('aria-describedby', 'vipervoid-tooltip');
  el.classList.add('open');
}

function scheduleTrigger(trigger) {
  const meta = readTooltipMeta(trigger);
  if (!meta) {
    if (activeTrigger || pendingTrigger) hideTooltip(true);
    return;
  }

  if (activeTrigger === trigger) {
    const liveMeta = readTooltipMeta(trigger);
    if (liveMeta) showTooltip(trigger, liveMeta, true);
    return;
  }

  clearTimer();
  const isWarm = Boolean(activeTrigger) || performance.now() <= warmUntil;

  if (isWarm) {
    showTooltip(trigger, meta, true);
    return;
  }

  pendingTrigger = trigger;
  openTimer = window.setTimeout(() => {
    openTimer = 0;
    const target = pendingTrigger;
    pendingTrigger = null;
    if (!target || !target.isConnected) return;
    const freshMeta = readTooltipMeta(target);
    if (freshMeta) showTooltip(target, freshMeta, false);
  }, WARMUP_DELAY);
}

export function initTooltips() {
  if (initialized) return;
  initialized = true;

  document.addEventListener('pointerover', event => {
    if (event.pointerType === 'touch') return;
    const trigger = resolveTrigger(event.target);
    if (!trigger) {
      if (activeTrigger || pendingTrigger) hideTooltip(true);
      return;
    }
    if (trigger === activeTrigger || trigger === pendingTrigger) return;
    scheduleTrigger(trigger);
  }, true);

  document.addEventListener('pointerout', event => {
    if (event.pointerType === 'touch') return;
    const trigger = resolveTrigger(event.target);
    if (!trigger) return;
    const related = resolveTrigger(event.relatedTarget);
    if (related === trigger) return;
    if (related) {
      scheduleTrigger(related);
      return;
    }
    if (trigger === activeTrigger || trigger === pendingTrigger) {
      hideTooltip(true);
    }
  }, true);

  document.addEventListener('focusin', event => {
    const trigger = resolveTrigger(event.target);
    if (!trigger) return;
    if (!event.target.matches(':focus-visible')) return;
    scheduleTrigger(trigger);
  }, true);

  document.addEventListener('focusout', event => {
    if (event.target === activeTrigger || event.target === pendingTrigger) {
      hideTooltip(true);
    }
  }, true);

  document.addEventListener('pointerdown', () => hideTooltip(false), true);
  document.addEventListener('click', () => hideTooltip(false), true);
  document.addEventListener('scroll', () => hideTooltip(false), true);
  window.addEventListener('resize', () => hideTooltip(false), { passive: true });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && activeTrigger) {
      hideTooltip(false);
    }
  }, true);
}
