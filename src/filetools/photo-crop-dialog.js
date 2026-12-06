import { cropAspect, fitCrop } from './crop-geometry.js';
import { cropSurface } from './crop-surface.js';
import { rectifyImage } from './perspective.js';
import { image } from './shared.js';

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  if (tag === 'button') node.type = 'button';
  return node;
}

function savedSelection(rect) {
  const values = rect?.trim().split(',').map(Number);
  if (values?.length !== 4 || values.some(value => !Number.isFinite(value))) return null;
  const [left, top, width, height] = values;
  return { left, top, width, height };
}

export function photoCropDialog(container, file, values, onApply) {
  const opener = document.activeElement;
  const dialog = element('dialog', null, 'photo-crop-dialog');
  const heading = element('h2', 'Crop photo');
  heading.id = 'photo-crop-heading';
  heading.tabIndex = -1;
  const description = element('p', 'Set the crop on the perspective-corrected source, before rotation and export sizing.');
  const toolbar = element('div', null, 'button-row');
  const cancel = element('button', 'Cancel', 'button');
  const apply = element('button', 'Apply crop', 'button primary');
  const status = element('p', 'Loading crop preview…');
  status.setAttribute('role', 'status');
  toolbar.append(cancel, apply);
  dialog.append(heading, description, status, toolbar);
  dialog.setAttribute('aria-labelledby', heading.id);
  let active = true;
  let selection;
  let aspectOption;
  apply.disabled = true;
  cancel.addEventListener('click', () => dialog.close());
  apply.addEventListener('click', () => {
    if (!selection) return;
    const { left, top, width, height } = selection;
    onApply([left, top, width, height].join(', '), aspectOption === 'Free' ? 'Original' : aspectOption);
    dialog.close();
  });
  dialog.addEventListener('keydown', event => {
    if (event.key !== 'Tab') return;
    const stops = [...dialog.querySelectorAll('button:not(:disabled), select:not(:disabled), input:not(:disabled)')].filter(node => node.getClientRects().length);
    const first = stops[0];
    const last = stops.at(-1);
    if (event.shiftKey && (document.activeElement === first || document.activeElement === heading)) {
      event.preventDefault();
      last?.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first?.focus();
    }
  });
  dialog.addEventListener('close', () => {
    active = false;
    dialog.remove();
    if (opener?.isConnected) opener.focus({ preventScroll: true });
  }, { once: true });
  container.append(dialog);
  dialog.showModal();
  heading.focus();

  image(file).then(bitmap => {
    if (!active) return;
    const source = rectifyImage(bitmap, values.perspective);
    if (source instanceof HTMLImageElement) source.alt = 'Photo crop source';
    else source.setAttribute('aria-label', 'Perspective-corrected photo source');
    const size = { width: source.naturalWidth || source.width, height: source.naturalHeight || source.height };
    const prior = savedSelection(values.rect);
    const preset = values.ratio || 'Original';
    const presetAspect = cropAspect(size, preset);
    aspectOption = prior && (preset === 'Original' || Math.abs(prior.width - prior.height * presetAspect) > 1) ? 'Free' : preset;
    function currentAspect() { return cropAspect(size, aspectOption); }
    const cropper = cropSurface(source, rect => { selection = rect; }, () => cropper.select(fitCrop(size, currentAspect()), currentAspect()));
    const aspectLabel = element('label', 'Crop aspect ratio', 'input-label');
    const select = element('select');
    for (const option of ['Free', 'Original', '1:1', '4:5', '3:2', '4:3', '16:9', '9:16']) select.add(new Option(option));
    select.value = aspectOption;
    select.addEventListener('change', () => {
      aspectOption = select.value;
      cropper.select(aspectOption === 'Free' ? selection : fitCrop(size, currentAspect()), currentAspect());
    });
    aspectLabel.append(select);
    status.remove();
    toolbar.before(cropper.container, aspectLabel, cropper.fields);
    cropper.display(size.width, size.height, 0, 'None');
    cropper.select(prior || fitCrop(size, currentAspect()), currentAspect());
    apply.disabled = false;
  }).catch(error => {
    if (active) status.textContent = error.message;
  });
  return () => {
    active = false;
    if (dialog.open) dialog.close();
    dialog.remove();
  };
}
