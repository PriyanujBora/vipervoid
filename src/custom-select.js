const wrapped = new WeakSet();
let closeActive = null;

function fieldLabelFor(select) {
  const explicit = select.getAttribute('aria-label');
  if (explicit) return explicit.trim();
  if (select.id) {
    const linked = document.querySelector(`label[for="${CSS.escape(select.id)}"]`);
    if (linked) return linked.textContent.trim();
  }
  const label = select.closest('label');
  if (label) {
    const parts = [];
    for (const node of label.childNodes) {
      if (node.nodeType === Node.TEXT_NODE) parts.push(node.textContent);
      else if (node.nodeType === Node.ELEMENT_NODE && node.tagName !== 'SELECT' && !node.classList.contains('jk-select')) {
        parts.push(node.textContent);
      }
    }
    const text = parts.join(' ').replace(/\s+/g, ' ').trim();
    if (text) return text;
  }
  return select.name || 'Option';
}

function chevronSvg() {
  return '<svg class="jk-select-chevron" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
}

function checkSvg() {
  return '<svg class="jk-select-check" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
}

function createOptionMenu({ trigger, label, options, value, minWidth = 170, onSelect }) {
  closeActive?.(false);

  const menu = document.createElement('div');
  menu.className = 'jk-select-menu';
  menu.setAttribute('role', 'listbox');
  menu.setAttribute('aria-label', label);

  const optionButtons = [];
  for (const option of options) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'jk-select-option';
    btn.setAttribute('role', 'option');
    const isSelected = option.value === value;
    btn.setAttribute('aria-selected', String(isSelected));
    btn.disabled = Boolean(option.disabled);
    if (option.lang) btn.lang = option.lang;
    const text = document.createElement('span');
    text.className = 'jk-select-option-label';
    text.textContent = option.label;
    btn.append(text);
    if (isSelected) btn.insertAdjacentHTML('beforeend', checkSvg());
    btn.addEventListener('click', event => {
      event.preventDefault();
      event.stopPropagation();
      if (!btn.disabled) {
        closeMenu(true);
        onSelect(option.value);
      }
    });
    menu.append(btn);
    optionButtons.push(btn);
  }

  let cleanupListeners = null;

  function closeMenu(restoreFocus = false) {
    if (!menu.isConnected) return;
    cleanupListeners?.();
    cleanupListeners = null;
    menu.remove();
    trigger.setAttribute('aria-expanded', 'false');
    if (closeActive === closeMenu) closeActive = null;
    if (restoreFocus && trigger.isConnected) trigger.focus({ preventScroll: true });
  }

  function positionMenu() {
    if (!menu.isConnected || !trigger.isConnected) return closeMenu(false);
    const rect = trigger.getBoundingClientRect();
    const maxWidth = Math.min(360, window.innerWidth - 16);
    menu.style.minWidth = `${Math.min(Math.max(rect.width, minWidth), maxWidth)}px`;
    menu.style.maxWidth = `${maxWidth}px`;
    const menuRect = menu.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom - 8;
    const spaceAbove = rect.top - 8;
    const openUp = spaceBelow < menuRect.height && spaceAbove > spaceBelow;
    const available = Math.max(120, openUp ? spaceAbove : spaceBelow);
    menu.style.maxHeight = `${Math.min(320, available)}px`;
    const finalRect = menu.getBoundingClientRect();
    const top = openUp ? Math.max(8, rect.top - 6 - finalRect.height) : Math.min(window.innerHeight - finalRect.height - 8, rect.bottom + 6);
    const rtl = getComputedStyle(trigger).direction === 'rtl';
    const rawLeft = rtl ? rect.right - finalRect.width : rect.left;
    const left = Math.max(8, Math.min(rawLeft, window.innerWidth - finalRect.width - 8));
    menu.style.top = `${Math.round(top)}px`;
    menu.style.left = `${Math.round(left)}px`;
  }

  closeActive = closeMenu;
  const host = trigger.closest('dialog[open]') ?? document.body;
  host.append(menu);
  trigger.setAttribute('aria-expanded', 'true');
  positionMenu();

  const enabled = () => optionButtons.filter(btn => !btn.disabled);
  const activeOption = optionButtons.find(btn => btn.getAttribute('aria-selected') === 'true' && !btn.disabled) ?? enabled()[0];
  activeOption?.focus({ preventScroll: true });
  activeOption?.scrollIntoView({ block: 'nearest' });

  const onKeyDown = event => {
    const list = enabled();
    if (!list.length) return;
    const index = list.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      list[(index + 1) % list.length].focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      list[(index - 1 + list.length) % list.length].focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      list[0].focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      list.at(-1).focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeMenu(true);
    } else if (event.key === 'Tab') {
      closeMenu(false);
    }
  };

  const onPointerDown = event => {
    if (menu.contains(event.target) || trigger.contains(event.target)) return;
    closeMenu(false);
  };

  const onScroll = event => {
    if (event.target instanceof Node && menu.contains(event.target)) return;
    closeMenu(false);
  };

  const onResize = () => positionMenu();

  menu.addEventListener('keydown', onKeyDown);
  document.addEventListener('pointerdown', onPointerDown, true);
  window.addEventListener('scroll', onScroll, true);
  window.addEventListener('resize', onResize);

  cleanupListeners = () => {
    menu.removeEventListener('keydown', onKeyDown);
    document.removeEventListener('pointerdown', onPointerDown, true);
    window.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('resize', onResize);
  };

  return closeMenu;
}

