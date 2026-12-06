import { useLayoutEffect, useRef, useState } from 'react';
import Paper from './Paper';
import useElementWidth from '../../hooks/useElementWidth';
import { PX_PER_PT } from '../../utils/design';

// A Paper scaled to fit the width it is given (never larger than `maxScale`), for thumbnails,
// saved bills and the page being filled in. Takes every Paper prop.
export default function PaperView({ maxScale = 1.25, className = '', ...paperProps }) {
  const [boxRef, width] = useElementWidth();
  const paperRef = useRef(null);
  const natural = paperProps.design.page.width * PX_PER_PT;
  const [height, setHeight] = useState(paperProps.design.page.height * PX_PER_PT);
  const scale = width ? Math.min(maxScale, width / natural) : 0;

  // The page grows with the items table, so follow its real height.
  useLayoutEffect(() => {
    const node = paperRef.current;
    if (!node) return undefined;
    const measure = () => setHeight(node.offsetHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div ref={boxRef} className={`paper-view ${className}`}>
      <div className="paper-view__frame" style={{ width: natural * scale, height: height * scale, visibility: scale ? 'visible' : 'hidden' }}>
        <div className="paper-view__scaler" style={{ width: natural, transform: `scale(${scale || 1})` }}>
          <Paper {...paperProps} paperRef={paperRef} />
        </div>
      </div>
    </div>
  );
}
