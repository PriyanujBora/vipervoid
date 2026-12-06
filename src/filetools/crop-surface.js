import './crop-surface.css';
import { constrainCrop, orientedSize, resizeCrop } from './crop-geometry.js';

const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
const edges = { nw: 'top left', ne: 'top right', sw: 'bottom left', se: 'bottom right' };

function element(tag, className = '') {
  const node = document.createElement(tag);
  node.className = className;
  return node;
}

export function cropSurface(asset, onChange, onReset) {
  const container = element('section', 'crop-preview');
  const stage = element('div', 'crop-stage');
  const media = element('div', 'crop-media');
  const masks = element('div', 'crop-masks');
  const shade = element('div', 'crop-shade');
  const outline = element('div', 'crop-outline');
  const instructions = element('p', 'crop-instructions');
  const footer = element('div', 'button-row');
  const reset = element('button', 'button crop-reset');
  const status = element('p', 'visually-hidden');
  const fields = element('div', 'field-grid crop-fields');
  let size, aspect, rectangle;
  container.hidden = true;
  fields.hidden = true;
  container.setAttribute('aria-label', 'Crop preview');
  instructions.id = 'crop-instructions';
  instructions.textContent = 'Drag to move the crop or resize it from a corner. Arrow keys adjust by 1 px. Hold Shift for 10 px.';
  reset.type = 'button';
  reset.textContent = 'Reset crop';
  reset.addEventListener('click', onReset);
  status.setAttribute('aria-live', 'polite');
  media.append(asset);
  masks.append(shade);
  stage.append(media, masks, outline);
  footer.append(instructions, reset);
  container.append(stage, footer, status);

  const numeric = new Map();
  for (const [key, name] of [['left', 'Crop left'], ['top', 'Crop top'], ['width', 'Crop width'], ['height', 'Crop height']]) {
    const label = element('label', 'input-label');
    const control = element('input');
    control.type = 'number';
    control.inputMode = 'numeric';
    control.step = '1';
    control.min = key === 'left' || key === 'top' ? '0' : '1';
    control.name = 'crop-' + key;
    label.append(`${name} (px)`, control);
    fields.append(label);
    numeric.set(key, control);
    control.addEventListener('change', () => {
      const value = control.valueAsNumber;
      if (!Number.isFinite(value)) return draw();
      const next = (key === 'width' || key === 'height')
        ? resizeCrop(size, rectangle, aspect, 'se', key === 'width' ? value - rectangle.width : 0, key === 'height' ? value - rectangle.height : 0)
        : { ...rectangle, [key]: value };
      apply(next, true);
    });
  }

  function announce() {
    status.textContent = `${rectangle.width} by ${rectangle.height} pixels, ${rectangle.left} from the left and ${rectangle.top} from the top.`;
  }

  function draw() {
    for (const node of [outline, shade]) {
      node.style.left = `${rectangle.left / size.width * 100}%`;
      node.style.top = `${rectangle.top / size.height * 100}%`;
      node.style.width = `${rectangle.width / size.width * 100}%`;
      node.style.height = `${rectangle.height / size.height * 100}%`;
    }
    for (const [key, control] of numeric) {
      control.max = ({ left: size.width - rectangle.width, top: size.height - rectangle.height, width: size.width - rectangle.left, height: size.height - rectangle.top })[key];
      control.value = rectangle[key];
    }
  }

  function apply(next, announceChange) {
    rectangle = constrainCrop(size, next);
    draw();
    onChange({ ...rectangle });
    if (announceChange) announce();
  }

  function makeHandle(corner = '') {
    const handle = element('button', corner ? `crop-handle crop-${corner}` : 'crop-move');
    handle.type = 'button';
    handle.setAttribute('aria-label', corner ? `Resize crop from ${edges[corner]}` : 'Move crop rectangle');
    handle.setAttribute('aria-describedby', instructions.id);
    if (!corner) handle.addEventListener('dblclick', onReset);
    outline.append(handle);
    const adjusted = (base, dx, dy) => corner ? resizeCrop(size, base, aspect, corner, dx, dy) : { ...base, left: base.left + dx, top: base.top + dy };
    let drag;
    handle.addEventListener('pointerdown', event => {
      if (event.button !== 0 || drag) return;
      const bounds = stage.getBoundingClientRect();
      drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, base: { ...rectangle }, bounds };
      handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener('pointermove', event => {
      if (event.pointerId !== drag?.pointer) return;
      apply(adjusted(drag.base, (event.clientX - drag.x) / drag.bounds.width * size.width, (event.clientY - drag.y) / drag.bounds.height * size.height), false);
    });
    handle.addEventListener('lostpointercapture', event => {
      if (event.pointerId !== drag?.pointer) return;
      drag = undefined;
      announce();
    });
    handle.addEventListener('keydown', event => {
      const direction = keys[event.key];
      if (!direction) return;
      event.preventDefault();
      const step = event.shiftKey ? 10 : 1;
      apply(adjusted(rectangle, direction[0] * step, direction[1] * step), true);
    });
  }
  makeHandle();
  for (const corner of Object.keys(edges)) makeHandle(corner);

  return {
    container, fields,
    display(width, height, angle, flip) {
      size = orientedSize(width, height, angle);
      stage.style.setProperty('--crop-aspect', size.width / size.height);
      asset.style.width = `${width / size.width * 100}%`;
      asset.style.height = `${height / size.height * 100}%`;
      const sx = ['Horizontal', 'Both'].includes(flip) ? -1 : 1;
      const sy = ['Vertical', 'Both'].includes(flip) ? -1 : 1;
      asset.style.transform = `translate(-50%, -50%) scale(${sx}, ${sy}) rotate(${Number(angle || 0)}deg)`;
      container.hidden = fields.hidden = false;
    },
    select(next, fixedAspect) {
      aspect = fixedAspect;
      apply(next, true);
    },
  };
}