export function openOptionMenu({ trigger, label, options, value, minWidth = 170, onSelect }) {
  if (!trigger) return;
  if (trigger.getAttribute('aria-expanded') === 'true') {
    closeActive?.(true);
    return;
  }
  return createOptionMenu({ trigger, label, options, value, minWidth, onSelect });
}

function enhance(select) {
  if (!(select instanceof HTMLSelectElement) || wrapped.has(select) || select.multiple || select.size > 1 || select.closest('.jk-select')) {
    return;
  }
  wrapped.add(select);
  const baseLabel = fieldLabelFor(select);
  if (!select.hasAttribute('aria-label') && baseLabel) select.setAttribute('aria-label', baseLabel);

  const wrapper = document.createElement('span');
  wrapper.className = 'jk-select';
  const trigger = document.createElement('button');
  trigger.type = 'button';
  trigger.className = 'jk-select-trigger';
  trigger.setAttribute('aria-haspopup', 'listbox');
  trigger.setAttribute('aria-expanded', 'false');
  if (select.id) trigger.dataset.selectFor = select.id;
  else if (select.name) trigger.dataset.selectName = select.name;

  const labelSpan = document.createElement('span');
  labelSpan.className = 'jk-select-label';
  trigger.append(labelSpan);
  trigger.insertAdjacentHTML('beforeend', chevronSvg());

  select.parentNode.insertBefore(wrapper, select);
  wrapper.append(select, trigger);
  select.tabIndex = -1;

  function selectedOption() {
    return select.selectedOptions[0] ?? select.options[select.selectedIndex] ?? select.options[0] ?? null;
  }

  function sync() {
    const option = selectedOption();
    const text = option ? option.textContent.trim() : '';
    labelSpan.textContent = text;
    if (option?.lang) labelSpan.lang = option.lang;
    else labelSpan.removeAttribute('lang');
    const fieldLabel = fieldLabelFor(select);
    trigger.setAttribute('aria-label', text ? `${fieldLabel}: ${text}` : fieldLabel);
    trigger.disabled = select.disabled;
    wrapper.classList.toggle('is-disabled', select.disabled);
  }

  function selectValue(value) {
    const changed = select.value !== value;
    select.value = value;
    sync();
    if (changed) {
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
    }
  }

  function openMenu() {
    if (select.disabled) return;
    if (trigger.getAttribute('aria-expanded') === 'true') {
      closeActive?.(true);
      return;
    }
    createOptionMenu({
      trigger,
      label: fieldLabelFor(select),
      minWidth: 0,
      value: select.value,
      options: [...select.options].map(option => ({
        value: option.value,
        label: option.textContent.trim(),
        disabled: option.disabled,
        lang: option.lang,
      })),
      onSelect: selectValue,
    });
  }

  trigger.addEventListener('click', event => {
    event.preventDefault();
    openMenu();
  });

  trigger.addEventListener('keydown', event => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
      event.preventDefault();
      openMenu();
    }
  });

  select.addEventListener('change', sync);
  const optionObserver = new MutationObserver(sync);
  optionObserver.observe(select, { attributes: true, attributeFilter: ['disabled'], childList: true, subtree: true, characterData: true });
  sync();
}

export function initCustomSelects(root = document.body) {
  const scan = node => {
    if (!(node instanceof Element)) return;
    if (node.tagName === 'SELECT') enhance(node);
    for (const select of node.querySelectorAll('select')) enhance(select);
  };
  scan(root);
  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) scan(node);
    }
    if (closeActive && !document.querySelector('.jk-select-trigger[aria-expanded="true"]')) {
      closeActive(false);
    }
  });
  observer.observe(root, { childList: true, subtree: true });
  return observer;
}
