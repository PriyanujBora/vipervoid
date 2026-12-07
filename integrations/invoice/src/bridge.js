export function toHost(type, detail = {}) {
  if (window.parent !== window) window.parent.postMessage({ type: 'vipervoid:' + type, ...detail }, location.origin);
}

export function listenToHost(listener) {
  const receive = event => {
    if (event.origin === location.origin && event.source === window.parent &&
      ['vipervoid:open', 'vipervoid:theme'].includes(event.data?.type)) listener(event.data);
  };
  const onKeyDown = event => {
    if (window.parent !== window && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      toHost('spotlight');
    }
  };
  window.addEventListener('message', receive);
  window.addEventListener('keydown', onKeyDown);
  return () => {
    window.removeEventListener('message', receive);
    window.removeEventListener('keydown', onKeyDown);
  };
}
