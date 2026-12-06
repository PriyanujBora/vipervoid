export function toHost(type, detail = {}) {
  if (window.parent !== window) window.parent.postMessage({ type: 'vipervoid:' + type, ...detail }, location.origin);
}

export function listenToHost(listener) {
  const receive = event => {
    if (event.origin === location.origin && event.source === window.parent &&
      ['vipervoid:open', 'vipervoid:theme'].includes(event.data?.type)) listener(event.data);
  };
  window.addEventListener('message', receive);
  return () => window.removeEventListener('message', receive);
}
