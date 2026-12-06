import { useEffect, useRef, useState } from 'react';

// The width of a DOM element, kept up to date as the window or layout changes.
// Returns [ref, width]; width is 0 until the element is on screen.
export default function useElementWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}
