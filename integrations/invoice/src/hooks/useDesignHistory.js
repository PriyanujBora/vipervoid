import { useCallback, useMemo, useReducer } from 'react';

// The design being edited in the builder, with undo and redo.
//   change(update)                     one undo step
//   change(update, { mergeKey })       typing in the same input within a second stays one step
//   change(update, { transient: true }) live updates while dragging; commit() at the end makes them one step
// `version` goes up on every change, so the builder can tell whether there is anything unsaved.

const LIMIT = 100;
const MERGE_WINDOW_MS = 1000;

const reducer = (state, action) => {
  switch (action.type) {
    case 'change': {
      const next = action.update(state.present);
      if (next === state.present) return state;
      const version = state.version + 1;

      if (action.transient) return { ...state, present: next, version, base: state.base ?? state.present };

      const merges = action.mergeKey && action.mergeKey === state.mergeKey && action.time - state.time < MERGE_WINDOW_MS;
      return {
        past: merges ? state.past : [...state.past, state.base ?? state.present].slice(-LIMIT),
        present: next,
        future: [],
        base: null,
        mergeKey: action.mergeKey ?? null,
        time: action.time,
        version,
      };
    }
    case 'commit':
      if (!state.base) return state;
      return { ...state, past: [...state.past, state.base].slice(-LIMIT), future: [], base: null, mergeKey: null };
    case 'cancel':
      return state.base ? { ...state, present: state.base, base: null, mergeKey: null } : state;
    case 'undo': {
      if (state.past.length === 0) return state;
      return {
        ...state,
        past: state.past.slice(0, -1),
        present: state.past.at(-1),
        future: [state.present, ...state.future],
        base: null,
        mergeKey: null,
        version: state.version + 1,
      };
    }
    case 'redo': {
      if (state.future.length === 0) return state;
      return {
        ...state,
        past: [...state.past, state.present],
        present: state.future[0],
        future: state.future.slice(1),
        base: null,
        mergeKey: null,
        version: state.version + 1,
      };
    }
    default:
      return state;
  }
};

export default function useDesignHistory(initial) {
  const [state, dispatch] = useReducer(reducer, null, () => ({
    past: [],
    present: initial,
    future: [],
    base: null,
    mergeKey: null,
    time: 0,
    version: 0,
  }));

  const change = useCallback(
    (update, { mergeKey, transient = false } = {}) => dispatch({ type: 'change', update, mergeKey, transient, time: Date.now() }),
    []
  );
  const commit = useCallback(() => dispatch({ type: 'commit' }), []);
  const cancel = useCallback(() => dispatch({ type: 'cancel' }), []);
  const undo = useCallback(() => dispatch({ type: 'undo' }), []);
  const redo = useCallback(() => dispatch({ type: 'redo' }), []);

  return useMemo(
    () => ({
      design: state.present,
      version: state.version,
      canUndo: state.past.length > 0,
      canRedo: state.future.length > 0,
      change,
      commit,
      cancel,
      undo,
      redo,
    }),
    [state, change, commit, cancel, undo, redo]
  );
}
