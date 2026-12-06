import { useCallback, useEffect, useState } from 'react';

// Loads data with `load()` whenever `deps` change; keeps the previous data on screen while reloading.
// Returns { data, loading, error, reload, setData }.
const initial = { data: null, loading: true, error: null };

export default function useApiData(load, deps, identity = null) {
  const [state, setState] = useState(() => ({ ...initial, identity }));
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let ignore = false;
    setState((current) => ({ data: current.identity === identity ? current.data : null, identity, loading: true, error: null }));

    Promise.resolve().then(() => ignore ? undefined : load())
      .then((data) => {
        if (!ignore) setState({ data, identity, loading: false, error: null });
      })
      .catch((err) => {
        if (!ignore) setState({ data: null, identity, loading: false, error: err.message });
      });

    return () => {
      ignore = true;
    };
    // `load` is a fresh closure every render; `deps` says when its inputs change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, identity, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  const setData = useCallback(
    (update) =>
      setState((current) => current.identity === identity
        ? { ...current, data: typeof update === 'function' ? update(current.data) : update }
        : current),
    [identity]
  );

  return { ...(state.identity === identity ? state : initial), reload, setData };
}
