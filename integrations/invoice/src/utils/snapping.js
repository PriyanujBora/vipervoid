// Canva-style smart guides: while an element is dragged, its edges and centre snap to the page's
// edges and centre and to the other elements'. Rotated elements neither snap nor attract.

const lines = (start, size) => [start, start + size / 2, start + size];

// The closest pairing of one of `own` (positions on the dragged box) with one of `targets`.
const closest = (own, targets, threshold) => {
  let best = null;
  for (const [index, position] of own.entries()) {
    for (const target of targets) {
      const distance = Math.abs(target - position);
      if (distance <= threshold && (!best || distance < best.distance)) best = { distance, shift: target - position, target, index };
    }
  }
  return best;
};

/**
 * @param box       { x, y, width, height } of the element being dragged
 * @param others    the other elements
 * @param page      { width, height }
 * @param threshold how close (in points) counts as "on the line"
 * @returns { x, y, guides } — the snapped position, and guide lines to draw: { vertical: bool, position }
 */
export const snapBox = (box, others, page, threshold) => {
  const upright = others.filter((element) => !element.rotation);
  const xTargets = [...lines(0, page.width), ...upright.flatMap((element) => lines(element.x, element.width))];
  const yTargets = [...lines(0, page.height), ...upright.flatMap((element) => lines(element.y, element.height))];

  const snapX = closest(lines(box.x, box.width), xTargets, threshold);
  const snapY = closest(lines(box.y, box.height), yTargets, threshold);

  const guides = [];
  if (snapX) guides.push({ vertical: true, position: snapX.target });
  if (snapY) guides.push({ vertical: false, position: snapY.target });
  return { x: box.x + (snapX?.shift ?? 0), y: box.y + (snapY?.shift ?? 0), guides };
};
