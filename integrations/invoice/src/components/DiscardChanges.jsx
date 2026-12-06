import { useEffect } from 'react';
import { useBlocker } from 'react-router';
import Sheet from './ui/Sheet';

export default function DiscardChanges({ dirty, saving, saved }) {
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    (dirty || saving) && !saved?.current &&
    (currentLocation.pathname !== nextLocation.pathname || currentLocation.search !== nextLocation.search));

  useEffect(() => {
    if (!dirty && !saving) return undefined;
    const warn = (event) => {
      if (saved?.current) return;
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty, saving, saved]);

  useEffect(() => {
    if (saving && blocker.state === 'blocked') blocker.reset();
  }, [blocker, saving]);

  const stay = () => blocker.reset?.();
  return (
    <Sheet
      open={!saving && blocker.state === 'blocked'}
      onClose={stay}
      title="Discard unsaved changes?"
      size="small"
      footer={
        <>
          <button type="button" className="btn btn--secondary" onClick={stay}>Keep editing</button>
          <button type="button" className="btn btn--danger" onClick={() => blocker.proceed?.()}>Discard changes</button>
        </>
      }
    >
      <p className="muted">Your changes will be lost if you leave this page.</p>
    </Sheet>
  );
}
