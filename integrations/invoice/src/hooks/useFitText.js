import { useLayoutEffect } from 'react';

// Shrinks a box's font, half a point at a time, until its text fits (long names in a one-line spot).
// Works on the DOM node directly so the PDF, which photographs the page, gets the same size.
export default function useFitText(ref, enabled, fontSize, deps) {
  useLayoutEffect(() => {
    const node = ref.current;
    if (!node) return;
    node.style.fontSize = `${fontSize}pt`;
    if (!enabled) return;
    let size = fontSize;
    while (size > 5 && (node.scrollHeight > node.clientHeight + 1 || node.scrollWidth > node.clientWidth + 1)) {
      size -= 0.5;
      node.style.fontSize = `${size}pt`;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, fontSize, ...deps]);
}
