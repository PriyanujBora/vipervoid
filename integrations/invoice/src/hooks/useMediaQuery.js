import { useEffect, useState } from 'react';

// Whether a CSS media query matches, e.g. useMediaQuery('(max-width: 760px)') for phones.
export default function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);

  useEffect(() => {
    const list = window.matchMedia(query);
    const update = () => setMatches(list.matches);
    update();
    list.addEventListener('change', update);
    return () => list.removeEventListener('change', update);
  }, [query]);

  return matches;
}

export const PHONE_QUERY = '(max-width: 760px)';
