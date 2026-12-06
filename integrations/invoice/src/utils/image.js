export const loadImage = (src) =>
  new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not load the image'));
    image.src = src;
  });

const ACCEPTED = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
// The backend accepts up to about 2,000,000 characters per image.
const MAX_LENGTH = 1500000;

/**
 * An uploaded picture (logo, signature, stamp) as a data: URL small enough to keep in the template:
 * at most `maxSide` pixels on its longer side. PNG keeps transparency; photos become JPEG.
 * Returns { src, width, height } in pixels.
 */
export const fileToImageDataUrl = async (file, maxSide = 1000) => {
  if (!ACCEPTED.includes(file.type)) throw new Error('Use a PNG, JPEG, WebP or GIF picture.');

  const url = URL.createObjectURL(file);
  try {
    const image = await loadImage(url);
    const keepsTransparency = file.type !== 'image/jpeg';
    for (let side = maxSide; side >= 200; side = Math.round(side * 0.7)) {
      const scale = Math.min(1, side / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
      const src = keepsTransparency ? canvas.toDataURL('image/png') : canvas.toDataURL('image/jpeg', 0.85);
      if (src.length <= MAX_LENGTH) return { src, width: canvas.width, height: canvas.height };
    }
    throw new Error('This picture is too large even after shrinking it. Try a smaller one.');
  } finally {
    URL.revokeObjectURL(url);
  }
};
