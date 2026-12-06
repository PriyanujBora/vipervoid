const limit = (value, lower, upper) => Math.min(upper, Math.max(lower, value));

export function orientedSize(width, height, angle) {
  return Number(angle) % 180 ? { width: height, height: width } : { width, height };
}

export function cropAspect(size, value) {
  if (value === 'Free') return 0;
  if (!value || value === 'Original') return size.width / size.height;
  const [width, height] = value.split(':').map(Number);
  if (!(width > 0 && height > 0)) throw new Error('Choose a valid crop aspect ratio.');
  return width / height;
}

export function fitCrop(size, aspect, horizontal = 50, vertical = 50) {
  if (!aspect) return { left: 0, top: 0, ...size };
  const width = Math.max(1, Math.round(Math.min(size.width, size.height * aspect)));
  const height = Math.max(1, Math.round(Math.min(size.height, size.width / aspect)));
  return { left: Math.round((size.width - width) * horizontal / 100), top: Math.round((size.height - height) * vertical / 100), width, height };
}

export function constrainCrop(size, rectangle) {
  const width = limit(Math.round(rectangle.width), 1, size.width);
  const height = limit(Math.round(rectangle.height), 1, size.height);
  return {
    left: limit(Math.round(rectangle.left), 0, size.width - width),
    top: limit(Math.round(rectangle.top), 0, size.height - height),
    width,
    height,
  };
}

export function checkedCrop(size, rectangle) {
  const { left, top, width, height } = rectangle;
  if (![left, top, width, height].every(Number.isInteger) || left < 0 || top < 0 || width < 1 || height < 1 || left + width > size.width || top + height > size.height) {
    throw new Error('The crop rectangle must fit inside the source frame.');
  }
  return { left, top, width, height };
}

export function resizeCrop(size, rectangle, aspect, corner, dx, dy) {
  const west = corner.includes('w');
  const north = corner.includes('n');
  const anchorX = west ? rectangle.left + rectangle.width : rectangle.left;
  const anchorY = north ? rectangle.top + rectangle.height : rectangle.top;
  const availableWidth = west ? anchorX : size.width - anchorX;
  const availableHeight = north ? anchorY : size.height - anchorY;
  const horizontal = west ? -dx : dx;
  const vertical = north ? -dy : dy;
  let width = rectangle.width + horizontal;
  let height = rectangle.height + vertical;
  if (aspect) {
    const aim = Math.abs(horizontal) >= Math.abs(vertical * aspect) ? width : height * aspect;
    width = limit(aim, 1, Math.min(availableWidth, availableHeight * aspect));
    height = width / aspect;
  }
  width = limit(Math.round(width), 1, availableWidth);
  height = limit(Math.round(height), 1, availableHeight);
  return { left: west ? anchorX - width : anchorX, top: north ? anchorY - height : anchorY, width, height };
}
