const manifestUrl = new URL('/offline-assets.json', location.origin).href;
const marker = new URL('/offline-ready', location.origin).href;
const supported = import.meta.env.PROD && 'serviceWorker' in navigator && 'caches' in globalThis;
const reduced = navigator.connection?.saveData === true || matchMedia('(prefers-reduced-data: reduce)').matches;
let manifest;
let reading;
let installing;
let controller = new AbortController();
let snapshot = { supported, reduced, remaining: undefined, ready: false, installing: false, error: false };

export function offlineStatus() {
  return snapshot;
}

function publish(patch) {
  snapshot = { ...snapshot, ...patch };
  window.dispatchEvent(new Event('vipervoid-offline-change'));
}

async function loadManifest() {
  if (manifest) return manifest;
  if (!reading) {
    reading = fetch(manifestUrl, { signal: controller.signal }).then(async response => {
      if (!response.ok) throw new Error('Offline package is unavailable.');
      manifest = await response.json();
      return manifest;
    }).finally(() => { reading = undefined; });
  }
  return reading;
}

function waitForInstallation(registration, scriptUrl) {
  return new Promise((resolve, reject) => {
    const watched = new Set();
    function cleanup() {
      registration.removeEventListener('updatefound', check);
      navigator.serviceWorker.removeEventListener('controllerchange', check);
      for (const worker of watched) worker.removeEventListener('statechange', check);
    }
    function check() {
      if (navigator.serviceWorker.controller?.scriptURL === scriptUrl) {
        cleanup();
        resolve();
        return;
      }
      for (const worker of [registration.installing, registration.waiting, registration.active]) {
        if (worker?.scriptURL !== scriptUrl || watched.has(worker)) continue;
        worker.addEventListener('statechange', check);
        watched.add(worker);
      }
      if (watched.size && [...watched].every(worker => worker.state === 'redundant')) {
        cleanup();
        reject(new Error('Offline package download stopped.'));
      }
    }
    registration.addEventListener('updatefound', check);
    navigator.serviceWorker.addEventListener('controllerchange', check);
    check();
  });
}

function fillExistingPackage(worker, id) {
  return new Promise((resolve, reject) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = ({ data }) => {
      channel.port1.close();
      if (data === true) resolve();
      else reject(new Error('Offline package download stopped.'));
    };
    worker.postMessage({ type: 'offline-package-fill', id }, [channel.port2]);
  });
}

async function pendingAssets(data, cache) {
  const missing = await Promise.all(data.assets.map(async entry => await cache.match(new URL(entry[0], manifestUrl)) ? null : entry));
  return missing.filter(Boolean);
}

export async function inspectOffline() {
  if (!supported || installing) return;
  try {
    const data = await loadManifest();
    const cache = await caches.open(data.id);
    if (installing) return;
    const missing = await pendingAssets(data, cache);
    if (!installing) publish({ remaining: missing.reduce((sum, [, size]) => sum + size, 0), ready: Boolean(navigator.serviceWorker.controller && !missing.length && await cache.match(marker)) });
  } catch {
    if (!installing) publish({ error: true });
  }
}

export function installOffline() {
  if (!supported || installing) return installing;
  installing = Promise.resolve().then(async () => {
    publish({ installing: true, error: false });
    const data = await loadManifest();
    const cache = await caches.open(data.id);
    const missing = await pendingAssets(data, cache);
    publish({ remaining: missing.reduce((sum, [, size]) => sum + size, 0) });
    const script = new URL('./sw.js', manifestUrl);
    script.searchParams.set('package', data.id);
    const active = navigator.serviceWorker.controller;
    if (active?.scriptURL === script.href) {
      if (missing.length || !await cache.match(marker)) await fillExistingPackage(active, data.id);
    } else {
      const registration = await navigator.serviceWorker.register(script);
      await waitForInstallation(registration, script.href);
    }
    if (!await cache.match(marker)) throw new Error('Offline package download stopped.');
    navigator.serviceWorker.controller.postMessage({ type: 'offline-package-ready', id: data.id });
    publish({ remaining: 0, ready: true });
  }).catch(() => {
    publish({ error: true, ready: false });
  }).finally(() => {
    installing = undefined;
    publish({ installing: false });
    if (snapshot.error) inspectOffline();
  });
  return installing;
}

export function startOffline() {
  if (supported) {
    navigator.serviceWorker.addEventListener('message', ({ data }) => {
      if (data?.type === 'offline-package-progress' && data.id === manifest?.id) publish({ remaining: data.remaining });
    });
    window.addEventListener('pagehide', () => controller.abort());
    window.addEventListener('pageshow', ({ persisted }) => {
      if (!persisted) return;
      controller = new AbortController();
      if (!reduced) installOffline();
    });
  }
  if (!supported || reduced) return;
  if (document.readyState === 'complete') installOffline();
  else window.addEventListener('load', installOffline, { once: true });
}
