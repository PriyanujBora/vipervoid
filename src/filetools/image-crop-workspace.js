import { cropAspect, fitCrop } from './crop-geometry.js';
import { cropSurface } from './crop-surface.js';
import { settings } from './shared.js';

function control(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  if (tag === 'button') node.type = 'button';
  return node;
}

export function imageCropWorkspace(tool) {
  return (container, context) => {
    const actions = control('div', null, 'button-row');
    const choose = control('button', 'Choose image', 'button');
    choose.addEventListener('click', context.pickFiles);
    actions.append(choose);
    container.append(actions);
    const file = context.files.at(-1);
    if (!file) return;

    const image = control('img');
    image.alt = 'Source image';
    const url = URL.createObjectURL(file);
    const values = settings(tool.fields, context.values);
    values.ratio = 'Free';
    let active = true;
    let selection;
    const cropper = cropSurface(image, rect => { selection = rect; }, () => resetCrop(true));
    const settingsRow = control('div', null, 'field-grid');
    for (const key of ['ratio', 'format']) {
      const spec = tool.fields.find(item => item.key === key);
      const label = control('label', spec.label, 'input-label');
      const select = control('select');
      select.name = key;
      const options = key === 'ratio' ? ['Free', ...spec.options] : spec.options;
      for (const option of options) select.add(new Option(option, option));
      select.value = values[key];
      select.addEventListener('change', () => {
        values[key] = select.value;
        if (key === 'ratio') resetCrop();
      });
      label.append(select);
      settingsRow.append(label);
    }
    const save = control('button', 'Export image', 'button primary');
    save.disabled = true;
    actions.append(save);
    container.append(cropper.container, settingsRow, cropper.fields);

    function resetCrop(force = false) {
      if (!image.naturalWidth || !image.naturalHeight) return;
      const size = { width: image.naturalWidth, height: image.naturalHeight };
      const aspect = cropAspect(size, values.ratio);
      cropper.display(size.width, size.height, 0, 'None');
      cropper.select(!force && values.ratio === 'Free' && selection ? selection : fitCrop(size, aspect), aspect);
    }

    image.src = url;
    image.decode().then(() => {
      if (!active) return;
      resetCrop();
      save.disabled = false;
    }).catch(() => {
      if (active) context.setError('The browser could not decode this image.');
    });
    save.addEventListener('click', async () => {
      if (!selection) return;
      save.disabled = true;
      const { left, top, width, height } = selection;
      try {
        const result = await tool.run({ files: [file], values: { ...values, rect: [left, top, width, height].join(',') } });
        if (active) {
          context.setResult(result);
          context.remember();
        }
      } catch (error) {
        if (active) context.setError(error.message);
      } finally {
        if (active) save.disabled = false;
      }
    });
    return () => {
      active = false;
      URL.revokeObjectURL(url);
    };
  };
}
